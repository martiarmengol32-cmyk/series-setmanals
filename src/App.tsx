import { Component, useState, type ReactNode } from 'react'
import { TabBar, type Tab } from './components/TabBar'
import { useTheme } from './hooks/useTheme'
import { useSettings } from './hooks/useWeek'
import { t } from './i18n/ca'
import { Dashboard } from './screens/Dashboard'
import { History } from './screens/History'
import { Import } from './screens/Import'
import { Plan } from './screens/Plan'
import { SettingsScreen } from './screens/settings/SettingsScreen'

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <p className="fatal">{t.loadError}</p> : this.props.children
  }
}

function Screens() {
  const settings = useSettings()
  useTheme(settings?.theme)
  // Tapping the current tab again takes it back to its first page.
  const [visit, setVisit] = useState(0)
  const [tab, setTab] = useState<Tab>('dashboard')
  const show = (next: Tab) => {
    setTab(next)
    setVisit(visit + 1)
    window.scrollTo(0, 0)
  }
  if (!settings) return null
  return (
    <>
      {tab === 'dashboard' && <Dashboard settings={settings} onImport={() => show('import')} onPlan={() => show('plan')} />}
      {tab === 'plan' && <Plan settings={settings} />}
      {tab === 'history' && <History key={visit} settings={settings} />}
      {tab === 'import' && <Import settings={settings} onDone={() => show('dashboard')} />}
      {tab === 'settings' && <SettingsScreen key={visit} settings={settings} />}
      <TabBar current={tab} onChange={show} />
    </>
  )
}

export const App = () => (
  <ErrorBoundary>
    <Screens />
  </ErrorBoundary>
)
