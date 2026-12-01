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

ALLOWED_HOSTS = {"vmc.gov.in", "www.vmc.gov.in"}
MAX_DOCUMENTS_PER_SOURCE = 25
MAX_DOCUMENT_BYTES = 8 * 1024 * 1024
TIMEOUT = (8, 15)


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


def fetch_response(session, url):
    response = session.get(url, timeout=TIMEOUT)
    response.raise_for_status()

    if len(response.content) > MAX_DOCUMENT_BYTES:
        raise ValueError("Document exceeds 8 MB limit")

    return response


def fetch_document(session, url):
    response = fetch_response(session, url)
    content = response.content

    if content.startswith(b"%PDF"):
        reader = PdfReader(BytesIO(content), strict=False)
        return "\n".join(
            page.extract_text() or ""
            for page in reader.pages[:100]
        )[:100000]

    return response.text[:200000]


def collect():
    results = []

    with requests.Session() as session:
        session.headers.update({
            "User-Agent": "CityUpdatesCivicCollector/2.1"
        })

        for name, url in SOURCES:
            source_id = None
            added = updated = failed = skipped = 0

            try:
                response = fetch_response(session, url)
                parser = Parser()
                parser.feed(response.text)

                with SessionLocal() as db:
                    sources = T["data_sources"]
                    records = T["source_records"]

                    source = db.execute(
                        select(sources).where(
                            sources.c.source_url == url
                        )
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

                    seen_urls = set()
                    processed = 0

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
                            or parsed.hostname not in ALLOWED_HOSTS
                            or href in seen_urls
                        ):
                            skipped += 1
                            continue

                        seen_urls.add(href)

                        if processed >= MAX_DOCUMENTS_PER_SOURCE:
                            skipped += 1
                            continue

                        processed += 1
                        external_id = hashlib.sha256(
                            href.encode()
                        ).hexdigest()

                        try:
                            content = fetch_document(session, href)
                        except Exception as exc:
                            logger.warning(
                                "Document extraction failed for %s: %s",
                                href, str(exc)[:200]
                            )
                            failed += 1
                            content = title

                        metadata = {
                            "document_type": (
                                "PDF" if parsed.path.lower().endswith(".pdf")
                                else "WEB_DOCUMENT"
                            ),
                            "source_type": "VMC_OFFICIAL_DOCUMENT",
                            "verification_status": "UNREVIEWED",
                            "requires_official_document_review": True,
                            "construction_start_date": None,
                            "planned_end_date": None,
                            "official_closure_confirmed": False,
                            "content_extracted": bool(
                                content and content != title
                            ),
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
                            db.execute(
                                update(records)
                                .where(records.c.id == existing[0])
                                .values(**values)
                            )
                            updated += 1
                        else:
                            db.execute(insert(records).values(
                                source_id=source_id,
                                external_id=external_id,
                                **values,
                            ))
                            added += 1

                    db.execute(
                        update(sources)
                        .where(sources.c.id == source_id)
                        .values(last_checked_at=datetime.now(timezone.utc))
                    )
                    db.commit()

                results.append({
                    "source": name,
                    "status": "COMPLETED",
                    "new_records": added,
                    "updated_records": updated,
                    "failed_documents": failed,
                    "skipped_links": skipped,
                })

            except Exception as exc:
                logger.exception("VMC collection failed: %s", name)

                if source_id is not None:
                    try:
                        with SessionLocal() as db:
                            db.execute(
                                update(T["data_sources"])
                                .where(T["data_sources"].c.id == source_id)
                                .values(
                                    last_checked_at=datetime.now(timezone.utc)
                                )
                            )
                            db.commit()
                    except Exception:
                        logger.exception(
                            "Could not update source check timestamp: %s",
                            name
                        )

                results.append({
                    "source": name,
                    "status": "FAILED",
                    "error": str(exc)[:500],
                })

    logger.info("VMC collection summary: %s", results)
    return results
