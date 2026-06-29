import re
import json
import httpx
from anthropic import Anthropic

_client = Anthropic()

_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    )
}

_SYSTEM = """You are a precise job description analyzer for engineering management roles.
Extract ONLY facts explicitly stated in the job description. Never infer or add information not present.
For each extracted item, include a short verbatim quote as evidence.
Return valid JSON only — no markdown fences, no explanation outside the JSON."""

_PROMPT = """Extract requirements from this job description into this exact JSON structure:
{{
  "required_years": "quoted text or empty string if not stated",
  "required_skills": ["skill1", "skill2"],
  "nice_to_have": ["skill1", "skill2"],
  "red_flags": ["list only genuine concerns: mandatory relocation, 24/7 on-call, very niche skill gaps"],
  "sources": {{
    "required_years": "verbatim quote from JD, or empty",
    "red_flags": "verbatim quote if any red flags found, or empty"
  }}
}}

Job Description:
{jd_text}"""


async def fetch_jd_text(job_id: str) -> str:
    url = f"https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/{job_id}"
    async with httpx.AsyncClient() as http:
        resp = await http.get(url, headers=_HEADERS, follow_redirects=True, timeout=15)
        resp.raise_for_status()
        html = resp.text

    # Strip HTML tags and decode common entities
    text = re.sub(r'<[^>]+>', ' ', html)
    for ent, ch in [('&amp;', '&'), ('&lt;', '<'), ('&gt;', '>'), ('&#39;', "'"), ('&nbsp;', ' '), ('&quot;', '"')]:
        text = text.replace(ent, ch)
    text = re.sub(r'\s+', ' ', text).strip()
    return text[:6000]


def extract_requirements(jd_text: str) -> dict:
    resp = _client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1500,
        system=_SYSTEM,
        messages=[{"role": "user", "content": _PROMPT.format(jd_text=jd_text)}],
    )

    raw = resp.content[0].text.strip()
    match = re.search(r'\{.*\}', raw, re.DOTALL)
    if match:
        try:
            return json.loads(match.group())
        except json.JSONDecodeError:
            pass

    return {
        "required_years": "",
        "required_skills": [],
        "nice_to_have": [],
        "red_flags": [],
        "sources": {},
    }
