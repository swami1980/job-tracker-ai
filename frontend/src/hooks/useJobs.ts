import { useState, useCallback, useEffect } from 'react'
import { fetchJobs, applyJob, skipJob } from '../api/client'
import type { Job } from '../api/client'

export type TabId = 'new' | 'applied' | 'skipped'

export function useJobs() {
  const [newJobs, setNewJobs] = useState<Job[]>([])
  const [appliedJobs, setAppliedJobs] = useState<Job[]>([])
  const [skippedJobs, setSkippedJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [n, a, s] = await Promise.all([
        fetchJobs('new'),
        fetchJobs('applied'),
        fetchJobs('skipped'),
      ])
      setNewJobs(n)
      setAppliedJobs(a)
      setSkippedJobs(s)
    } catch {
      setError('Cannot reach backend. Is it running on port 8002?')
    } finally {
      setLoading(false)
    }
  }, [])

  const apply = useCallback(async (job: Job) => {
    window.open(job.url, '_blank')
    await applyJob(job.job_id)
    setNewJobs(prev => prev.filter(j => j.job_id !== job.job_id))
    setAppliedJobs(prev => [{ ...job, status: 'applied' }, ...prev])
  }, [])

  const skip = useCallback(async (job: Job) => {
    await skipJob(job.job_id)
    setNewJobs(prev => prev.filter(j => j.job_id !== job.job_id))
    setSkippedJobs(prev => [{ ...job, status: 'skipped' }, ...prev])
  }, [])

  useEffect(() => { refresh() }, [refresh])

  return { newJobs, appliedJobs, skippedJobs, loading, error, refresh, apply, skip }
}
