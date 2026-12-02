import logging
from datetime import datetime, timedelta, timezone

import requests
from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy import select, update, and_, func
from sqlalchemy.dialects.postgresql import insert as pg_insert

from database import SessionLocal
from models import Base
from config import settings
from vmc_sources import collect

logger = logging.getLogger("city_updates.scheduler")
T = Base.metadata.tables
scheduler = BackgroundScheduler(timezone=settings.timezone)

def queue_project_alert(db, project, installation_ids, notification_type, now):
    deliveries = T["device_notification_deliveries"]

    for installation_id in installation_ids:
        db.execute(
            pg_insert(deliveries).values(
                installation_id=installation_id,
                project_id=project["id"],
                notification_type=notification_type,
                status="PENDING",
                scheduled_for=now,
            ).on_conflict_do_nothing(
                index_elements=[
                    "installation_id", "project_id", "notification_type"
                ]
            )
        )

def create_device_notifications():
    if not settings.notifications_enabled:
        logger.info("Notifications disabled.")
        return

    projects = T["projects"]
    devices = T["device_installations"]
    now = datetime.now(timezone.utc)
    target_date = (now + timedelta(hours=48)).date()

    with SessionLocal() as db:
        verified = db.execute(
            select(projects).where(
                projects.c.is_verified.is_(True),
                projects.c.is_demo_data.is_(False),
                projects.c.status.in_(["UPCOMING", "ONGOING"]),
            )
        ).mappings().all()

        for project in verified:
            if not project["city"]:
                continue

            installation_ids = db.execute(
                select(devices.c.installation_id).where(
                    and_(
                        func.lower(func.trim(devices.c.city))
                        == func.lower(func.trim(project["city"])),
                        devices.c.notifications_enabled.is_(True),
                        devices.c.push_token.is_not(None),
                    )
                )
            ).scalars().all()

            if not installation_ids:
                continue

            queue_project_alert(
                db, project, installation_ids, "ROADWORK_VERIFIED", now
            )

            if project["status"] == "UPCOMING" and project["start_date"] == target_date:
                queue_project_alert(
                    db, project, installation_ids, "ROADWORK_48_HOURS", now
                )

        db.commit()

def deliver_pending_notifications():
    if not settings.notifications_enabled:
        return

    deliveries = T["device_notification_deliveries"]
    devices = T["device_installations"]
    projects = T["projects"]

    with SessionLocal() as db:
        pending = db.execute(
            select(
                deliveries.c.id,
                deliveries.c.project_id,
                deliveries.c.installation_id,
                deliveries.c.notification_type,
                projects.c.project_name,
                projects.c.affected_road,
                projects.c.city,
                projects.c.start_date,
                devices.c.push_token,
            )
            .join(projects, projects.c.id == deliveries.c.project_id)
            .join(
                devices,
                devices.c.installation_id == deliveries.c.installation_id,
            )
            .where(
                deliveries.c.status == "PENDING",
                devices.c.notifications_enabled.is_(True),
            )
            .limit(500)
        ).mappings().all()

        messages = []
        records = []

        for item in pending:
            token = item["push_token"] or ""

            if not token.startswith(("ExponentPushToken", "ExpoPushToken")):
                db.execute(
                    update(deliveries)
                    .where(deliveries.c.id == item["id"])
                    .values(status="FAILED", error_message="Invalid Expo push token.")
                )
                continue

            is_48h = item["notification_type"] == "ROADWORK_48_HOURS"

            messages.append({
                "to": token,
                "title": (
                    "Roadwork starts in 48 hours"
                    if is_48h else "New verified roadwork update"
                ),
                "body": (
                    f"{item['project_name']} near {item['affected_road']} "
                    f"is scheduled to start on {item['start_date']}."
                    if is_48h else
                    f"{item['project_name']} - {item['affected_road']} "
                    f"({item['city']}). View the latest city update."
                ),
                "sound": "default",
                "data": {
                    "project_id": str(item["project_id"]),
                    "notification_type": item["notification_type"],
                },
            })
            records.append(item)

        for offset in range(0, len(messages), 100):
            batch = messages[offset:offset + 100]
            batch_records = records[offset:offset + 100]

            try:
                response = requests.post(
                    "https://exp.host/--/api/v2/push/send",
                    json=batch,
                    timeout=25,
                    headers={"Content-Type": "application/json"},
                )
                response.raise_for_status()
                tickets = response.json().get("data", [])

                for index, item in enumerate(batch_records):
                    ticket = tickets[index] if index < len(tickets) else {}
                    success = ticket.get("status") == "ok"

                    db.execute(
                        update(deliveries)
                        .where(deliveries.c.id == item["id"])
                        .values(
                            status="SENT" if success else "FAILED",
                            sent_at=datetime.now(timezone.utc) if success else None,
                            error_message=None if success else str(ticket)[:1000],
                        )
                    )

            except Exception as exc:
                logger.exception("Expo push batch failed.")
                for item in batch_records:
                    db.execute(
                        update(deliveries)
                        .where(deliveries.c.id == item["id"])
                        .values(status="FAILED", error_message=str(exc)[:1000])
                    )

        db.commit()

