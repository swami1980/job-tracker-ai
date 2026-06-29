import { useState } from 'react'
import TabBar from './components/TabBar'
import JobCard from './components/JobCard'
import { useJobs } from './hooks/useJobs'
import type { TabId } from './hooks/useJobs'

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('new')
  const { newJobs, appliedJobs, skippedJobs, loading, error, refresh, apply, skip } = useJobs()

  const tabs = [
    { id: 'new' as TabId, label: 'New', count: newJobs.length },
    { id: 'applied' as TabId, label: 'Applied', count: appliedJobs.length },
    { id: 'skipped' as TabId, label: 'Skipped', count: skippedJobs.length },
  ]

  const jobs = activeTab === 'new' ? newJobs : activeTab === 'applied' ? appliedJobs : skippedJobs

  return (
    <div className="flex flex-col h-screen bg-slate-950">
      <header className="flex items-center justify-between px-6 py-4 bg-slate-900 border-b border-slate-800 shrink-0">
        <div>
          <h1 className="text-base font-bold text-white">💼 Job Tracker AI</h1>
          <p className="text-xs text-slate-500">EM · TPM · AWS · NY / NJ / Philadelphia</p>
        </div>
        <button
          onClick={refresh}
          disabled={loading}
          className="text-xs px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors disabled:opacity-40"
        >
          {loading ? 'Loading...' : '↻ Refresh'}
        </button>
      </header>

      <div className="px-6 pt-4">
        <TabBar tabs={tabs} active={activeTab} onChange={setActiveTab} />
      </div>

      <main className="flex-1 overflow-y-auto px-6 py-4">
        {error && (
          <div className="text-sm text-red-400 bg-red-950 border border-red-800 rounded-lg px-4 py-3 mb-4">
            {error}
          </div>
        )}

        {!error && jobs.length === 0 && !loading && (
          <div className="text-center text-slate-500 mt-20 text-sm">
            {activeTab === 'new'
              ? 'No new jobs yet. Open LinkedIn job search and the extension will populate this list.'
              : `No ${activeTab} jobs yet.`}
          </div>
        )}

        <div className="flex flex-col gap-3 max-w-2xl mx-auto">
          {jobs.map(job => (
            <JobCard
              key={job.job_id}
              job={job}
              onApply={apply}
              onSkip={skip}
            />
          ))}
        </div>
      </main>
    </div>
  )
}
