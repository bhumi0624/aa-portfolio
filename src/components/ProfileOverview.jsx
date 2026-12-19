import { useState } from 'react'
import {
  Award,
  Briefcase,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  ExternalLink,
  Github,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  Phone,
  Sparkles,
} from 'lucide-react'
import { GITHUB_PROFILE_URL, UI_TEXT } from '../i18n'

const ROLE_HIGHLIGHTS = {
  en: {
    all: {
      badge: 'Geologist & Mining Data Analyst',
      note: 'Combining >6 years of nickel laterite & manganese exploration with PostgreSQL, Python, Power BI, and 3D modeling.',
    },
    geologist: {
      badge: 'Senior Exploration & Database Geologist',
      note: 'Section Head Resource Development leading 995+ drill holes, QA/QC governance, Leapfrog Geo 3D, Surpac, ArcGIS, and KCMI/JORC reporting.',
    },
    analyst: {
      badge: 'Mining Data Analyst & BI Developer',
      note: 'Built the 1,789.70 Ha Integrated Reclamation Dashboard (Power Pivot, Advanced DAX, FIFO/COGS) and managed 42,746+ sample database records.',
    },
  },
  id: {
    all: {
      badge: 'Geologist & Mining Data Analyst',
      note: 'Memadukan >6 tahun pengalaman eksplorasi nikel laterit & mangan dengan PostgreSQL, Python, Power BI, dan pemodelan 3D.',
    },
    geologist: {
      badge: 'Senior Exploration & Database Geologist',
      note: 'Section Head Resource Development memimpin 995+ titik bor, tata kelola QA/QC, Leapfrog Geo 3D, Surpac, ArcGIS, dan pelaporan KCMI/JORC.',
    },
    analyst: {
      badge: 'Mining Data Analyst & BI Developer',
      note: 'Membangun Integrated Reclamation Dashboard 1.789,70 Ha (Power Pivot, Advanced DAX, FIFO/COGS) dan mengelola 42.746+ data sampel.',
    },
  },
}

const CV_DOWNLOADS = {
  en: [
    { href: './cv/CV-Alan-Afandi-Technical-EN.pdf', label: 'Technical (EN)', primary: true },
    { href: './cv/CV-Alan-Afandi-Minimalist-EN.pdf', label: 'ATS Minimalist (EN)', primary: false },
    { href: './cv/CV-Alan-Afandi-Classic-EN.pdf', label: 'Classic (EN)', primary: false },
  ],
  id: [
    { href: './cv/CV-Alan-Afandi-Teknis-ID.pdf', label: 'Teknis (ID)', primary: true },
    { href: './cv/CV-Alan-Afandi-Minimalis-ID.pdf', label: 'Minimalis ATS (ID)', primary: false },
    { href: './cv/CV-Alan-Afandi-Klasik-ID.pdf', label: 'Klasik (ID)', primary: false },
  ],
}

