import { useEffect, useState } from 'react'
import { BarChart3, BriefcaseBusiness, Github, Globe, Moon, Sun, UserCheck } from 'lucide-react'
import ProfileOverview from './components/ProfileOverview'
import PortfolioProjects from './components/PortfolioProjects'
import JobTracker from './components/JobTracker'
import { GITHUB_PROFILE_URL, GITHUB_REPO_URL, UI_TEXT } from './i18n'

export default function App() {
  const [activeTab, setActiveTab] = useState('profile')
  const [lang, setLang] = useState('en')
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('dashboard_theme') || 'dark'
    }
    return 'dark'
  })
  const [profiles, setProfiles] = useState(null)
  const [drilling, setDrilling] = useState(null)
  const [trackerData, setTrackerData] = useState(null)
  const [bridgeAvailable, setBridgeAvailable] = useState(false)
  const [loading, setLoading] = useState(true)

  const t = UI_TEXT[lang] || UI_TEXT.en

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('dashboard_theme', theme)
  }, [theme])

  useEffect(() => {
    async function loadAll() {
      try {
        const [profRes, drillRes] = await Promise.all([
          fetch('./data/profile.json'),
          fetch('./data/drilling_stats.json'),
        ])
        if (profRes.ok) setProfiles(await profRes.json())
        if (drillRes.ok) setDrilling(await drillRes.json())

        // Check local two-way Obsidian bridge (available only on localhost `npm run dev`)
        try {
          const healthRes = await fetch('/api/tracker/health')
          if (healthRes.ok) {
            const healthJson = await healthRes.json()
            if (healthJson?.ok) setBridgeAvailable(true)
          }
        } catch {
          setBridgeAvailable(false)
        }

        let trackerLoaded = false
        try {
          const privRes = await fetch(`./data/tracker_private.json?t=${Date.now()}`)
          if (privRes.ok) {
            const privJson = await privRes.json()
            if (privJson?.applications) {
              setTrackerData(privJson)
              trackerLoaded = true
            }
          }
        } catch {
          // Ignore and fallback to demo
        }

        if (!trackerLoaded) {
          const demoRes = await fetch('./data/tracker_demo.json')
          if (demoRes.ok) setTrackerData(await demoRes.json())
        }
      } finally {
        setLoading(false)
      }
    }
    loadAll()
  }, [])

  const currentProfile = profiles?.[lang] || profiles?.en || null

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 font-bold text-white shadow">
              AA
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">Alan Afandi, S.T.</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.navSubtitle}
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'profile', label: t.tabs.profile, icon: UserCheck },
              { id: 'portfolio', label: t.tabs.portfolio, icon: BarChart3 },
              { id: 'tracker', label: t.tabs.tracker, icon: BriefcaseBusiness },
            ].map((tab) => {
              const Icon = tab.icon
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                    active
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              )
            })}
          </nav>

          {/* Right Controls: GitHub + Theme + Language */}
          <div className="flex items-center gap-2">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-500/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              title="GitHub Repository"
              aria-label="GitHub Repository"
            >
              <Github className="h-3.5 w-3.5" />
              <span className="hidden md:inline">GitHub</span>
            </a>

            <button
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-500/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-blue-600" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>

            <button
              onClick={() => setLang((prev) => (prev === 'en' ? 'id' : 'en'))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-500/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              title="Switch CV Language"
            >
              <Globe className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              {lang.toUpperCase()}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
            Loading dashboard data...
          </div>
        ) : (
          <>
            {activeTab === 'profile' && (
              <ProfileOverview profile={currentProfile} lang={lang} drilling={drilling} />
            )}
            {activeTab === 'portfolio' && (
              <PortfolioProjects drilling={drilling} lang={lang} theme={theme} />
            )}
            {activeTab === 'tracker' && (
              <JobTracker
                trackerData={trackerData}
                onTrackerUpdated={setTrackerData}
                bridgeAvailable={bridgeAvailable}
                lang={lang}
                theme={theme}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-500 dark:border-slate-900 dark:text-slate-500">
        Built with React, Tailwind CSS, Recharts &amp; Python YAML/Markdown Sync •{' '}
        <a
          href={GITHUB_PROFILE_URL}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-blue-600 hover:underline dark:text-blue-400"
        >
          github.com/bhumi0624
        </a>
      </footer>
    </div>
  )
}
