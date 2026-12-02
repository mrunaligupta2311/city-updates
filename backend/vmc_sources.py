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
    ("VMC Drainage Projects", "https://vmc.gov.in/DrainageProject.aspx"),
    ("VMC Bridge Cell", "https://vmc.gov.in/BridgeCell.aspx"),
    ("VMC Building Projects", "https://vmc.gov.in/DeptEngineeringHouseBuilding.aspx"),
    ("VMC Road Details", "https://vmc.gov.in/pdf/Road.pdf"),
    ("VMC Storm Water Drainage", "https://vmc.gov.in/pdf/StromWaterDrainage.pdf"),
    ("VMC Sewage Works", "https://vmc.gov.in/pdf/Ele Mech Sewage.pdf"),
    ("VMC Water Works", "https://vmc.gov.in/pdf/waterworks.pdf"),
    ("VMC Roads Guarantee Register 2025", "https://vmc.gov.in/pdf/Annoucement/2025/Roads under Bank guarantee period new - 2025.pdf"),
    ("VMC Bridges Guarantee Register 2025", "https://vmc.gov.in/pdf/Annoucement/2025/DLP of bridges-2025.pdf"),
]

TERMS = (
    "road", "bridge", "closure", "diversion", "traffic",
    "pothole", "resurfacing", "asphalt", "footpath",
    "flyover", "pipeline", "water work", "drainage", "storm water",
    "sewage", "guarantee", "tender", "engineering", "road project",
    "રસ્તા", "માર્ગ", "રોડ", "પુલ", "ડ્રેનેજ",
)

ALLOWED_HOSTS = {"vmc.gov.in", "www.vmc.gov.in"}
MAX_DOCUMENTS_PER_SOURCE = 100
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
            "User-Agent": "CityUpdatesCivicCollector/2.2"
        })

        for name, url in SOURCES:
            source_id = None
            added = updated = failed = skipped = 0

            try:
                response = fetch_response(session, url)

                is_direct_pdf = (
                    urlparse(url).path.lower().endswith(".pdf")
                    or response.content.startswith(b"%PDF")
                )

                if is_direct_pdf:
                    documents = [(name, url, response)]
                else:
                    parser = Parser()
                    parser.feed(response.text)
                    documents = []

                    for link in parser.links:
                        title = " ".join(link.get("text", "").split())
                        href_hint = (link.get("href", "") or "").lower()

                        if not title:
                            title = href_hint.rsplit("/", 1)[-1].replace("_", " ")

                        if not any(
                            term in (title + " " + href_hint).lower()
                            for term in TERMS
                        ):
                            continue

                        href = urljoin(
                            url, link.get("href", "").replace("\\", "/")
                        )
                        parsed = urlparse(href)

                        if (
                            parsed.scheme != "https"
                            or parsed.hostname not in ALLOWED_HOSTS
                        ):
                            skipped += 1
                            continue

                        documents.append((title, href, None))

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

                    for title, href, existing_response in documents:
                        if href in seen_urls:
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
                            if existing_response is not None:
                                content = (
                                    "\n".join(
                                        page.extract_text() or ""
                                        for page in PdfReader(
                                            BytesIO(existing_response.content),
                                            strict=False
                                        ).pages[:100]
                                    )[:100000]
                                )
                            else:
                                content = fetch_document(session, href)
                        except Exception as exc:
                            logger.warning(
                                "Document extraction failed for %s: %s",
                                href, str(exc)[:200]
                            )
                            failed += 1
                            content = title

                        title = (title or "").replace("\x00", "")
                        content = (content or "").replace("\x00", "")
                        href = (href or "").replace("\x00", "")

                        combined_text = (
                            title + " " + content
                        ).lower()

                        tender = any(x in combined_text for x in (
                            "tender", "e-tender", "bid document", "ટેન્ડર"
                        ))
                        guarantee = any(x in combined_text for x in (
                            "guarantee period", "under guarantee",
                            "performance guarantee", "ગેરંટ"
                        ))
                        road_related = any(
                            x in combined_text for x in TERMS
                        )

                        category = (
                            "TENDER_NOTICE" if tender else
                            "INFRASTRUCTURE_GUARANTEE_REGISTER" if guarantee else
                            "ROAD_INFRASTRUCTURE_NOTICE" if road_related else
                            "GENERAL_NOTICE"
                        )

                        metadata = {
                            "category": category,
                            "road_related": road_related,
                            "project_candidate": False,
                            "verification_status": "UNREVIEWED",
                            "requires_human_review": True,
                            "automatic_project_creation": False,
                            "document_type": (
                                "PDF" if (
                                    urlparse(href).path.lower().endswith(".pdf")
                                    or (
                                        existing_response is not None
                                        and existing_response.content.startswith(b"%PDF")
                                    )
                                ) else "WEB_DOCUMENT"
                            ),
                            "source_type": "VMC_OFFICIAL_DOCUMENT",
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
                                .values(last_checked_at=datetime.now(timezone.utc))
                            )
                            db.commit()
                    except Exception:
                        logger.exception(
                            "Could not update source check timestamp: %s", name
                        )

                results.append({
                    "source": name,
                    "status": "FAILED",
                    "error": str(exc)[:500],
                })

    logger.info("VMC collection summary: %s", results)
    return results
