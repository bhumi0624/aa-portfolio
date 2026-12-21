import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertCircle,
  Calendar,
  CheckCircle,
  Download,
  Edit3,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
import { UI_TEXT } from '../i18n'

const STATUS_META = {
  'siap-kirim': {
    badge: 'bg-clay-soft text-clay border-clay-line',
  },
  terjadwal: {
    badge: 'bg-panel text-ink border-line-strong',
  },
  terkirim: {
    badge: 'bg-accent-soft text-accent border-accent-line',
  },
  interview: {
    badge: 'bg-ink text-bg border-ink',
  },
  offer: {
    badge: 'bg-brand text-white border-brand',
  },
  arsip: {
    badge: 'bg-panel text-muted border-line',
  },
}

const ROLE_FAMILY_OPTIONS = ['Geology', 'Database/GIS', 'Data/Analytics', 'Exploration', 'Operations', 'Other']
const LEVEL_OPTIONS = ['Entry', 'Mid', 'Senior', 'Supervisor', 'Superintendent/Manager', 'Head', 'Unknown']

const EMPTY_FORM = {
  company: '',
  role: '',
  role_family: 'Other',
  level: 'Unknown',
  location: '',
  channel: 'Jobstreet',
  status: 'siap-kirim',
  applied_date: '',
  target_date: '',
  followup_date: '',
  job_url: '',
  notes: '',
}

const FIELD_CLASS =
  'w-full rounded-md border border-line-strong bg-bg px-3 py-2 text-sm text-ink placeholder:text-muted/70 focus-visible:border-accent disabled:opacity-60'
const LABEL_CLASS = 'mb-1 block text-xs font-medium text-ink'
const SECONDARY_BTN =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-panel'

function getFollowUpBadge(dateStr, status, t) {
  if (!dateStr || status === 'arsip') return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(target.getTime())) return null
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24))
  if (diffDays < 0) {
    return {
      text: `${t.overdue} ${Math.abs(diffDays)}${t.overdueDayUnit}`,
      cls: 'border-danger-line bg-danger-soft text-danger',
    }
  }
  if (diffDays === 0) {
    return { text: t.dueToday, cls: 'border-clay-line bg-clay-soft text-clay' }
  }
  if (diffDays <= 5) {
    return { text: `H-${diffDays}`, cls: 'border-accent-line bg-accent-soft text-accent' }
  }
  return null
}

