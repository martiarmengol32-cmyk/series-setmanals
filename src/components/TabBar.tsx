import { t } from '../i18n/ca'

export type Tab = 'dashboard' | 'plan' | 'history' | 'import' | 'settings'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'dashboard', label: t.tabDashboard, icon: 'M5 20v-6M12 20V9M19 20V4' },
  { id: 'plan', label: t.tabPlan, icon: 'M4 7l1.5 1.5L8 5.5M4 16l1.5 1.5L8 14.5M12 7h8M12 16h8' },
  { id: 'history', label: t.tabHistory, icon: 'M4 4v16h16M8 14l3.5-4 3 2.5L20 6' },
  { id: 'import', label: t.tabImport, icon: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14' },
  {
    id: 'settings',
    label: t.tabSettings,
    icon: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8M12 5.4a6.6 6.6 0 100 13.2 6.6 6.6 0 000-13.2z',
  },
]

export function TabBar({ current, onChange }: { current: Tab; onChange: (tab: Tab) => void }) {
  return (
    <nav className="tabs" aria-label={t.tabs}>
      {TABS.map(({ id, label, icon }) => (
        <button key={id} aria-current={current === id ? 'page' : undefined} onClick={() => onChange(id)}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
            <path d={icon} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {label}
        </button>
      ))}
    </nav>
  )
}
