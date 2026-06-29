import json
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Query
from app.db import get_conn
from app.models import IngestRequest, IngestResponse, Job, JDStoreRequest

router = APIRouter(prefix="/api/jobs")


@router.post("/ingest", response_model=IngestResponse)
def ingest_jobs(req: IngestRequest):
    inserted = 0
    with get_conn() as conn:
        for job in req.jobs:
            cur = conn.execute(
                """
                INSERT OR IGNORE INTO jobs (job_id, title, company, location, posted_at, url)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (job.job_id, job.title, job.company, job.location, job.posted_at, job.url),
            )
            inserted += cur.rowcount
    return IngestResponse(received=len(req.jobs), inserted=inserted)


@router.get("", response_model=list[Job])
def list_jobs(status: str = Query("new", pattern="^(new|applied|skipped)$")):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM jobs WHERE status = ? ORDER BY ingested_at DESC",
            (status,),
        ).fetchall()
    return [Job(**dict(row)) for row in rows]


@router.patch("/{job_id}/apply")
def apply_job(job_id: str):
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        cur = conn.execute(
            "UPDATE jobs SET status='applied', actioned_at=? WHERE job_id=?",
            (now, job_id),
        )
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Job not found")
    return {"ok": True}


@router.post("/{job_id}/jd")
def store_jd(job_id: str, body: JDStoreRequest):
    with get_conn() as conn:
        conn.execute(
            """INSERT INTO job_details (job_id, raw_jd, required_skills, nice_to_have, required_years, red_flags, sources)
               VALUES (?, ?, '[]', '[]', '', '[]', '{}')
               ON CONFLICT(job_id) DO UPDATE SET raw_jd = excluded.raw_jd""",
            (job_id, body.jd_text),
        )
    return {"ok": True}


@router.get("/{job_id}/details")
def get_job_details(job_id: str):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM job_details WHERE job_id = ?", (job_id,)).fetchone()
    if not row:
        return None
    d = dict(row)
    for field in ("required_skills", "nice_to_have", "red_flags", "sources"):
        if d.get(field):
            d[field] = json.loads(d[field])
    return d


@router.post("/{job_id}/analyze")
async def analyze_job(job_id: str):
    with get_conn() as conn:
        existing = conn.execute("SELECT * FROM job_details WHERE job_id = ?", (job_id,)).fetchone()
        if existing and existing["extracted_at"]:
            d = dict(existing)
            for field in ("required_skills", "nice_to_have", "red_flags", "sources"):
                if d.get(field):
                    d[field] = json.loads(d[field])
            return d
        job = conn.execute("SELECT job_id FROM jobs WHERE job_id = ?", (job_id,)).fetchone()
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")

    with get_conn() as conn:
        jd_row = conn.execute("SELECT raw_jd FROM job_details WHERE job_id = ?", (job_id,)).fetchone()
    jd_text = jd_row["raw_jd"] if jd_row else None
    if not jd_text:
        raise HTTPException(status_code=400, detail="JD not captured yet — click this job on LinkedIn first")

    from app.services.jd_extractor import extract_requirements
    result = extract_requirements(jd_text)

    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        conn.execute(
            """INSERT OR REPLACE INTO job_details
               (job_id, raw_jd, required_skills, nice_to_have, required_years, red_flags, sources, extracted_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                job_id, jd_text,
                json.dumps(result.get("required_skills", [])),
                json.dumps(result.get("nice_to_have", [])),
                result.get("required_years", ""),
                json.dumps(result.get("red_flags", [])),
                json.dumps(result.get("sources", {})),
                now,
            ),
        )
    return result


@router.patch("/{job_id}/skip")
def skip_job(job_id: str):
    now = datetime.now(timezone.utc).isoformat()
    with get_conn() as conn:
        cur = conn.execute(
            "UPDATE jobs SET status='skipped', actioned_at=? WHERE job_id=?",
            (now, job_id),
        )
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Job not found")
    return {"ok": True}
