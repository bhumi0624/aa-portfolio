import { useMemo, useState } from 'react'
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Check, Copy, Github } from 'lucide-react'
import { GITHUB_REPO_URL, UI_TEXT } from '../i18n'

const CODE_SNIPPETS = {
  sql: {
    label: 'PostgreSQL QA/QC',
    code: `-- Exploration Drilling QA/QC Validation (Collar - Survey - Assay)
SELECT
    a.hole_id,
    a.sample_id,
    a.depth_from,
    a.depth_to,
    c.max_depth,
    CASE
        WHEN a.depth_from >= a.depth_to THEN 'INVALID_INTERVAL'
        WHEN a.depth_to > c.max_depth THEN 'EXCEEDS_COLLAR_DEPTH'
        WHEN a.ni_pct < 0 OR a.fe_pct < 0 THEN 'NEGATIVE_GRADE'
        ELSE 'OK'
    END AS qaqc_flag
FROM exploration.assay_lab a
JOIN exploration.collar c ON a.hole_id = c.hole_id
LEFT JOIN exploration.assay_lab b
  ON a.hole_id = b.hole_id
 AND a.sample_id <> b.sample_id
 AND a.depth_from < b.depth_to
 AND a.depth_to > b.depth_from
WHERE a.depth_from >= a.depth_to
   OR a.depth_to > c.max_depth
   OR b.sample_id IS NOT NULL;`,
  },
  dax: {
    label: 'Power BI / DAX (FIFO & Gap)',
    code: `// Reclamation Trend Gap & Remaining COGS Forecast (1,789.70 Ha)
Reclamation Trend Gap (Ha) =
VAR TargetCum = [Target Reclamation Cumulative Ha]
VAR ActualCum = [Actual Reclamation Cumulative Ha]
RETURN
    MAX(0, TargetCum - ActualCum)

Forecast Remaining COGS (IDR) =
VAR RemainingHa = [Total Jamrek Target Ha] - [Actual Reclamation Cumulative Ha]
VAR WeightedUnitCost =
    DIVIDE(
        SUMX(Fact_Seedling_FIFO, Fact_Seedling_FIFO[Remaining_Qty] * Fact_Seedling_FIFO[Unit_Cost]),
        SUM(Fact_Seedling_FIFO[Remaining_Qty])
    )
RETURN
    RemainingHa * WeightedUnitCost * (1 + [Inflation_Adjustment_Rate])`,
  },
  python: {
    label: 'Python (Pandas Audit)',
    code: `import pandas as pd

def validate_drilling_batch(collar_df: pd.DataFrame, assay_df: pd.DataFrame) -> pd.DataFrame:
    """Automated pre-modeling validation before Leapfrog Geo import."""
    merged = assay_df.merge(collar_df[['hole_id', 'max_depth']], on='hole_id', how='left')
    merged['flag'] = 'OK'
    merged.loc[merged['max_depth'].isna(), 'flag'] = 'ORPHAN_HOLE_ID'
    merged.loc[merged['depth_to'] > merged['max_depth'], 'flag'] = 'DEPTH_OVERFLOW'
    merged.loc[merged['recovery_pct'] < 90.0, 'flag'] = 'LOW_RECOVERY_REVIEW'
    return merged[merged['flag'] != 'OK']`,
  },
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const EYEBROW = 'text-[11px] font-medium uppercase tracking-[0.14em] text-clay'

export default function PortfolioProjects({ drilling, lang, theme }) {
  const [clientFilter, setClientFilter] = useState('ALL')
  const [monthlyCapacity, setMonthlyCapacity] = useState(56)
  const [activeCode, setActiveCode] = useState('sql')
  const [copiedCode, setCopiedCode] = useState(false)

  const t = (UI_TEXT[lang] || UI_TEXT.en).portfolio
  const months = t.months || MONTHS
  const isDark = theme === 'dark'

  const chartTheme = isDark
    ? {
        grid: '#2f3225',
        axis: '#ada994',
        tooltipBg: '#1a1c15',
        tooltipBorder: '#464a36',
        tooltipText: '#efede2',
        moss: '#a6c56e',
        clay: '#e4a56b',
      }
    : {
        grid: '#dcd6c5',
        axis: '#575242',
        tooltipBg: '#fffdf7',
        tooltipBorder: '#c2bba7',
        tooltipText: '#1c1b15',
        moss: '#3f6212',
        clay: '#b45309',
      }

  const tooltipStyle = {
    backgroundColor: chartTheme.tooltipBg,
    borderColor: chartTheme.tooltipBorder,
    color: chartTheme.tooltipText,
    borderRadius: '6px',
    fontSize: '12px',
  }
  const legendFormatter = (value) => <span style={{ color: chartTheme.axis }}>{value}</span>

  const filteredStats = useMemo(() => {
    if (!drilling?.rows) return { byYear: [], bySpacing: [], totals: { holes: 0, meters: 0, samples: 0, avgRec: 0 } }

    const rows =
      clientFilter === 'ALL'
        ? drilling.rows
        : drilling.rows.filter((r) => r.client === clientFilter)

    const yearMap = {}
    const spaceMap = {}
    let totalHoles = 0
    let totalSamples = 0
    let totalMeters = 0
    let weightedRec = 0

    rows.forEach((r) => {
      totalHoles += r.holes
      totalSamples += r.samples
      totalMeters += r.meters
      weightedRec += r.recovery * r.meters

      if (!yearMap[r.year]) {
        yearMap[r.year] = { year: String(r.year), holes: 0, samples: 0, meters: 0, weightedRec: 0 }
      }
      yearMap[r.year].holes += r.holes
      yearMap[r.year].samples += r.samples
      yearMap[r.year].meters = Math.round((yearMap[r.year].meters + r.meters) * 100) / 100
      yearMap[r.year].weightedRec += r.recovery * r.meters

      const sp = `${r.spacing}m`
      if (!spaceMap[sp]) {
        spaceMap[sp] = { spacing: sp, holes: 0, samples: 0, meters: 0 }
      }
      spaceMap[sp].holes += r.holes
      spaceMap[sp].samples += r.samples
      spaceMap[sp].meters = Math.round((spaceMap[sp].meters + r.meters) * 100) / 100
    })

    const byYear = Object.values(yearMap)
      .sort((a, b) => Number(a.year) - Number(b.year))
      .map((y) => ({
        year: y.year,
        holes: y.holes,
        samples: y.samples,
        meters: y.meters,
        recovery: y.meters ? Math.round((y.weightedRec / y.meters) * 100) / 100 : 0,
      }))

    const bySpacing = Object.values(spaceMap).sort(
      (a, b) => parseInt(a.spacing, 10) - parseInt(b.spacing, 10)
    )

    return {
      byYear,
      bySpacing,
      totals: {
        holes: totalHoles,
        samples: totalSamples,
        meters: Math.round(totalMeters * 100) / 100,
        avgRec: totalMeters ? Math.round((weightedRec / totalMeters) * 100) / 100 : 0,
      },
    }
  }, [drilling, clientFilter])

  // Simulated 2026 Reclamation Trajectory (Total area 1,789.70 Ha, target Jamrek 37.45% = 670.24 Ha)
  const reclamationSim = useMemo(() => {
    const targetEnd = 670.24
    const actualMidYear = [32, 74, 118, 165, 212, 260] // Jan-Jun baseline
    const series = months.map((m, idx) => {
      const target = Math.round(((idx + 1) / 12) * targetEnd * 10) / 10
      const projected =
        idx < 6
          ? actualMidYear[idx]
          : Math.round((actualMidYear[5] + (idx - 5) * monthlyCapacity) * 10) / 10
      return {
        month: m,
        target,
        projected,
        gap: Math.max(0, Math.round((target - projected) * 10) / 10),
      }
    })
    const finalProjected = series[11].projected
    const finalGap = Math.round((targetEnd - finalProjected) * 10) / 10
    return { targetEnd, finalProjected, finalGap, series }
  }, [monthlyCapacity, months])

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(CODE_SNIPPETS[activeCode].code)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 1800)
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="space-y-16">
      {/* Project 1: Drilling performance analytics */}
      <section>
        <div className="flex flex-col gap-5 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className={EYEBROW}>{t.liveBadge}</p>
            <h2 className="mt-2 font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl">
              {t.drillingTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t.drillingSub}</p>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.siteFilter}>
            {[
              { id: 'ALL', label: t.allSites },
              { id: 'Perusahaan A', label: 'Perusahaan A' },
              { id: 'Perusahaan B', label: 'Perusahaan B' },
            ].map((opt) => {
              const active = clientFilter === opt.id
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setClientFilter(opt.id)}
                  aria-pressed={active}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'border-brand bg-brand text-white'
                      : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Summary ledger */}
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8 border-b border-line py-7 md:grid-cols-4">
          <div className="border-l border-line pl-4">
            <dt className="text-xs text-muted">{t.drillHoles}</dt>
            <dd className="mt-1 font-display text-3xl leading-none tracking-tight text-ink tabular-nums">
              {filteredStats.totals.holes.toLocaleString()}
            </dd>
          </div>
          <div className="border-l border-line pl-4">
            <dt className="text-xs text-muted">{t.totalMeterage}</dt>
            <dd className="mt-1 font-display text-3xl leading-none tracking-tight text-ink tabular-nums">
              {filteredStats.totals.meters.toLocaleString()} m
            </dd>
          </div>
          <div className="border-l border-line pl-4">
            <dt className="text-xs text-muted">{t.assaySamples}</dt>
            <dd className="mt-1 font-display text-3xl leading-none tracking-tight text-ink tabular-nums">
              {filteredStats.totals.samples.toLocaleString()}
            </dd>
          </div>
          <div className="border-l border-line pl-4">
            <dt className="text-xs text-muted">{t.weightedRecovery}</dt>
            <dd className="mt-1 font-display text-3xl leading-none tracking-tight text-accent tabular-nums">
              {filteredStats.totals.avgRec}%
            </dd>
          </div>
        </dl>

        {/* Charts */}
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <h3 className="text-sm font-medium text-ink">{t.annualChart}</h3>
            <div className="mt-3 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={filteredStats.byYear}>
                  <CartesianGrid vertical={false} stroke={chartTheme.grid} />
                  <XAxis dataKey="year" stroke={chartTheme.axis} fontSize={12} tickLine={false} />
                  <YAxis
                    yAxisId="left"
                    stroke={chartTheme.axis}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[95, 101]}
                    stroke={chartTheme.axis}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: chartTheme.tooltipText }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} formatter={legendFormatter} />
                  <Bar
                    isAnimationActive={false}
                    yAxisId="left"
                    dataKey="meters"
                    name={t.chartMeters}
                    fill={chartTheme.moss}
                    radius={[2, 2, 0, 0]}
                  />
                  <Line
                    isAnimationActive={false}
                    yAxisId="right"
                    type="monotone"
                    dataKey="recovery"
                    name={t.chartRecovery}
                    stroke={chartTheme.clay}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p className="mt-2 max-w-prose text-xs leading-relaxed text-muted">{t.recoveryNote}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-ink">{t.spacingChart}</h3>
            <div className="mt-3 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredStats.bySpacing}>
                  <CartesianGrid vertical={false} stroke={chartTheme.grid} />
                  <XAxis dataKey="spacing" stroke={chartTheme.axis} fontSize={12} tickLine={false} />
                  <YAxis
                    stroke={chartTheme.axis}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: chartTheme.tooltipText }} />
                  <Bar
                    isAnimationActive={false}
                    dataKey="samples"
                    name={t.chartTotalSamples}
                    fill={chartTheme.clay}
                    radius={[2, 2, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Project 2: Reclamation simulator */}
      <section className="border-t border-line pt-12">
        <div className="max-w-2xl">
          <p className={EYEBROW}>{t.simBadge}</p>
          <h2 className="mt-2 font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl">
            {t.simTitle}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">{t.simSub}</p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-8">
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={reclamationSim.series}>
                  <CartesianGrid vertical={false} stroke={chartTheme.grid} />
                  <XAxis dataKey="month" stroke={chartTheme.axis} fontSize={12} tickLine={false} />
                  <YAxis stroke={chartTheme.axis} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: chartTheme.tooltipText }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} formatter={legendFormatter} />
                  <Area
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="projected"
                    name={t.chartProjected}
                    fill={chartTheme.moss}
                    fillOpacity={0.16}
                    stroke={chartTheme.moss}
                    strokeWidth={2}
                  />
                  <Line
                    isAnimationActive={false}
                    type="monotone"
                    dataKey="target"
                    name={t.chartTarget}
                    stroke={chartTheme.clay}
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-lg border border-line bg-surface p-5 lg:col-span-4">
            <label htmlFor="sim-capacity" className="block text-sm font-medium text-ink">
              {t.simCapacityLabel}
            </label>
            <output
              htmlFor="sim-capacity"
              className="mt-1 block font-display text-3xl leading-none tracking-tight text-accent tabular-nums"
            >
              {monthlyCapacity} {t.simUnit}
            </output>
            <input
              id="sim-capacity"
              type="range"
              min="30"
              max="95"
              step="2"
              value={monthlyCapacity}
              onChange={(e) => setMonthlyCapacity(Number(e.target.value))}
              className="mt-4 w-full accent-[#3f6212] dark:accent-[#a6c56e]"
            />

            <dl className="mt-5 space-y-3 border-t border-line pt-4 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">{t.simTargetLabel}</dt>
                <dd className="font-display text-lg text-ink tabular-nums">{reclamationSim.targetEnd} Ha</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">{t.simProjectedLabel}</dt>
                <dd className="font-display text-lg text-accent tabular-nums">
                  {reclamationSim.finalProjected} Ha
                </dd>
              </div>
              <div className="border-t border-line pt-3">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted">{t.simGapLabel}</dt>
                  <span
                    className={`rounded-sm border px-2 py-0.5 text-[11px] font-medium ${
                      reclamationSim.finalGap <= 0
                        ? 'border-accent-line bg-accent-soft text-accent'
                        : 'border-clay-line bg-clay-soft text-clay'
                    }`}
                  >
                    {reclamationSim.finalGap <= 0 ? t.simOnTrack : t.simDeficit}
                  </span>
                </div>
                <dd
                  className={`mt-1 font-display text-2xl tabular-nums ${
                    reclamationSim.finalGap <= 0 ? 'text-accent' : 'text-clay'
                  }`}
                >
                  {reclamationSim.finalGap > 0
                    ? `-${reclamationSim.finalGap} Ha`
                    : `+${Math.abs(reclamationSim.finalGap)} Ha`}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Project 3: Code & Database architecture */}
      <section className="border-t border-line pt-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className={EYEBROW}>{t.codeBadge}</p>
            <h3 className="mt-2 font-display text-2xl leading-tight tracking-tight text-ink">
              {t.codeTitle}
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{t.codeSub}</p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {Object.entries(CODE_SNIPPETS).map(([key, item]) => {
                const active = activeCode === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveCode(key)}
                    aria-pressed={active}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                      active
                        ? 'border-brand bg-brand text-white'
                        : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>

            <pre className="mt-4 overflow-x-auto rounded-lg border border-line bg-[#14160f] p-4 font-mono text-xs leading-relaxed text-[#e8e5d8]">
              <code>{CODE_SNIPPETS[activeCode].code}</code>
            </pre>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-panel"
              >
                {copiedCode ? (
                  <Check className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span aria-live="polite">{copiedCode ? t.copied : t.copyCode}</span>
              </button>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-brand-hover"
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                {t.viewGithub}
              </a>
            </div>
          </div>

          <aside className="rounded-lg border border-line bg-surface p-5 lg:col-span-5">
            <p className={EYEBROW}>{t.dbBadge}</p>
            <h3 className="mt-2 font-display text-2xl leading-tight tracking-tight text-ink">
              {t.dbTitle}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t.dbDesc}</p>

            <ol className="mt-5 space-y-4">
              <li className="border-t border-line pt-4">
                <span className="font-display text-lg text-clay">01</span>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  <strong className="font-medium text-ink">{t.dbStep1Title}</strong> {t.dbStep1Desc}
                </p>
              </li>
              <li className="border-t border-line pt-4">
                <span className="font-display text-lg text-clay">02</span>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  <strong className="font-medium text-ink">{t.dbStep2Title}</strong> {t.dbStep2Desc}
                </p>
              </li>
            </ol>
          </aside>
        </div>
      </section>
    </div>
  )
}
