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
import {
  BarChart3,
  Check,
  Code2,
  Copy,
  Database,
  FileSpreadsheet,
  GitBranch,
  Github,
  Layers,
  Sliders,
} from 'lucide-react'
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

export default function PortfolioProjects({ drilling, lang, theme }) {
  const [clientFilter, setClientFilter] = useState('ALL')
  const [monthlyCapacity, setMonthlyCapacity] = useState(56)
  const [activeCode, setActiveCode] = useState('sql')
  const [copiedCode, setCopiedCode] = useState(false)

  const t = (UI_TEXT[lang] || UI_TEXT.en).portfolio
  const isDark = theme === 'dark'

  const chartTheme = {
    grid: isDark ? '#1e293b' : '#e2e8f0',
    axis: isDark ? '#94a3b8' : '#64748b',
    tooltipBg: isDark ? '#0f172a' : '#ffffff',
    tooltipBorder: isDark ? '#334155' : '#cbd5e1',
    tooltipText: isDark ? '#f1f5f9' : '#0f172a',
  }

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
    const series = MONTHS.map((m, idx) => {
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
  }, [monthlyCapacity])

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
    <div className="space-y-6">
      {/* Project 1: Interactive Drilling Performance Analytics */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-xl">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <BarChart3 className="h-4 w-4" />
              {t.liveBadge}
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {t.drillingTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t.drillingSub}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'ALL', label: 'All Sites' },
              { id: 'PT. Perusahaan A', label: 'PT. Perusahaan A' },
              { id: 'PT. Perusahaan B', label: 'PT. Perusahaan B' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setClientFilter(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  clientFilter === opt.id
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.drillHoles}</div>
            <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {filteredStats.totals.holes.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.totalMeterage}</div>
            <div className="mt-1 text-xl font-bold text-blue-600 dark:text-blue-400">
              {filteredStats.totals.meters.toLocaleString()} m
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.assaySamples}</div>
            <div className="mt-1 text-xl font-bold text-cyan-600 dark:text-cyan-400">
              {filteredStats.totals.samples.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.weightedRecovery}</div>
            <div className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
              {filteredStats.totals.avgRec}%
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50 lg:col-span-2">
            <h3 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t.annualChart}
            </h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={filteredStats.byYear}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                  <XAxis dataKey="year" stroke={chartTheme.axis} fontSize={12} />
                  <YAxis yAxisId="left" stroke="#3b82f6" fontSize={12} />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[95, 101]}
                    stroke="#10b981"
                    fontSize={12}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartTheme.tooltipBg,
                      borderColor: chartTheme.tooltipBorder,
                      color: chartTheme.tooltipText,
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar yAxisId="left" dataKey="meters" name="Meters Drilled" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="recovery"
                    name="Recovery (%)"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
            <h3 className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t.spacingChart}
            </h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredStats.bySpacing}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                  <XAxis dataKey="spacing" stroke={chartTheme.axis} fontSize={12} />
                  <YAxis stroke={chartTheme.axis} fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: chartTheme.tooltipBg,
                      borderColor: chartTheme.tooltipBorder,
                      color: chartTheme.tooltipText,
                      borderRadius: '0.5rem',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="samples" name="Total Samples" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Project 2: Interactive Reclamation Strategic Simulator */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-xl">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800 md:flex-row md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <FileSpreadsheet className="h-4 w-4" />
              {t.simBadge}
            </div>
            <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {t.simTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t.simSub}
            </p>
          </div>

          <div className="flex flex-col gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/70 sm:min-w-72">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <Sliders className="h-3.5 w-3.5 text-emerald-500" />
                {t.simCapacityLabel}
              </span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {monthlyCapacity} Ha / mo
              </span>
            </div>
            <input
              type="range"
              min="30"
              max="95"
              step="2"
              value={monthlyCapacity}
              onChange={(e) => setMonthlyCapacity(Number(e.target.value))}
              className="accent-emerald-500"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.simTargetLabel}</div>
            <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              {reclamationSim.targetEnd} Ha
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-xs text-slate-500 dark:text-slate-400">{t.simProjectedLabel}</div>
            <div className="mt-1 text-xl font-bold text-blue-600 dark:text-blue-400">
              {reclamationSim.finalProjected} Ha
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>{t.simGapLabel}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  reclamationSim.finalGap <= 0
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                }`}
              >
                {reclamationSim.finalGap <= 0 ? t.simOnTrack : t.simDeficit}
              </span>
            </div>
            <div
              className={`mt-1 text-xl font-bold ${
                reclamationSim.finalGap <= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {reclamationSim.finalGap > 0 ? `-${reclamationSim.finalGap} Ha` : `+${Math.abs(reclamationSim.finalGap)} Ha`}
            </div>
          </div>
        </div>

        <div className="mt-5 h-64 w-full rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={reclamationSim.series}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
              <XAxis dataKey="month" stroke={chartTheme.axis} fontSize={12} />
              <YAxis stroke={chartTheme.axis} fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: chartTheme.tooltipBg,
                  borderColor: chartTheme.tooltipBorder,
                  color: chartTheme.tooltipText,
                  borderRadius: '0.5rem',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Area
                type="monotone"
                dataKey="projected"
                name="Projected Cumulative (Ha)"
                fill="#10b981"
                fillOpacity={0.18}
                stroke="#10b981"
                strokeWidth={2.5}
              />
              <Line
                type="monotone"
                dataKey="target"
                name="Jamrek Target Trajectory (Ha)"
                stroke="#3b82f6"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Project 3: Code & Validation Queries + DB Architecture */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                <Code2 className="h-4 w-4" />
                {t.codeBadge}
              </div>
              <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                {t.codeTitle}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.codeSub}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedCode ? 'Copied' : t.copyCode}
              </button>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <Github className="h-3.5 w-3.5" />
                {t.viewGithub}
              </a>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {Object.entries(CODE_SNIPPETS).map(([key, item]) => (
              <button
                key={key}
                onClick={() => setActiveCode(key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  activeCode === key
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <pre className="mt-3 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs leading-relaxed text-slate-200">
            <code>{CODE_SNIPPETS[activeCode].code}</code>
          </pre>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
            <Database className="h-4 w-4" />
            Database &amp; QA/QC Architecture
          </div>
          <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
            Centralized Exploration RDBMS
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Relational schema design enforcing 100% referential integrity across multi-site nickel laterite drilling before 3D implicit modeling in Leapfrog Geo.
          </p>
          <div className="mt-4 space-y-2.5 text-xs">
            <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
              <GitBranch className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
              <span>
                <strong className="text-slate-900 dark:text-white">Schema Hierarchy:</strong> Collar (PK: hole_id) → Survey → Lithology (Limonite/Saprolite/Bedrock) → Lab Assay → QA/QC (Standards, Blanks, Duplicates)
              </span>
            </div>
            <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
              <Layers className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
              <span>
                <strong className="text-slate-900 dark:text-white">Automated Checks:</strong> Interval overlap detection, total depth mismatch validation, negative grade flags, and RKAB export automation.
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
