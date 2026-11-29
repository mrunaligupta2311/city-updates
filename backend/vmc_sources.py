import hashlib
import logging
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urljoin

import requests
from sqlalchemy import select, insert, update

from database import SessionLocal
from models import Base

logger = logging.getLogger("city_updates.vmc")
T = Base.metadata.tables

SOURCES = [
    ("VMC Announcements", "https://vmc.gov.in/Announcements.aspx"),
    ("VMC Tender Details", "https://vmc.gov.in/TenderDetails.aspx"),
]

TERMS = (
    "road", "bridge", "closure", "diversion", "traffic",
    "pothole", "resurfacing", "asphalt", "footpath",
    "flyover", "રસ્તા", "માર્ગ", "રોડ",
)

class Parser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.current = None

    def handle_starttag(self, tag, attrs):
        if tag == "a":
            self.current = dict(attrs)
            self.current["text"] = ""

    def handle_data(self, data):
        if self.current is not None:
            self.current["text"] += " " + data.strip()

    def handle_endtag(self, tag):
        if tag == "a" and self.current is not None:
            self.links.append(self.current)
            self.current = None

def collect():
    results = []

    for name, url in SOURCES:
        try:
            response = requests.get(
                url, timeout=30,
                headers={"User-Agent": "CityUpdatesCivicCollector/1.0"}
            )
            response.raise_for_status()

            parser = Parser()
            parser.feed(response.text)

            with SessionLocal() as db:
                sources = T["data_sources"]
                records = T["source_records"]

                source = db.execute(
                    select(sources).where(sources.c.source_url == url)
                ).mappings().first()

                if source:
                    source_id = source["id"]
                else:
                    result = db.execute(insert(sources).values(
                        name=name,
                        organization="Vadodara Municipal Corporation",
                        city="Vadodara",
                        source_url=url,
                        source_type="OFFICIAL_GOVERNMENT_PORTAL",
                        is_active=True,
                        check_interval_hours=24,
                    ))
                    source_id = result.inserted_primary_key[0]

                added = 0
                for link in parser.links:
                    title = " ".join(link["text"].split())
                    if not title or not any(t in title.lower() for t in TERMS):
                        continue

                    href = urljoin(url, link.get("href", ""))
                    if not href.startswith("https://vmc.gov.in/"):
                        continue

                    external_id = hashlib.sha256(
                        (href + title).encode()
                    ).hexdigest()

                    exists = db.execute(
                        select(records.c.id).where(
                            records.c.source_id == source_id,
                            records.c.external_id == external_id,
                        )
                    ).first()

                    if exists:
                        continue

                    db.execute(insert(records).values(
                        source_id=source_id,
                        external_id=external_id,
                        title=title[:500],
                        source_url=href,
                        raw_content=title,
                        extracted_data={
                            "source_type": "VMC_NOTICE",
                            "verification_status": "UNREVIEWED",
                            "construction_start_date": None,
                            "planned_end_date": None,
                            "official_closure_confirmed": False,
                            "requires_official_document_review": True,
                        },
                        verification_status="UNREVIEWED",
                        confidence_score=0,
                    ))
                    added += 1

                db.execute(update(sources).where(
                    sources.c.id == source_id
                ).values(last_checked_at=datetime.now(timezone.utc)))

                db.commit()

            results.append({
                "source": name,
                "status": "COMPLETED",
                "new_records": added,
            })

        except Exception as exc:
            logger.exception("VMC collection failed: %s", name)
            results.append({
                "source": name,
                "status": "FAILED",
                "error": str(exc)[:500],
            })

    return results
