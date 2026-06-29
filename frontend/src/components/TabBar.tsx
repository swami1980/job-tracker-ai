import type { TabId } from '../hooks/useJobs'

interface Tab {
  id: TabId
  label: string
  count: number
}

interface Props {
  tabs: Tab[]
  active: TabId
  onChange: (id: TabId) => void
}

export default function TabBar({ tabs, active, onChange }: Props) {
  return (
    <div className="flex border-b border-slate-800">
      {tabs.map(tab => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`px-5 py-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
            active === tab.id
              ? 'border-blue-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          {tab.label}
          <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${
            active === tab.id ? 'bg-blue-500 text-white' : 'bg-slate-800 text-slate-400'
          }`}>
            {tab.count}
          </span>
        </button>
      ))}
    </div>
  )
}
