from sqlalchemy import select, update
from database import SessionLocal
from models import Base

records = Base.metadata.tables["source_records"]

def classify(title, content):
    text = f"{title} {content}".lower()

    tender = any(x in text for x in (
        "tender", "e-tender", "re-invite", "estimated cost",
        "bid document", "ટેન્ડર", "ઇજારદાર"
    ))

    guarantee = any(x in text for x in (
        "under guarantee", "guarantee period",
        "performance guarantee", "ગેરંટ"
    ))

    completed = any(x in text for x in (
        "work completed", "road repaired", "road repair completed",
        "press note", "પેચવર્ક", "રોલિંગ કરી રોડ",
        "મોટરેબલ કરવામાં આવેલ"
    ))

    road_related = any(x in text for x in (
        "road", "bridge", "traffic", "pipeline",
        "pothole", "રસ્તા", "રોડ", "બ્રીજ", "માર્ગ"
    ))

    if tender:
        category = "TENDER_NOTICE"
    elif guarantee:
        category = "INFRASTRUCTURE_GUARANTEE_REGISTER"
    elif completed and road_related:
        category = "COMPLETED_WORK_NOTICE"
    elif road_related:
        category = "ROAD_INFRASTRUCTURE_NOTICE"
    else:
        category = "GENERAL_NOTICE"

    return {
        "category": category,
        "road_related": road_related,
        "project_candidate": False,
        "verification_status": "UNREVIEWED",
        "requires_human_review": True,
        "automatic_project_creation": False,
    }

with SessionLocal() as db:
    rows = db.execute(select(
        records.c.id,
        records.c.title,
        records.c.raw_content,
        records.c.extracted_data,
    )).mappings().all()

    counts = {}

    for row in rows:
        metadata = dict(row["extracted_data"] or {})
        result = classify(row["title"], row["raw_content"] or "")
        metadata.update(result)

        db.execute(update(records).where(
            records.c.id == row["id"]
        ).values(extracted_data=metadata))

        category = result["category"]
        counts[category] = counts.get(category, 0) + 1

    db.commit()

print("CLASSIFICATION COMPLETE")
print("Total records:", len(rows))
for category, count in sorted(counts.items()):
    print(f"{category}: {count}")

print("\nSAMPLE RECORDS")
with SessionLocal() as db:
    rows = db.execute(select(
        records.c.title,
        records.c.extracted_data,
    ).order_by(records.c.title).limit(15)).all()

    for row in rows:
        print(
            row.title,
            "=>",
            (row.extracted_data or {}).get("category")
        )
