const BASE = 'http://localhost:8002'

export interface Job {
  id: number
  job_id: string
  title: string
  company: string
  location: string | null
  posted_at: string | null
  url: string
  status: 'new' | 'applied' | 'skipped'
  ingested_at: string
  actioned_at: string | null
}

export async function fetchJobs(status: 'new' | 'applied' | 'skipped'): Promise<Job[]> {
  const res = await fetch(`${BASE}/api/jobs?status=${status}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export async function applyJob(jobId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/jobs/${jobId}/apply`, { method: 'PATCH' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

export async function skipJob(jobId: string): Promise<void> {
  const res = await fetch(`${BASE}/api/jobs/${jobId}/skip`, { method: 'PATCH' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
}

export interface JobDetails {
  required_years: string
  required_skills: string[]
  nice_to_have: string[]
  red_flags: string[]
  sources: Record<string, string>
  raw_jd?: string
  extracted_at?: string
}

export async function analyzeJob(jobId: string): Promise<JobDetails> {
  const res = await fetch(`${BASE}/api/jobs/${jobId}/analyze`, { method: 'POST' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
