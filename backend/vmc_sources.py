import hashlib
import logging
from datetime import datetime, timezone
from html.parser import HTMLParser
from io import BytesIO
from urllib.parse import urljoin, urlparse

import requests
from pypdf import PdfReader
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
    "flyover", "pipeline", "water work", "રસ્તા", "માર્ગ", "રોડ",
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

def fetch_document(url):
    response = requests.get(
        url, timeout=35,
        headers={"User-Agent": "CityUpdatesCivicCollector/2.0"},
    )
    response.raise_for_status()

    if response.content.startswith(b"%PDF"):
        reader = PdfReader(BytesIO(response.content))
        return "\n".join(
            page.extract_text() or "" for page in reader.pages
        )[:100000]

    parser = Parser()
    parser.feed(response.text)
    return " ".join(
        " ".join(link["text"].split()) for link in parser.links
    )[:100000]

def collect():
    results = []

    for name, url in SOURCES:
        try:
            response = requests.get(
                url, timeout=35,
                headers={"User-Agent": "CityUpdatesCivicCollector/2.0"},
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
                updated = 0
                failed = 0

                for link in parser.links:
                    title = " ".join(link["text"].split())
                    if not title or not any(
                        term in title.lower() for term in TERMS
                    ):
                        continue

                    href = urljoin(
                        url, link.get("href", "").replace("\\", "/")
                    )
                    parsed = urlparse(href)

                    if (
                        parsed.scheme != "https"
                        or parsed.hostname not in ("vmc.gov.in", "www.vmc.gov.in")
                    ):
                        continue

                    try:
                        content = fetch_document(href)
                    except Exception:
                        logger.exception("Document extraction failed: %s", href)
                        failed += 1
                        content = title

                    external_id = hashlib.sha256(href.encode()).hexdigest()
                    is_pdf = parsed.path.lower().endswith(".pdf")

                    metadata = {
                        "document_type": "PDF" if is_pdf else "WEB_DOCUMENT",
                        "source_type": "VMC_OFFICIAL_DOCUMENT",
                        "verification_status": "UNREVIEWED",
                        "requires_official_document_review": True,
                        "construction_start_date": None,
                        "planned_end_date": None,
                        "official_closure_confirmed": False,
                        "content_extracted": bool(content and content != title),
                    }

                    existing = db.execute(
                        select(records.c.id).where(
                            records.c.source_id == source_id,
                            records.c.external_id == external_id,
                        )
                    ).first()

                    values = {
                        "title": title[:512],
                        "source_url": href,
                        "raw_content": content or title,
                        "extracted_data": metadata,
                        "verification_status": "UNREVIEWED",
                        "confidence_score": 0,
                    }

                    if existing:
                        db.execute(update(records).where(
                            records.c.id == existing[0]
                        ).values(**values))
                        updated += 1
                    else:
                        db.execute(insert(records).values(
                            source_id=source_id,
                            external_id=external_id,
                            **values,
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
                "updated_records": updated,
                "failed_documents": failed,
            })

        except Exception as exc:
            logger.exception("VMC collection failed: %s", name)
            results.append({
                "source": name,
                "status": "FAILED",
                "error": str(exc)[:500],
            })

    return results
