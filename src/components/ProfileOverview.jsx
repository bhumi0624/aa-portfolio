import { useState } from 'react'
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Github,
  Mail,
  MapPin,
  Phone,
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
      badge: 'Geologist & Analis Data Tambang',
      note: 'Memadukan >6 tahun pengalaman eksplorasi nikel laterit & mangan dengan PostgreSQL, Python, Power BI, dan pemodelan 3D.',
    },
    geologist: {
      badge: 'Senior Geologist Eksplorasi & Basis Data',
      note: 'Section Head Resource Development memimpin 995+ titik bor, tata kelola QA/QC, Leapfrog Geo 3D, Surpac, ArcGIS, dan pelaporan KCMI/JORC.',
    },
    analyst: {
      badge: 'Analis Data Tambang & Pengembang BI',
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

const SECTION_LABEL = 'text-[11px] font-medium uppercase tracking-[0.14em] text-muted'
const SECONDARY_BTN =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-panel'

export default function ProfileOverview({ profile, lang, drilling }) {
  const [focus, setFocus] = useState('all')
  const [expFilter, setExpFilter] = useState('all')
  const [copiedEmail, setCopiedEmail] = useState(false)

  if (!profile) return null

  const t = (UI_TEXT[lang] || UI_TEXT.en).profile
  const roleMap = ROLE_HIGHLIGHTS[lang] || ROLE_HIGHLIGHTS.en
  const {
    personal,
    summary,
    summary_teknis,
    key_metrics,
    tech_badges,
    experiences,
    education,
    trainings,
    skills,
    languages,
    references,
  } = profile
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
    <div className="space-y-14">
      {/* Masthead */}
      <section className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-8">
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-clay">{t.eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl leading-[1.05] tracking-tight text-ink sm:text-5xl">
            {personal.name}
          </h1>
          <p className="mt-3 text-base font-medium text-accent">{roleMap[focus].badge}</p>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-accent" aria-hidden="true" />
              {personal.location}
            </span>
            <span className="inline-flex flex-wrap items-center gap-1.5">
              <a
                href={`mailto:${personal.email}`}
                className="inline-flex items-center gap-1.5 hover:text-ink"
              >
                <Mail className="h-4 w-4 text-accent" aria-hidden="true" />
                {personal.email}
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label={t.copyEmail}
                className="ml-1 inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-muted transition-colors duration-150 hover:border-line-strong hover:text-ink"
              >
                {copiedEmail ? (
                  <>
                    <Check className="h-3 w-3 text-accent" aria-hidden="true" />
                    <span aria-live="polite">{t.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    {t.copyEmail}
                  </>
                )}
              </button>
            </span>
            {personal.phone && (
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-accent" aria-hidden="true" />
                <span className="tabular-nums">{personal.phone}</span>
              </span>
            )}
            <a
              href={personal.linkedin_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-accent hover:underline"
            >
              LinkedIn <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <a
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-ink hover:underline"
            >
              <Github className="h-3.5 w-3.5" aria-hidden="true" /> {t.githubProfile}{' '}
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-7 border-t border-line pt-5">
            <span className={SECTION_LABEL}>{t.perspective}</span>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {[
                { id: 'all', label: t.perspectives.all },
                { id: 'geologist', label: t.perspectives.geologist },
                { id: 'analyst', label: t.perspectives.analyst },
              ].map((item) => {
                const active = focus === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFocus(item.id)}
                    aria-pressed={active}
                    className={`border-b-2 pb-1 text-sm font-medium transition-colors duration-150 ${
                      active
                        ? 'border-accent text-ink'
                        : 'border-transparent text-muted hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              {focus === 'all' ? summary_teknis || summary : roleMap[focus].note}
            </p>
          </div>
        </div>

        <div className="lg:col-span-4 lg:justify-self-end">
          <figure className="w-36 overflow-hidden rounded-lg border border-line bg-panel sm:w-48 lg:w-56">
            <img
              src="./avatar.jpg"
              alt={personal.name}
              width="1088"
              height="1456"
              className="block h-auto w-full"
            />
          </figure>
        </div>
      </section>

      {/* Download CV actions */}
      <section className="flex flex-col gap-3 border-y border-line py-5 md:flex-row md:items-center md:justify-between">
        <span className={SECTION_LABEL}>{t.downloadTitle}</span>
        <div className="flex flex-wrap gap-2">
          {cvButtons.map((btn) => (
            <a
              key={btn.href}
              href={btn.href}
              target="_blank"
              rel="noreferrer"
              className={
                btn.primary
                  ? 'inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-hover'
                  : SECONDARY_BTN
              }
            >
              <Download className="h-4 w-4" aria-hidden="true" /> {btn.label}
            </a>
          ))}
        </div>
      </section>

      {/* Metric ledger — first metric dominant */}
      <section aria-label={t.keyMetricsLabel} className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-6">
        {(key_metrics || []).map((m, idx) => (
          <div
            key={idx}
            className={`border-l border-line pl-4 ${idx === 0 ? 'col-span-2 lg:col-span-2' : 'lg:col-span-1'}`}
          >
            <div
              className={`font-display leading-none tracking-tight text-ink tabular-nums ${
                idx === 0 ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'
              }`}
            >
              {m.value}
            </div>
            <div className="mt-2 text-xs text-muted">{m.label}</div>
          </div>
        ))}
      </section>

      {grandTotal && (
        <section className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-lg border border-accent-line bg-accent-soft px-4 py-3">
          <span className="text-sm font-medium text-ink">{t.verifiedDrilling}</span>
          <span className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink tabular-nums">
            <span>
              <span className="font-display text-base">{grandTotal.holes.toLocaleString()}</span>{' '}
              {t.verifiedHoles}
            </span>
            <span>
              <span className="font-display text-base">{grandTotal.meters.toLocaleString()}</span>{' '}
              {t.verifiedMeters}
            </span>
            <span>
              <span className="font-display text-base">{grandTotal.samples.toLocaleString()}</span>{' '}
              {t.verifiedSamples}
            </span>
            <span>
              <span className="font-display text-base">{grandTotal.avg_recovery}%</span>{' '}
              {t.verifiedRecovery}
            </span>
          </span>
        </section>
      )}

      {/* Tech stack */}
      <section className="max-w-4xl">
        <h2 className={SECTION_LABEL}>{t.coreStack}</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {(tech_badges || []).map((badge, i) => (
            <li
              key={i}
              className="rounded-sm border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink"
            >
              {badge}
            </li>
          ))}
        </ul>
      </section>

      {/* Timeline + record sheet */}
      <div className="grid gap-10 lg:grid-cols-12">
        <section className="lg:col-span-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="font-display text-2xl tracking-tight text-ink">{t.timeline}</h2>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.timeline}>
              {[
                { id: 'all', label: t.filters.all },
                { id: 'data', label: t.filters.data },
                { id: 'modeling', label: t.filters.modeling },
                { id: 'field', label: t.filters.field },
              ].map((f) => {
                const active = expFilter === f.id
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setExpFilter(f.id)}
                    aria-pressed={active}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors duration-150 ${
                      active
                        ? 'border-brand bg-brand text-white'
                        : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    {f.label}
                  </button>
                )
              })}
            </div>
          </div>

          <ol className="mt-5 border-t border-line">
            {filteredExperiences.map((exp) => {
              const bullets = exp.bullets_teknis || exp.bullets || []
              const isBreak = exp.type === 'career_break'
              return (
                <li
                  key={exp.id}
                  className={`grid gap-1.5 border-b border-line py-5 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:gap-6 ${
                    isBreak ? 'bg-clay-soft px-3' : ''
                  }`}
                >
                  <div className="text-xs text-muted sm:pt-1">
                    <div className="font-medium text-ink tabular-nums">{exp.date}</div>
                    {exp.location && <div>{exp.location}</div>}
                  </div>
                  <div>
                    {isBreak && (
                      <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-clay">
                        {t.careerBreak}
                      </div>
                    )}
                    <h3 className="font-display text-lg leading-snug text-ink">{exp.title}</h3>
                    {exp.company && <p className="mt-0.5 text-sm font-medium text-accent">{exp.company}</p>}

                    {isBreak ? (
                      <p className="mt-2 text-sm leading-relaxed text-ink">
                        {exp.short_description_teknis || exp.short_description}
                      </p>
                    ) : (
                      <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-muted">
                        {bullets.map((b, i) => (
                          <li key={i} className="flex gap-2.5">
                            <span
                              aria-hidden="true"
                              className="mt-[0.55rem] h-1 w-1 shrink-0 rounded-full bg-accent"
                            />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        <aside className="space-y-6 lg:col-span-4 lg:border-l lg:border-line lg:pl-8">
          <div>
            <h2 className={SECTION_LABEL}>{t.competencies}</h2>
            <div className="mt-3 space-y-3">
              {(skills || []).map((s, i) => (
                <div key={i}>
                  <div className="text-sm font-medium text-ink">{s.category}</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.description}</p>
                </div>
              ))}
            </div>
          </div>

          {education && (
            <div className="border-t border-line pt-5">
              <h2 className={SECTION_LABEL}>{t.education}</h2>
              <div className="mt-3 text-sm font-medium text-ink">{education.degree}</div>
              <div className="text-xs text-muted">
                {education.university} · {education.year}
              </div>
              <div className="mt-1 text-xs font-medium text-accent tabular-nums">GPA {education.gpa}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                {education.thesis_teknis || education.thesis}
              </p>
            </div>
          )}

          <div className="border-t border-line pt-5">
            <h2 className={SECTION_LABEL}>{t.certifications}</h2>
            <ul className="mt-3 space-y-2.5">
              {(trainings || []).map((tItem, i) => (
                <li key={i} className="flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="font-medium text-ink">{tItem.name}</div>
                    <div className="text-muted">{tItem.provider}</div>
                  </div>
                  <span className="shrink-0 text-muted tabular-nums">{tItem.year}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-line pt-5">
            <h2 className={SECTION_LABEL}>{t.languages}</h2>
            <dl className="mt-3 space-y-1.5 text-xs">
              {(languages || []).map((l, i) => (
                <div key={i} className="flex justify-between gap-3">
                  <dt className="font-medium text-ink">{l.name}</dt>
                  <dd className="text-muted">{l.level_short}</dd>
                </div>
              ))}
            </dl>
          </div>

          {references?.length > 0 && (
            <section className="border-t border-line pt-5" aria-labelledby="professional-references-title">
              <h2 id="professional-references-title" className={SECTION_LABEL}>{t.references}</h2>
              <ul className="mt-3 space-y-4">
                {references.map((reference, index) => (
                  <li key={`${reference.name}-${index}`}>
                    <h3 className="text-sm font-semibold leading-snug text-ink">{reference.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{reference.title}</p>
                    {reference.organization && (
                      <p className="text-xs leading-relaxed text-muted">{reference.organization}</p>
                    )}
                    {reference.relationship && (
                      <p className="mt-1 text-xs font-medium text-accent">{reference.relationship}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