export default function JobTracker({ trackerData, onTrackerUpdated, bridgeAvailable, lang, theme }) {
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [roleFamilyFilter, setRoleFamilyFilter] = useState('ALL')
  const [levelFilter, setLevelFilter] = useState('ALL')
  const [bucketFilter, setBucketFilter] = useState('active')
  const [search, setSearch] = useState('')
  const [modalMode, setModalMode] = useState(null) // 'add' | 'edit' | null
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const dialogRef = useRef(null)

  const t = (UI_TEXT[lang] || UI_TEXT.en).tracker
  const statusText = (key) => t.statuses[key] || key
  const roleFamilyText = (key) => t.roleFamilyLabels[key] || key
  const levelText = (key) => t.levelLabels[key] || key
  const classificationText = (app) => `${roleFamilyText(app.role_family || 'Other')} — ${levelText(app.level || 'Unknown')}`
  const channelText = (key) =>
    ({
      Jobstreet: t.channelLabels.jobstreet,
      'Direct Email': t.channelLabels.directEmail,
      'Career Portal': t.channelLabels.careerPortal,
      Other: t.channelLabels.other,
    })[key] || key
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

  const apps = trackerData?.applications || []
  const isPrivate = trackerData?.mode === 'private'
  const canEditVault = isPrivate && bridgeAvailable

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (modalMode) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [modalMode])

  useEffect(() => {
    if (modalMode === 'add') setForm(EMPTY_FORM)
  }, [modalMode])

  const stats = useMemo(() => {
    const active = apps.filter((a) => a.bucket === 'active')
    const sent = apps.filter((a) => a.status === 'terkirim')
    const scheduled = apps.filter((a) => a.status === 'terjadwal')
    const archived = apps.filter((a) => a.bucket === 'archived')
    const followUps = active.filter((a) => a.followup_date)

    const catMap = {}
    const chanMap = {}
    apps.forEach((a) => {
      const family = a.role_family || 'Other'
      catMap[family] = (catMap[family] || 0) + 1

      const rawChan = (a.channel || '__other__').split('(')[0].trim()
      const chanNorm =
        rawChan === '__other__'
          ? 'Other'
          : /jobstreet/i.test(rawChan)
            ? 'Jobstreet'
            : /email/i.test(rawChan)
              ? 'Direct Email'
              : /qr|portal|karir|bit\.ly/i.test(rawChan)
                ? 'Career Portal'
                : rawChan
      chanMap[chanNorm] = (chanMap[chanNorm] || 0) + 1
    })

    return {
      total: apps.length,
      active: active.length,
      sent: sent.length,
      scheduled: scheduled.length,
      archived: archived.length,
      followUps: followUps.length,
      byCategory: Object.entries(catMap).map(([role_family, count]) => ({ role_family, count })),
      byLevel: Object.entries(apps.reduce((acc, a) => {
        const level = a.level || 'Unknown'
        acc[level] = (acc[level] || 0) + 1
        return acc
      }, {})).map(([level, count]) => ({ level, count })),

      byChannel: Object.entries(chanMap).map(([channel, count]) => ({ channel, count })),
    }
  }, [apps])

  const categoryChartData = useMemo(
    () => stats.byCategory.map((row) => ({ ...row, role_family: roleFamilyText(row.role_family) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stats.byCategory, lang]
  )
  const channelChartData = stats.byChannel.map((row) => ({ ...row, channel: channelText(row.channel) }))

  const filteredApps = useMemo(() => {
    return apps.filter((a) => {
      if (bucketFilter !== 'ALL' && a.bucket !== bucketFilter) return false
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false
      if (roleFamilyFilter !== 'ALL' && (a.role_family || 'Other') !== roleFamilyFilter) return false
      if (levelFilter !== 'ALL' && (a.level || 'Unknown') !== levelFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const hay = `${a.company} ${a.role} ${a.role_family} ${a.level} ${a.location} ${a.channel}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [apps, bucketFilter, statusFilter, roleFamilyFilter, levelFilter, search])

  const upcomingActions = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

    return apps
      .filter((app) => app.bucket === 'active' && (app.target_date || app.followup_date))
      .map((app) => {
        const dates = [app.target_date, app.followup_date].filter(Boolean).sort()
        return { ...app, nextActionDate: dates.find((date) => date >= todayKey) || dates[0] }
      })
      .sort((a, b) => a.nextActionDate.localeCompare(b.nextActionDate))
      .slice(0, 5)
  }, [apps])

  const openAddModal = () => {
    setForm(EMPTY_FORM)
    setErrors({})
    setFeedback(null)
    setModalMode('add')
  }

  const openEditModal = (app) => {
    setForm({
      id: app.id,
      company: app.company || '',
      role: app.role || '',
      role_family: app.role_family || 'Other',
      level: app.level || 'Unknown',
      location: app.location || '',
      channel: app.channel || '',
      status: app.status || 'siap-kirim',
      applied_date: app.applied_date || '',
      target_date: app.target_date || '',
      followup_date: app.followup_date || '',
      job_url: '',
      notes: '',
    })
    setErrors({})
    setFeedback(null)
    setModalMode('edit')
  }

  const closeModal = () => {
    setModalMode(null)
  }

  const callBridge = async (endpoint, payload, successMsg) => {
    setSaving(true)
    setFeedback(null)
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok || !json.ok) {
        throw new Error(json.error || t.errors.bridgeFailed)
      }
      if (json.tracker && onTrackerUpdated) {
        onTrackerUpdated(json.tracker)
      }
      setFeedback({ type: 'ok', text: successMsg })
      setModalMode(null)
    } catch (err) {
      setFeedback({ type: 'err', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  const handleSubmitModal = async (e) => {
    e.preventDefault()
    const nextErrors = {}
    if (!form.company.trim()) nextErrors.company = true
    if (!form.role.trim()) nextErrors.role = true
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = nextErrors.company ? 'tracker-company' : 'tracker-role'
      document.getElementById(firstInvalid)?.focus()
      return
    }

    if (modalMode === 'add') {
      await callBridge('/api/tracker/add', form, t.messages.added(form.company, form.role))
    } else if (modalMode === 'edit') {
      await callBridge('/api/tracker/update', form, t.messages.updated(form.company))
    }
  }

  const handleQuickStatusChange = async (app, newStatus) => {
    await callBridge(
      '/api/tracker/update',
      { id: app.id, status: newStatus },
      t.messages.statusUpdated(app.company, statusText(newStatus))
    )
  }

  const handleExportCsv = () => {
    const lines = [t.csvHeaders.join(',')]
    filteredApps.forEach((a) => {
      const row = [
        a.company,
        a.role,
        roleFamilyText(a.role_family),
        levelText(a.level),
        a.location,
        a.channel,
        statusText(a.status),
        a.applied_date,
        a.followup_date,
      ].map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
      lines.push(row.join(','))
    })
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `job-tracker-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-10" data-sample={!isPrivate ? 'true' : undefined}>
      {/* Mode banner */}
      <section
        className={`flex flex-col justify-between gap-3 rounded-lg border px-4 py-3 sm:flex-row sm:items-center ${
          isPrivate
            ? 'border-accent-line bg-accent-soft'
            : 'border-clay-line bg-clay-soft'
        }`}
      >
        <div className="flex items-start gap-3">
          {isPrivate ? (
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
          ) : (
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-clay" aria-hidden="true" />
          )}
          <div>
            <div className="text-sm font-medium text-ink">{isPrivate ? t.privateTitle : t.demoTitle}</div>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              {isPrivate ? t.privateDesc : t.demoDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted tabular-nums">
            {t.synced}: {trackerData?.synced_at || '-'}
          </span>
          {canEditVault && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3 py-1.5 text-xs font-medium text-white transition-colors duration-150 hover:bg-brand-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {t.addBtn.replace(/^\+\s*/, '')}
            </button>
          )}
        </div>
      </section>

      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'border-accent-line bg-accent-soft text-ink'
              : 'border-danger-line bg-danger-soft text-danger'
          }`}
        >
          <span className="inline-flex items-start gap-2">
            {feedback.type === 'ok' ? (
              <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label={(UI_TEXT[lang] || UI_TEXT.en).dismissMessage}
            className="rounded-md p-1 text-muted transition-colors duration-150 hover:bg-surface hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* KPI ledger */}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 border-b border-line pb-7 sm:grid-cols-5">
        <div className="border-l border-line pl-4">
          <dt className="text-xs text-muted">{t.totalTracked}</dt>
          <dd className="mt-1 font-display text-3xl leading-none tracking-tight text-ink tabular-nums">
            {stats.total}
          </dd>
        </div>
        <div className="border-l border-line pl-4">
          <dt className="text-xs text-muted">{t.activePipeline}</dt>
          <dd className="mt-1 font-display text-3xl leading-none tracking-tight text-ink tabular-nums">
            {stats.active}
          </dd>
        </div>
        <div className="border-l border-line pl-4">
          <dt className="text-xs text-muted">{t.sentCount}</dt>
          <dd className="mt-1 font-display text-3xl leading-none tracking-tight text-accent tabular-nums">
            {stats.sent}
          </dd>
        </div>
        <div className="border-l border-line pl-4">
          <dt className="text-xs text-muted">{t.scheduledCount}</dt>
          <dd className="mt-1 font-display text-3xl leading-none tracking-tight text-ink tabular-nums">
            {stats.scheduled}
          </dd>
        </div>
        <div className="border-l border-line pl-4">
          <dt className="text-xs text-muted">{t.followUpQueue}</dt>
          <dd className="mt-1 font-display text-3xl leading-none tracking-tight text-clay tabular-nums">
            {stats.followUps}
          </dd>
        </div>
      </dl>

      {/* Upcoming actions + category/channel charts */}
      <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-line bg-surface lg:grid-cols-12">
        <div className="border-b border-line p-5 lg:col-span-4 lg:border-b-0 lg:border-r">
          <h3 className="flex items-center gap-2 text-sm font-medium text-ink">
            <Calendar className="h-4 w-4 text-accent" aria-hidden="true" />
            {t.upcomingTitle}
          </h3>
          <ul className="mt-4 divide-y divide-line">
            {upcomingActions.map((a) => {
              const dueBadge = getFollowUpBadge(a.followup_date, a.status, t)
              return (
                <li key={a.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-medium text-ink">{a.company}</div>
                    {dueBadge && (
                      <span
                        className={`shrink-0 rounded-sm border px-1.5 py-0.5 text-[10px] font-medium ${dueBadge.cls}`}
                      >
                        {dueBadge.text}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted">{a.role}</div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted tabular-nums">
                    {a.target_date && (
                      <span>
                        {t.targetPrefix}: {a.target_date}
                      </span>
                    )}
                    {a.followup_date && (
                      <span>
                        {t.followUpPrefix}: {a.followup_date}
                      </span>
                    )}
                  </div>
                </li>
              )
            })}
            {upcomingActions.length === 0 && <li className="py-2 text-xs text-muted">—</li>}
          </ul>
        </div>

        <div className="border-b border-line p-5 lg:col-span-4 lg:border-b-0 lg:border-r">
          <h3 className="text-sm font-medium text-ink">{t.roleFamilyChart}</h3>
          <div className="mt-3 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid horizontal={false} stroke={chartTheme.grid} />
                <XAxis
                  type="number"
                  stroke={chartTheme.axis}
                  fontSize={11}
                  allowDecimals={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="role_family"
                  stroke={chartTheme.axis}
                  fontSize={11}
                  width={110}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: chartTheme.tooltipText }} />
                <Bar
                  dataKey="count"
                  name={t.chartApplications}
                  fill={chartTheme.moss}
                  radius={[0, 2, 2, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 lg:col-span-4">
          <h3 className="text-sm font-medium text-ink">{t.channelChart}</h3>
          <div className="mt-3 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={channelChartData}>
                <CartesianGrid vertical={false} stroke={chartTheme.grid} />
                <XAxis dataKey="channel" stroke={chartTheme.axis} fontSize={11} tickLine={false} />
                <YAxis
                  stroke={chartTheme.axis}
                  fontSize={11}
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: chartTheme.tooltipText }} />
                <Bar
                  dataKey="count"
                  name={t.chartApplications}
                  fill={chartTheme.clay}
                  radius={[2, 2, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filters & table */}
      <section className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'active', label: `${t.buckets.active} (${stats.active})` },
              { id: 'archived', label: `${t.buckets.archived} (${stats.archived})` },
              { id: 'ALL', label: `${t.buckets.all} (${stats.total})` },
            ].map((b) => {
              const active = bucketFilter === b.id
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBucketFilter(b.id)}
                  aria-pressed={active}
                  className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'border-brand bg-brand text-white'
                      : 'border-line bg-surface text-muted hover:border-line-strong hover:text-ink'
                  }`}
                >
                  {b.label}
                </button>
              )
            })}

            <label htmlFor="tracker-status-filter" className="sr-only">
              {t.allStatuses}
            </label>
            <select
              id="tracker-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-md border border-line-strong bg-bg px-2.5 py-1.5 text-xs text-ink"
            >
              <option value="ALL">{t.allStatuses}</option>
              {Object.entries(STATUS_META).map(([val]) => (
                <option key={val} value={val}>
                  {statusText(val)}
                </option>
              ))}
            </select>

            <button type="button" onClick={handleExportCsv} className={SECONDARY_BTN}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              {t.exportCsv}
            </button>
          </div>

          <label htmlFor="tracker-role-family-filter" className="sr-only">{t.fields.roleFamily}</label>
          <select id="tracker-role-family-filter" value={roleFamilyFilter} onChange={(e) => setRoleFamilyFilter(e.target.value)} className="rounded-md border border-line-strong bg-bg px-2.5 py-1.5 text-xs text-ink">
            <option value="ALL">{t.allRoleFamilies}</option>
            {ROLE_FAMILY_OPTIONS.map((val) => <option key={val} value={val}>{roleFamilyText(val)}</option>)}
          </select>
          <label htmlFor="tracker-level-filter" className="sr-only">{t.fields.level}</label>
          <select id="tracker-level-filter" value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} className="rounded-md border border-line-strong bg-bg px-2.5 py-1.5 text-xs text-ink">
            <option value="ALL">{t.allLevels}</option>
            {LEVEL_OPTIONS.map((val) => <option key={val} value={val}>{levelText(val)}</option>)}
          </select>
          <div className="relative">
            <label htmlFor="tracker-search" className="sr-only">
              {t.searchPlaceholder}
            </label>
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="tracker-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-md border border-line-strong bg-bg py-1.5 pl-8 pr-3 text-xs text-ink placeholder:text-muted/70 focus-visible:border-accent sm:w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead className="border-b border-line bg-panel">
              <tr className="text-[11px] uppercase tracking-wide text-muted">
                <th scope="col" className="px-4 py-2.5 font-medium">
                  {t.columns.company}
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  {t.columns.role}
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">{t.columns.roleFamily}</th>
                <th scope="col" className="px-4 py-2.5 font-medium">{t.columns.level}</th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  {t.columns.location}
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  {t.columns.channel}
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  {t.columns.status}
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  {t.columns.applied}
                </th>
                <th scope="col" className="px-4 py-2.5 font-medium">
                  {t.columns.followUp}
                </th>
                {canEditVault && (
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">
                    {t.columns.actions}
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filteredApps.map((app) => {
                const meta = STATUS_META[app.status] || {
                  badge: 'bg-panel text-muted border-line',
                }
                const dueBadge = getFollowUpBadge(app.followup_date, app.status, t)
                return (
                  <tr key={app.id} className="transition-colors duration-150 hover:bg-panel/60">
                    <td className="px-4 py-3 font-medium text-ink">{app.company}</td>
                    <td className="px-4 py-3 text-ink">{app.role}</td>
                    <td className="px-4 py-3 text-muted">{roleFamilyText(app.role_family || 'Other')}</td>
                    <td className="px-4 py-3 text-muted">{levelText(app.level || 'Unknown')}</td>
                    <td className="px-4 py-3 text-muted">{app.location}</td>
                    <td className="px-4 py-3 text-muted">{app.channel}</td>
                    <td className="px-4 py-3">
                      {canEditVault ? (
                        <select
                          value={app.status}
                          disabled={saving}
                          aria-label={`${t.columns.status} — ${app.company}`}
                          onChange={(e) => handleQuickStatusChange(app, e.target.value)}
                          className={`rounded-sm border px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}
                        >
                          {Object.entries(STATUS_META).map(([val]) => (
                            <option key={val} value={val} className="bg-surface text-ink">
                              {statusText(val)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={`inline-block rounded-sm border px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}
                        >
                          {statusText(app.status)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted tabular-nums">
                      {app.applied_date || '-'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className="text-muted tabular-nums">{app.followup_date || '-'}</span>
                        {dueBadge && (
                          <span
                            className={`rounded-sm border px-1.5 py-0.5 text-[10px] font-medium ${dueBadge.cls}`}
                          >
                            {dueBadge.text}
                          </span>
                        )}
                      </div>
                    </td>
                    {canEditVault && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditModal(app)}
                          className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-panel"
                        >
                          <Edit3 className="h-3 w-3" aria-hidden="true" />
                          {t.edit}
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
              {filteredApps.length === 0 && (
                <tr>
                  <td colSpan={canEditVault ? 9 : 8} className="px-4 py-10 text-center text-muted">
                    {t.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit dialog (native <dialog>, Escape closes) */}
      <dialog
        ref={dialogRef}
        aria-labelledby="tracker-dialog-title"
        onClose={closeModal}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeModal()
        }}
        className="m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-black/60"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 id="tracker-dialog-title" className="font-display text-xl leading-tight text-ink">
            {modalMode === 'add' ? t.addTitle : `${t.editTitlePrefix} ${form.company}`}
          </h2>
          <button
            type="button"
            onClick={closeModal}
            aria-label={t.close}
            className="rounded-md p-1.5 text-muted transition-colors duration-150 hover:bg-panel hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmitModal} noValidate className="space-y-4 px-5 py-4 text-xs">
          {feedback?.type === 'err' && (
            <p
              role="alert"
              className="rounded-md border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger"
            >
              {feedback.text}
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tracker-company" className={LABEL_CLASS}>
                {t.fields.company} <span aria-hidden="true">*</span>
              </label>
              <input
                id="tracker-company"
                required
                disabled={modalMode === 'edit'}
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                aria-invalid={errors.company ? 'true' : undefined}
                aria-describedby={errors.company ? 'tracker-company-error' : undefined}
                placeholder={t.placeholders.company}
                className={FIELD_CLASS}
              />
              {errors.company && (
                <p id="tracker-company-error" role="alert" className="mt-1 text-xs text-danger">
                  {t.errors.companyRequired}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="tracker-role" className={LABEL_CLASS}>
                {t.fields.role} <span aria-hidden="true">*</span>
              </label>
              <input
                id="tracker-role"
                required
                disabled={modalMode === 'edit'}
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                aria-invalid={errors.role ? 'true' : undefined}
                aria-describedby={errors.role ? 'tracker-role-error' : undefined}
                placeholder={t.placeholders.role}
                className={FIELD_CLASS}
              />
              {errors.role && (
                <p id="tracker-role-error" role="alert" className="mt-1 text-xs text-danger">
                  {t.errors.roleRequired}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tracker-role-family" className={LABEL_CLASS}>{t.fields.roleFamily}</label>
              <select id="tracker-role-family" value={form.role_family} onChange={(e) => setForm({ ...form, role_family: e.target.value })} className={FIELD_CLASS}>
                {ROLE_FAMILY_OPTIONS.map((val) => <option key={val} value={val}>{roleFamilyText(val)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="tracker-level" className={LABEL_CLASS}>{t.fields.level}</label>
              <select id="tracker-level" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className={FIELD_CLASS}>
                {LEVEL_OPTIONS.map((val) => <option key={val} value={val}>{levelText(val)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="tracker-form-status" className={LABEL_CLASS}>
                {t.fields.status}
              </label>
              <select
                id="tracker-form-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={FIELD_CLASS}
              >
                {Object.entries(STATUS_META).map(([val]) => (
                  <option key={val} value={val}>
                    {statusText(val)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="tracker-location" className={LABEL_CLASS}>
                {t.fields.location}
              </label>
              <input
                id="tracker-location"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder={t.placeholders.location}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label htmlFor="tracker-channel" className={LABEL_CLASS}>
                {t.fields.channel}
              </label>
              <input
                id="tracker-channel"
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value })}
                placeholder={t.placeholders.channel}
                className={FIELD_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="tracker-applied" className={LABEL_CLASS}>
                {t.fields.appliedDate}
              </label>
              <input
                id="tracker-applied"
                type="date"
                value={form.applied_date}
                onChange={(e) => setForm({ ...form, applied_date: e.target.value })}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label htmlFor="tracker-target" className={LABEL_CLASS}>
                {t.fields.targetDate}
              </label>
              <input
                id="tracker-target"
                type="date"
                value={form.target_date}
                onChange={(e) => setForm({ ...form, target_date: e.target.value })}
                className={FIELD_CLASS}
              />
            </div>
            <div>
              <label htmlFor="tracker-followup" className={LABEL_CLASS}>
                {t.fields.followUpDate}
              </label>
              <input
                id="tracker-followup"
                type="date"
                value={form.followup_date}
                onChange={(e) => setForm({ ...form, followup_date: e.target.value })}
                className={FIELD_CLASS}
              />
            </div>
          </div>

          {modalMode === 'add' && (
            <>
              <div>
                <label htmlFor="tracker-job-url" className={LABEL_CLASS}>
                  {t.fields.jobUrl}
                </label>
                <input
                  id="tracker-job-url"
                  value={form.job_url}
                  onChange={(e) => setForm({ ...form, job_url: e.target.value })}
                  placeholder={t.placeholders.jobUrl}
                  className={FIELD_CLASS}
                />
              </div>
              <div>
                <label htmlFor="tracker-notes" className={LABEL_CLASS}>
                  {t.fields.notes}
                </label>
                <textarea
                  id="tracker-notes"
                  rows="2"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder={t.placeholders.notes}
                  className={FIELD_CLASS}
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <button type="button" onClick={closeModal} className={SECONDARY_BTN}>
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-brand-hover disabled:opacity-60"
            >
              {saving ? t.saving : t.save}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  )
}