def run_notification_cycle():
    create_device_notifications()
    deliver_pending_notifications()
    source_record_notification_cycle()


def source_record_notification_cycle():
    """Notify opted-in, city-verified devices about newly collected VMC records."""
    if not settings.notifications_enabled:
        return

    records = T["source_records"]
    sources = T["data_sources"]
    devices = T["device_installations"]
    deliveries = T["source_record_notifications"]
    now = datetime.now(timezone.utc)
    recent = now - timedelta(hours=48)

    with SessionLocal() as db:
        rows = db.execute(
            select(
                records.c.id,
                records.c.title,
                records.c.raw_content,
                records.c.extracted_data,
            )
            .join(sources, sources.c.id == records.c.source_id)
            .where(
                sources.c.organization == "Vadodara Municipal Corporation",
                records.c.created_at >= recent,
            )
            .order_by(records.c.created_at.desc())
            .limit(100)
        ).mappings().all()

        active_devices = db.execute(
            select(
                devices.c.installation_id,
                devices.c.push_token,
            ).where(
                func.lower(func.trim(devices.c.city)) == "vadodara",
                devices.c.notifications_enabled.is_(True),
                devices.c.push_token.is_not(None),
            )
        ).mappings().all()

        for record in rows:
            metadata = record["extracted_data"] or {}
            category = metadata.get("category", "")
            if not (
                metadata.get("road_related") is True
                or category in {
                    "COMPLETED_WORK_NOTICE",
                    "ROAD_INFRASTRUCTURE_NOTICE",
                    "INFRASTRUCTURE_GUARANTEE_REGISTER",
                }
            ):
                continue

            for device in active_devices:
                db.execute(
                    pg_insert(deliveries).values(
                        installation_id=device["installation_id"],
                        source_record_id=record["id"],
                        status="PENDING",
                        scheduled_for=now,
                    ).on_conflict_do_nothing(
                        index_elements=["installation_id", "source_record_id"]
                    )
                )

        pending = db.execute(
            select(
                deliveries.c.id,
                deliveries.c.installation_id,
                records.c.title,
                records.c.raw_content,
                records.c.source_url,
                devices.c.push_token,
            )
            .join(records, records.c.id == deliveries.c.source_record_id)
            .join(devices, devices.c.installation_id == deliveries.c.installation_id)
            .where(
                deliveries.c.status == "PENDING",
                devices.c.notifications_enabled.is_(True),
                devices.c.push_token.is_not(None),
            )
            .limit(300)
        ).mappings().all()

        for offset in range(0, len(pending), 100):
            batch = pending[offset:offset + 100]
            messages = []
            for item in batch:
                excerpt = " ".join((item["raw_content"] or "").split())[:130]
                messages.append({
                    "to": item["push_token"],
                    "title": "New Vadodara civic update",
                    "body": (item["title"] or "Official infrastructure update")[:160]
                            + ((" — " + excerpt) if excerpt else ""),
                    "sound": "default",
                    "data": {
                        "type": "VMC_SOURCE_UPDATE",
                        "source_url": item["source_url"],
                    },
                })

            try:
                response = requests.post(
                    "https://exp.host/--/api/v2/push/send",
                    json=messages,
                    timeout=25,
                    headers={"Content-Type": "application/json"},
                )
                response.raise_for_status()
                tickets = response.json().get("data", [])

                for index, item in enumerate(batch):
                    ticket = tickets[index] if index < len(tickets) else {}
                    ok = ticket.get("status") == "ok"
                    db.execute(
                        update(deliveries)
                        .where(deliveries.c.id == item["id"])
                        .values(
                            status="SENT" if ok else "FAILED",
                            sent_at=datetime.now(timezone.utc) if ok else None,
                            error_message=None if ok else str(ticket)[:1000],
                        )
                    )
            except Exception as exc:
                logger.exception("VMC source notification delivery failed")
                for item in batch:
                    db.execute(
                        update(deliveries)
                        .where(deliveries.c.id == item["id"])
                        .values(status="FAILED", error_message=str(exc)[:1000])
                    )

        db.commit()


def start_scheduler():
    if scheduler.running:
        return

    scheduler.add_job(
        run_notification_cycle,
        "interval",
        minutes=30,
        id="city_wide_device_notifications",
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
        next_run_time=datetime.now(timezone.utc) + timedelta(seconds=60),
    )
    scheduler.start()

def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown(wait=False)
