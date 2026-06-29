import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "jobs.db"


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS jobs (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                job_id      TEXT UNIQUE NOT NULL,
                title       TEXT NOT NULL,
                company     TEXT NOT NULL,
                location    TEXT,
                posted_at   TEXT,
                url         TEXT NOT NULL,
                status      TEXT NOT NULL DEFAULT 'new',
                ingested_at TEXT NOT NULL DEFAULT (datetime('now')),
                actioned_at TEXT
            );

            CREATE TABLE IF NOT EXISTS job_details (
                job_id          TEXT PRIMARY KEY REFERENCES jobs(job_id),
                raw_jd          TEXT,
                required_skills TEXT,
                nice_to_have    TEXT,
                required_years  TEXT,
                red_flags       TEXT,
                sources         TEXT,
                extracted_at    TEXT
            );

            CREATE TABLE IF NOT EXISTS fit_scores (
                job_id      TEXT PRIMARY KEY REFERENCES jobs(job_id),
                score       REAL,
                breakdown   TEXT,
                scored_at   TEXT
            );

            CREATE TABLE IF NOT EXISTS interview_prep (
                job_id      TEXT PRIMARY KEY REFERENCES jobs(job_id),
                questions   TEXT,
                created_at  TEXT
            );
        """)
