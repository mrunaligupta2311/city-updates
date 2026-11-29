"""
Scheduled notification processor.
Only sends 48-hour alerts for verified, non-demo projects.
"""

import logging
from datetime import datetime, timedelta, timezone

import requests
from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy import select, insert, update, and_

from database import SessionLocal
from models import Base
from config import settings
from vmc_sources import collect

logger = logging.getLogger("city_updates.scheduler")
T = Base.metadata.tables
scheduler = BackgroundScheduler(timezone=settings.timezone)

def create_48_hour_notifications():
    if not settings.notifications_enabled:
        logger.info("Notifications disabled in environment.")
        return

    projects = T["projects"]
    subscriptions = T["notification_subscriptions"]
    deliveries = T["notification_deliveries"]

    now = datetime.now(timezone.utc)
    target_date = (now + timedelta(hours=48)).date()

    with SessionLocal() as db:
        upcoming = db.execute(select(projects).where(
            projects.c.start_date == target_date,
            projects.c.is_verified.is_(True),
            projects.c.is_demo_data.is_(False),
        )).mappings().all()

        for project in upcoming:
            subs = db.execute(select(subscriptions).where(
                subscriptions.c.city == project["city"],
                subscriptions.c.is_active.is_(True),
                subscriptions.c.push_enabled.is_(True),
            )).mappings().all()

            for sub in subs:
                exists = db.execute(select(deliveries.c.id).where(
                    deliveries.c.user_id == sub["user_id"],
                    deliveries.c.project_id == project["id"],
                    deliveries.c.notification_type == "ROADWORK_48_HOURS",
                )).first()

                if exists:
                    continue

                db.execute(insert(deliveries).values(
                    user_id=sub["user_id"],
                    project_id=project["id"],
                    notification_type="ROADWORK_48_HOURS",
                    status="PENDING",
                    scheduled_for=now,
                ))

        db.commit()

def deliver_pending_notifications():
    if not settings.notifications_enabled:
        return

    deliveries = T["notification_deliveries"]
    devices = T["user_devices"]
    projects = T["projects"]

    with SessionLocal() as db:
        pending = db.execute(select(
            deliveries, projects.c.project_name, projects.c.affected_road,
            projects.c.start_date,
        ).join(
            projects, projects.c.id == deliveries.c.project_id
        ).where(
            deliveries.c.status == "PENDING",
            deliveries.c.notification_type == "ROADWORK_48_HOURS",
        ).limit(100)).mappings().all()

        for item in pending:
            tokens = db.execute(select(devices.c.device_token).where(
                devices.c.user_id == item["user_id"],
                devices.c.is_active.is_(True),
            )).scalars().all()

            if not tokens:
                db.execute(update(deliveries).where(
                    deliveries.c.id == item["id"]
                ).values(status="FAILED", error_message="No active device registered."))
                continue

            messages = []
            for token in tokens:
                if not token.startswith(("ExponentPushToken", "ExpoPushToken")):
                    continue
                messages.append({
                    "to": token,
                    "title": "Roadwork Alert - 48 Hours",
                    "body": (
                        f"{item['project_name']} near {item['affected_road']} "
                        f"is scheduled to start on {item['start_date']}."
                    ),
                    "sound": "default",
                    "data": {"project_id": str(item["project_id"])},
                })

            if not messages:
                db.execute(update(deliveries).where(
                    deliveries.c.id == item["id"]
                ).values(status="FAILED", error_message="No supported Expo push token."))
                continue

            try:
                response = requests.post(
                    "https://exp.host/--/api/v2/push/send",
                    json=messages,
                    timeout=20,
                    headers={"Content-Type": "application/json"},
                )
                response.raise_for_status()
                data = response.json()
                tickets = data.get("data", [])
                success = any(t.get("status") == "ok" for t in tickets)

                db.execute(update(deliveries).where(
                    deliveries.c.id == item["id"]
                ).values(
                    status="SENT" if success else "FAILED",
                    sent_at=datetime.now(timezone.utc) if success else None,
                    error_message=None if success else str(data)[:1000],
                ))
            except Exception as exc:
                logger.exception("Push delivery failed.")
                db.execute(update(deliveries).where(
                    deliveries.c.id == item["id"]
                ).values(status="FAILED", error_message=str(exc)[:1000]))

        db.commit()

def run_notification_cycle():
    create_48_hour_notifications()
    deliver_pending_notifications()

def start_scheduler():
    if scheduler.running:
        return
    scheduler.add_job(
        run_notification_cycle,
        "interval",
        minutes=30,
        id="roadwork_notifications",
        replace_existing=True,
        max_instances=1,
    )
    scheduler.add_job(
        collect,
        "interval",
        hours=24,
        id="vmc_government_source_sync",
        replace_existing=True,
        max_instances=1,
    )
    scheduler.start()

def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown(wait=False)
