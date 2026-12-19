import { useState } from 'react'
import { useBackupWarning } from '../../hooks/useBackupWarning'
import { ts } from '../../i18n/caSettings'
import type { Settings } from '../../types'
import { BandsPage } from './BandsPage'
import { CatalogPage } from './CatalogPage'
import { DataPage } from './DataPage'
import { HevyPage } from './HevyPage'
import { MusclesPage } from './MusclesPage'
import { AboutPage, DisplayPage, PlanningPage, WeekPage } from './SimplePages'
import { TargetsPage } from './TargetsPage'

const PAGES = [
  { id: 'bands', title: ts.bands, hint: ts.bandsHint, Page: BandsPage },
  { id: 'targets', title: ts.targets, hint: ts.targetsHint, Page: TargetsPage },
  { id: 'muscles', title: ts.muscles, hint: ts.musclesHint, Page: MusclesPage },
  { id: 'catalog', title: ts.catalog, hint: ts.catalogHint, Page: CatalogPage },
  { id: 'hevy', title: ts.hevy, hint: ts.hevyHint, Page: HevyPage },
  { id: 'planning', title: ts.planning, hint: ts.planningHint, Page: PlanningPage },
  { id: 'display', title: ts.display, hint: ts.displayHint, Page: DisplayPage },
  { id: 'week', title: ts.week, hint: ts.weekHint, Page: WeekPage },
  { id: 'data', title: ts.data, hint: ts.dataHint, Page: DataPage },
  { id: 'about', title: ts.about, hint: ts.aboutHint, Page: AboutPage },
]

export function SettingsScreen({ settings }: { settings: Settings }) {
  const [pageId, setPageId] = useState<string | null>(null)
  const warning = useBackupWarning(settings)
  const open = (id: string | null) => {
    setPageId(id)
    window.scrollTo(0, 0)
  }
  const page = PAGES.find((p) => p.id === pageId)

  if (page) {
    return (
      <main>
        <div>
          <button className="back" onClick={() => open(null)}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {ts.back}
          </button>
          <h1 className="screen-title">{page.title}</h1>
        </div>
        <page.Page settings={settings} />
      </main>
    )
  }
  return (
    <main>
      <h1 className="screen-title">{ts.title}</h1>
      <ul className="rows">
        {PAGES.map(({ id, title, hint }) => (
          <li key={id}>
            <button className="row-button" onClick={() => open(id)}>
              <span>
                {title}
                <small className={id === 'data' && warning ? 'warning' : ''}>{id === 'data' && warning ? warning : hint}</small>
              </span>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}
