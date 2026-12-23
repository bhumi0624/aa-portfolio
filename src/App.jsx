import { lazy, Suspense, useEffect, useState } from 'react'
import { Github, Globe, Mail, Moon, Sun } from 'lucide-react'
import ProfileOverview from './components/ProfileOverview'
const PortfolioProjects = lazy(() => import('./components/PortfolioProjects'))
const JobTracker = lazy(() => import('./components/JobTracker'))
import { GITHUB_PROFILE_URL, GITHUB_REPO_URL, UI_TEXT } from './i18n'

export default function App() {
  const [activeTab, setActiveTab] = useState('profile')
  const [lang, setLang] = useState('en')
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('dashboard_theme') || 'light'
    }
    return 'light'
  })
  const [profiles, setProfiles] = useState(null)
  const [drilling, setDrilling] = useState(null)
  const [trackerData, setTrackerData] = useState(null)
  const [bridgeAvailable, setBridgeAvailable] = useState(false)
  const isLocal = import.meta.env.DEV
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  const t = UI_TEXT[lang] || UI_TEXT.en

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('dashboard_theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = (UI_TEXT[lang] || UI_TEXT.en).pageTitle
  }, [lang])

  const loadAll = async () => {
    setLoading(true)
    setLoadError(false)
    try {
      const [profRes, drillRes] = await Promise.all([
        fetch('./data/profile.json'),
        fetch('./data/drilling_stats.json'),
      ])
      if (!profRes.ok || !drillRes.ok) throw new Error('Dashboard data failed to load')
      const [profileJson, drillingJson] = await Promise.all([profRes.json(), drillRes.json()])
      setProfiles(profileJson)
      setDrilling(drillingJson)

      if (isLocal) {
        // Local development keeps the private Obsidian tracker bridge available.
        let localBridgeAvailable = false
        try {
          const healthRes = await fetch('/api/tracker/health')
          if (healthRes.ok) {
            const healthJson = await healthRes.json()
            localBridgeAvailable = Boolean(healthJson?.ok)
          }
        } catch {
          localBridgeAvailable = false
        }
        setBridgeAvailable(localBridgeAvailable)

        let trackerLoaded = false
        if (localBridgeAvailable) {
          try {
            const privateRes = await fetch('/api/tracker/data')
            if (privateRes.ok) {
              const privateJson = await privateRes.json()
              if (privateJson?.applications) {
                setTrackerData(privateJson)
                trackerLoaded = true
              }
            }
          } catch {
            // The local-only demo remains a fallback when the private bridge is unavailable.
          }
        }

        if (!trackerLoaded) {
          const demoRes = await fetch('./data/tracker_demo.json')
          if (!demoRes.ok) throw new Error('Local tracker data failed to load')
          setTrackerData(await demoRes.json())
        }
      }
    } catch {
      setLoadError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const currentProfile = profiles?.[lang] || profiles?.en || null
  const tabs = [
    { id: 'profile', label: t.tabs.profile },
    { id: 'portfolio', label: t.tabs.portfolio },
    ...(isLocal ? [{ id: 'tracker', label: t.tabs.tracker }] : []),
  ]

  return (
    <div className="min-h-screen bg-bg text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:border focus:border-accent-line focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:text-ink"
      >
        {t.skipToContent}
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full"
            >
              <img
                src={theme === 'dark' ? './brand-badge-dark.png' : './brand-badge-light.png'}
                alt=""
                className="h-full w-full object-contain"
                width="32"
                height="32"
              />
            </span>
            <div className="leading-tight">
              <div className="font-display text-base font-semibold tracking-tight text-ink">
                Alan Afandi, S.T.
              </div>
              <div className="text-[11px] text-muted">{t.navSubtitle}</div>
            </div>
          </div>

          <nav aria-label={t.navLabel} className="order-3 w-full sm:order-none sm:w-auto">
            <div className="-mb-px flex flex-wrap items-center gap-x-4 gap-y-1">
              {tabs.map((tab) => {
                const active = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`border-b-2 px-1 pb-2 pt-1 text-sm font-medium transition-colors duration-150 sm:pb-3 ${
                      active
                        ? 'border-accent text-ink'
                        : 'border-transparent text-muted hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                )
              })}
            </div>
          </nav>

          <div className="flex items-center gap-1.5">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              aria-label={t.githubRepo}
              title={t.githubRepo}
              className="inline-flex items-center justify-center rounded-md border border-line bg-surface p-1.5 text-muted transition-colors duration-150 hover:border-line-strong hover:text-ink"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-panel"
              title={theme === 'dark' ? t.switchToLight : t.switchToDark}
              aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-clay" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{theme === 'dark' ? t.themeLight : t.themeDark}</span>
            </button>

            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'id' : 'en'))}
              aria-label={t.switchLanguage}
              title={t.switchLanguage}
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-panel"
            >
              <Globe className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              {lang.toUpperCase()}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        {loading ? (
          <div
            role="status"
            className="flex h-64 items-center justify-center text-sm text-muted"
          >
            {t.loading}
          </div>
        ) : loadError ? (
          <section className="mx-auto flex min-h-64 max-w-xl flex-col items-start justify-center gap-4" role="alert">
            <p className="text-sm text-danger">{t.loadFailed}</p>
            <button
              type="button"
              onClick={loadAll}
              className="rounded-md border border-line-strong bg-surface px-3 py-2 text-sm font-medium text-ink transition-colors duration-150 hover:bg-panel"
            >
              {t.retry}
            </button>
          </section>
        ) : (
          <>
            {activeTab === 'profile' && (
              <ProfileOverview profile={currentProfile} lang={lang} drilling={drilling} />
            )}
            {activeTab === 'portfolio' && (
              <Suspense
                fallback={(
                  <div role="status" className="flex min-h-64 items-center justify-center text-sm text-muted">
                    {t.loading}
                  </div>
                )}
              >
                <PortfolioProjects drilling={drilling} lang={lang} theme={theme} />
              </Suspense>
            )}
            {isLocal && activeTab === 'tracker' && trackerData && (
              <Suspense
                fallback={(
                  <div role="status" className="flex min-h-64 items-center justify-center text-sm text-muted">
                    {t.loading}
                  </div>
                )}
              >
                <JobTracker
                  trackerData={trackerData}
                  onTrackerUpdated={setTrackerData}
                  bridgeAvailable={bridgeAvailable}
                  lang={lang}
                  theme={theme}
                />
              </Suspense>
            )}
          </>
        )}
      </main>

      {currentProfile?.personal?.email && (!isLocal || activeTab !== 'tracker') && (
        <a
          href={`mailto:${currentProfile.personal.email}?subject=${encodeURIComponent(lang === 'id' ? 'Permintaan CV lengkap — Alan Afandi' : 'Request for full CV — Alan Afandi')}&body=${encodeURIComponent(lang === 'id' ? 'Halo Alan, saya ingin meminta CV lengkap untuk keperluan rekrutmen.\n\nNama: \nPerusahaan: \nPosisi: ' : 'Hello Alan, I would like to request your full CV for recruitment purposes.\n\nName: \nCompany: \nPosition: ')}`}
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-md bg-accent px-4 py-3 text-sm font-semibold text-white shadow-md transition-colors duration-150 hover:bg-accent-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:bottom-28 lg:right-6"
        >
          <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t.requestFullCV}
        </a>
      )}

      <footer className="mt-16 border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>{t.footerBuilt}</p>
          <a
            href={GITHUB_PROFILE_URL}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-accent underline-offset-4 hover:underline"
          >
            github.com/bhumi0624
          </a>
        </div>
      </footer>
    </div>
  )
}
