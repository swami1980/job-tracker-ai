# Job Tracker AI

Tracks EM/TPM job postings from LinkedIn that require AWS knowledge, across NYC metro, NJ, and Philadelphia. Chrome extension extracts jobs as you browse LinkedIn; React app lets you Apply or Skip each one with full AI-powered fit scoring.

---

## Stack

| Layer | Tech |
|---|---|
| Chrome Extension | Manifest V3, vanilla JS |
| Backend | FastAPI, SQLite, Python 3.11+ |
| Frontend | React 18, TypeScript, Tailwind, Vite |
| AI (Phase 2) | Claude Sonnet — JD extraction, fit scoring, interview prep |

---

## Setup

### 1. Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8002 --reload
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev      # http://localhost:3002
```

### 3. Chrome Extension

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** → select the `extension/` folder
4. Pin the extension — it shows how many jobs were sent on each page

---

## Daily workflow

Open these LinkedIn searches one by one. The extension auto-extracts jobs on each page and as you paginate. Jobs accumulate in SQLite — duplicates are ignored automatically.

### Bookmark these searches

**Engineering Manager roles — NYC/NJ metro (last 24h):**
```
https://www.linkedin.com/jobs/search-results/?keywords=Software%20Engineering%20Manager&geoId=102571732&distance=50&f_TPR=r86400
```

**TPM roles — NYC/NJ metro (last 24h):**
```
https://www.linkedin.com/jobs/search-results/?keywords=Technical%20Program%20Manager&geoId=102571732&distance=50&f_TPR=r86400
```

**Engineering Manager roles — Philadelphia area (last 24h):**
```
https://www.linkedin.com/jobs/search-results/?keywords=Software%20Engineering%20Manager&geoId=102980109&distance=50&f_TPR=r86400
```

**TPM roles — Philadelphia area (last 24h):**
```
https://www.linkedin.com/jobs/search-results/?keywords=Technical%20Program%20Manager&geoId=102980109&distance=50&f_TPR=r86400
```

> **Note:** AWS knowledge is NOT in the search keywords — broad search captures all EM/TPM roles, then the AI layer (Phase 2) reads each JD and scores how well it matches your AWS background. This avoids missing good roles where AWS isn't in the job title.

`geoId=102571732` = NYC metro (covers NY + NJ within 50 miles)
`geoId=102980109` = Philadelphia metro
`f_TPR=r86400` = posted in last 24 hours

---

## Project structure

```
job-tracker-ai/
├── extension/
│   ├── manifest.json      Manifest V3 — fires on linkedin.com/jobs/search*
│   ├── content.js         Auto-extracts job cards, POSTs to backend, handles pagination
│   ├── popup.html         Status indicator
│   └── popup.js
├── backend/
│   └── app/
│       ├── main.py        FastAPI app (port 8002)
│       ├── db.py          SQLite init, schema (jobs, job_details, fit_scores, interview_prep)
│       ├── models.py      Pydantic schemas
│       └── api/jobs.py    CRUD endpoints
└── frontend/
    └── src/
        ├── App.tsx                    Tab layout (New / Applied / Skipped)
        ├── api/client.ts              Fetch wrappers
        ├── hooks/useJobs.ts           State management
        └── components/
            ├── TabBar.tsx
            └── JobCard.tsx            Apply → opens LinkedIn tab + marks applied
```