export default function ProfileOverview({ profile, lang, drilling }) {
  const [focus, setFocus] = useState('all')
  const [expFilter, setExpFilter] = useState('all')
  const [copiedEmail, setCopiedEmail] = useState(false)

  if (!profile) return null

  const t = (UI_TEXT[lang] || UI_TEXT.en).profile
  const roleMap = ROLE_HIGHLIGHTS[lang] || ROLE_HIGHLIGHTS.en
  const { personal, summary, summary_teknis, key_metrics, tech_badges, experiences, education, trainings, skills, languages } = profile
  const cvButtons = CV_DOWNLOADS[lang] || CV_DOWNLOADS.en

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(personal.email)
      setCopiedEmail(true)
      setTimeout(() => setCopiedEmail(false), 2000)
    } catch {
      // Ignore clipboard failure
    }
  }

  const filteredExperiences = (experiences || []).filter((exp) => {
    if (expFilter === 'all') return true
    const text = `${exp.title} ${(exp.bullets_teknis || exp.bullets || []).join(' ')}`.toLowerCase()
    if (expFilter === 'data') return /data|dashboard|sql|postgres|python|dax|power|access|reconcil/.test(text)
    if (expFilter === 'modeling') return /leapfrog|arcgis|surpac|model|gis|mapping|resource/.test(text)
    if (expFilter === 'field') return /drilling|wellsite|core|rig|sampling|laterit|manganese/.test(text)
    return true
  })

  const grandTotal = drilling?.grand_total

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-slate-50 to-blue-50/70 p-6 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/40 dark:shadow-xl">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <img
              src="./avatar.jpg"
              alt={personal.name}
              className="h-24 w-24 rounded-2xl border-2 border-blue-500/40 object-cover shadow-md"
            />
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-300">
                <Sparkles className="h-3.5 w-3.5" />
                {roleMap[focus].badge}
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {personal.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  {personal.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <a
                    href={`mailto:${personal.email}`}
                    className="inline-flex items-center gap-1.5 hover:text-blue-600 dark:hover:text-blue-300"
                  >
                    <Mail className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                    {personal.email}
                  </a>
                  <button
                    onClick={handleCopyEmail}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-blue-500/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    title={t.copyEmail}
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-500" />
                        {t.copied}
                      </>
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                  {personal.phone}
                </span>
                <a
                  href={personal.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  LinkedIn <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href={GITHUB_PROFILE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-slate-800 hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-300"
                >
                  <Github className="h-3.5 w-3.5" /> {t.githubProfile} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Language-Synced Download CV Actions */}
          <div className="flex flex-col gap-2 sm:items-end">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.downloadTitle}
            </span>
            <div className="flex flex-wrap gap-2">
              {cvButtons.map((btn) => (
                <a
                  key={btn.href}
                  href={btn.href}
                  target="_blank"
                  rel="noreferrer"
                  className={
                    btn.primary
                      ? 'inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-500'
                      : 'inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-800'
                  }
                >
                  <Download className="h-3.5 w-3.5" /> {btn.label}
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Role Focus Switcher */}
        <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800/80">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t.perspective}
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950/60">
              {[
                { id: 'all', label: t.perspectives.all },
                { id: 'geologist', label: t.perspectives.geologist },
                { id: 'analyst', label: t.perspectives.analyst },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setFocus(item.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                    focus === item.id
                      ? 'bg-blue-600 text-white shadow'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {focus === 'all' ? summary_teknis || summary : roleMap[focus].note}
          </p>
        </div>
      </section>

      {/* KPI Metrics Row */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {(key_metrics || []).map((m, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-500/40 dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none"
          >
            <div className="text-xl font-bold text-blue-600 dark:text-blue-400 sm:text-2xl">{m.value}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{m.label}</div>
          </div>
        ))}
      </section>

      {grandTotal && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/5 dark:text-emerald-300">
          <span className="font-medium">{t.verifiedDrilling}</span>
          <span className="font-semibold">
            {grandTotal.holes.toLocaleString()} Holes • {grandTotal.meters.toLocaleString()} m •{' '}
            {grandTotal.samples.toLocaleString()} Samples • {grandTotal.avg_recovery}% Avg Recovery
          </span>
        </div>
      )}

      {/* Tech Stack Badges */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/70 dark:shadow-none">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
          <Layers className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          {t.coreStack}
        </h2>
        <div className="flex flex-wrap gap-2">
          {(tech_badges || []).map((badge, i) => (
            <span
              key={i}
              className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-slate-200"
            >
              {badge}
            </span>
          ))}
        </div>
      </section>

      {/* Main 2-Column Body: Timeline + Skills/Education */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Career Timeline */}
        <section className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-white">
              <Briefcase className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              {t.timeline}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: t.filters.all },
                { id: 'data', label: t.filters.data },
                { id: 'modeling', label: t.filters.modeling },
                { id: 'field', label: t.filters.field },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setExpFilter(f.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    expFilter === f.id
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredExperiences.map((exp) => {
              const bullets = exp.bullets_teknis || exp.bullets || []
              const isBreak = exp.type === 'career_break'
              return (
                <div
                  key={exp.id}
                  className={`rounded-xl border p-5 shadow-sm transition dark:shadow-none ${
                    isBreak
                      ? 'border-amber-300 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-500/5'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">{exp.title}</h3>
                      {exp.company && (
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">{exp.company}</p>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 sm:text-right">
                      <div className="font-medium text-slate-700 dark:text-slate-300">{exp.date}</div>
                      {exp.location && <div>{exp.location}</div>}
                    </div>
                  </div>

                  {isBreak ? (
                    <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-300">
                      {exp.short_description_teknis || exp.short_description}
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        {/* Right Sidebar: Skills, Education, Certifications */}
        <aside className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <Database className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              {t.competencies}
            </h2>
            <div className="space-y-3">
              {(skills || []).map((s, i) => (
                <div key={i} className="border-b border-slate-100 pb-2.5 last:border-0 last:pb-0 dark:border-slate-800/80">
                  <div className="text-xs font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                    {s.category}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{s.description}</p>
                </div>
              ))}
            </div>
          </div>

          {education && (
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
              <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                <GraduationCap className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                {t.education}
              </h2>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{education.degree}</div>
              <div className="text-xs font-medium text-blue-600 dark:text-blue-400">
                {education.university} • {education.year}
              </div>
              <div className="mt-1.5 inline-block rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                GPA: {education.gpa}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {education.thesis_teknis || education.thesis}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
              <Award className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              {t.certifications}
            </h2>
            <div className="space-y-2.5">
              {(trainings || []).map((tItem, i) => (
                <div key={i} className="flex items-start justify-between gap-2 text-xs">
                  <div>
                    <div className="font-medium text-slate-800 dark:text-slate-200">{tItem.name}</div>
                    <div className="text-slate-500 dark:text-slate-400">{tItem.provider}</div>
                  </div>
                  <span className="shrink-0 rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    {tItem.year}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/75 dark:shadow-none">
            <h2 className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">
              {t.languages}
            </h2>
            <div className="space-y-1.5 text-xs">
              {(languages || []).map((l, i) => (
                <div key={i} className="flex justify-between text-slate-700 dark:text-slate-300">
                  <span className="font-medium text-slate-900 dark:text-white">{l.name}</span>
                  <span className="text-slate-500 dark:text-slate-400">{l.level_short}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
