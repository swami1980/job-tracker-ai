from pydantic import BaseModel
from typing import Optional


class JobIn(BaseModel):
    job_id: str
    title: str
    company: str
    location: Optional[str] = None
    posted_at: Optional[str] = None
    url: str


class IngestRequest(BaseModel):
    jobs: list[JobIn]


class IngestResponse(BaseModel):
    received: int
    inserted: int


class JDStoreRequest(BaseModel):
    jd_text: str


class Job(BaseModel):
    id: int
    job_id: str
    title: str
    company: str
    location: Optional[str]
    posted_at: Optional[str]
    url: str
    status: str
    ingested_at: str
    actioned_at: Optional[str]
