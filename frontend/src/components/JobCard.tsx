import { useState } from 'react'
import type { Job, JobDetails } from '../api/client'
import { analyzeJob } from '../api/client'

interface Props {
  job: Job
  onApply?: (job: Job) => void
  onSkip?: (job: Job) => void
}

function timeAgo(iso: string | null): string {
  if (!iso) return ''
  const ms = Date.now() - new Date(iso).getTime()
  const h = Math.floor(ms / 3_600_000)
  if (h < 1) return 'just now'
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function Tag({ text, variant }: { text: string; variant: 'skill' | 'nice' | 'flag' }) {
  const cls =
    variant === 'skill'
      ? 'bg-blue-900/40 text-blue-300 border-blue-800'
      : variant === 'nice'
      ? 'bg-slate-800 text-slate-300 border-slate-700'
      : 'bg-red-900/40 text-red-300 border-red-800'
  return (
    <span className={`text-xs px-2 py-0.5 rounded border ${cls}`}>{text}</span>
  )
}

export default function JobCard({ job, onApply, onSkip }: Props) {
  const isNew = job.status === 'new'
  const [details, setDetails] = useState<JobDetails | null>(null)
  const [loading, setLoading] = useState(false)
  const [showRaw, setShowRaw] = useState(false)
  const [error, setError] = useState('')

  async function handleAnalyze() {
    if (details) { setDetails(null); return }
    setLoading(true)
    setError('')
    try {
      const d = await analyzeJob(job.job_id)
      setDetails(d)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : ''
      setError(msg.includes('400') ? 'Click this job on LinkedIn first to capture the JD' : 'Analysis failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col gap-3 hover:border-slate-700 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <a
            href={job.url}
            target="_blank"
            rel="noreferrer"
            className="text-base font-semibold text-white hover:text-blue-400 transition-colors line-clamp-2"
          >
            {job.title}
          </a>
          <p className="text-sm text-slate-400 mt-0.5">
            {job.company}
            {job.location && <span className="text-slate-500"> · {job.location}</span>}
          </p>
        </div>
        {job.posted_at && (
          <span className="text-xs text-slate-500 shrink-0 mt-0.5">{timeAgo(job.posted_at)}</span>
        )}
      </div>

      {isNew && (
        <div className="flex gap-2 justify-end items-center">
          <button
            onClick={handleAnalyze}
            disabled={loading}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 transition-colors disabled:opacity-50"
          >
            {loading ? 'Analyzing...' : details ? 'Hide JD' : 'Analyze JD'}
          </button>
          <button
            onClick={() => onSkip?.(job)}
            className="text-xs px-3 py-1.5 rounded-lg border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 transition-colors"
          >
            Skip
          </button>
          <button
            onClick={() => onApply?.(job)}
            className="text-xs px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors"
          >
            Apply →
          </button>
        </div>
      )}

      {error && <p className="text-xs text-red-400">{error}</p>}

      {details && (
        <div className="border-t border-slate-800 pt-3 flex flex-col gap-3">
          {details.required_years && (
            <div>
              <p className="text-xs text-slate-500 mb-1">Experience required</p>
              <p className="text-sm text-white">{details.required_years}</p>
            </div>
          )}

          {details.required_skills.length > 0 && (
            <div>
              <p className="text-xs text-slate-500 mb-1">Required skills</p>
              <div className="flex flex-wrap gap-1.5">
                {details.required_skills.map(s => <Tag key={s} text={s} variant="skill" />)}
              </div>
            </div>
          )}

          {details.nice_to_have.length > 0 && (
            <div>
              <p className="text-xs text-slate-500 mb-1">Nice to have</p>
              <div className="flex flex-wrap gap-1.5">
                {details.nice_to_have.map(s => <Tag key={s} text={s} variant="nice" />)}
              </div>
            </div>
          )}

          {details.red_flags.length > 0 && (
            <div>
              <p className="text-xs text-slate-500 mb-1">Red flags</p>
              <div className="flex flex-wrap gap-1.5">
                {details.red_flags.map(s => <Tag key={s} text={s} variant="flag" />)}
              </div>
            </div>
          )}

          {details.raw_jd && (
            <button
              onClick={() => setShowRaw(r => !r)}
              className="text-xs text-slate-500 hover:text-slate-300 text-left"
            >
              {showRaw ? 'Hide raw JD' : 'Show raw JD'}
            </button>
          )}
          {showRaw && details.raw_jd && (
            <pre className="text-xs text-slate-400 whitespace-pre-wrap bg-slate-950 rounded p-3 max-h-60 overflow-y-auto">
              {details.raw_jd}
            </pre>
          )}
        </div>
      )}

      {job.status === 'applied' && (
        <div className="text-xs text-green-400 text-right">Applied {timeAgo(job.actioned_at)}</div>
      )}

      {job.status === 'skipped' && (
        <div className="text-xs text-slate-500 text-right">Skipped {timeAgo(job.actioned_at)}</div>
      )}
    </div>
  )
}
