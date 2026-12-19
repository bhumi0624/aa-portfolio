import { useMemo, useState } from 'react'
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
  Clock,
  Download,
  Edit3,
  Lock,
  Plus,
  Search,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react'
import { UI_TEXT } from '../i18n'

const STATUS_META = {
  'siap-kirim': {
    label: 'Siap Kirim',
    badge: 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  },
  terjadwal: {
    label: 'Terjadwal',
    badge: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
  },
  terkirim: {
    label: 'Terkirim',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  },
  interview: {
    label: 'Interview',
    badge: 'bg-purple-100 text-purple-800 border-purple-300 dark:bg-purple-500/15 dark:text-purple-300 dark:border-purple-500/30',
  },
  offer: {
    label: 'Offer',
    badge: 'bg-teal-100 text-teal-800 border-teal-300 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
  },
  arsip: {
    label: 'Arsip',
    badge: 'bg-slate-200 text-slate-600 border-slate-300 dark:bg-slate-700/40 dark:text-slate-400 dark:border-slate-700',
  },
}

const EMPTY_FORM = {
  company: '',
  role: '',
  category: 'Database & Resource',
  location: '',
  channel: 'Jobstreet',
  status: 'siap-kirim',
  applied_date: '',
  target_date: '',
  followup_date: '',
  job_url: '',
  notes: '',
}

function getFollowUpBadge(dateStr, status) {
  if (!dateStr || status === 'arsip') return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(target.getTime())) return null
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24))
  if (diffDays < 0) return { text: `Overdue ${Math.abs(diffDays)}d`, cls: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300' }
  if (diffDays === 0) return { text: 'Due Today', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300' }
  if (diffDays <= 5) return { text: `H-${diffDays}`, cls: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300' }
  return null
}

export default function JobTracker({ trackerData, onTrackerUpdated, bridgeAvailable, lang, theme }) {
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [bucketFilter, setBucketFilter] = useState('active')
  const [search, setSearch] = useState('')
  const [modalMode, setModalMode] = useState(null) // 'add' | 'edit' | null
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState(null)

  const t = (UI_TEXT[lang] || UI_TEXT.en).tracker
  const isDark = theme === 'dark'
  const chartTheme = {
    grid: isDark ? '#1e293b' : '#e2e8f0',
    axis: isDark ? '#94a3b8' : '#64748b',
    label: isDark ? '#cbd5e1' : '#334155',
    tooltipBg: isDark ? '#0f172a' : '#ffffff',
    tooltipBorder: isDark ? '#334155' : '#cbd5e1',
    tooltipText: isDark ? '#f1f5f9' : '#0f172a',
  }

  const apps = trackerData?.applications || []
  const isPrivate = trackerData?.mode === 'private'
  const canEditVault = isPrivate && bridgeAvailable

  const stats = useMemo(() => {
    const active = apps.filter((a) => a.bucket === 'active')
    const sent = apps.filter((a) => a.status === 'terkirim')
    const scheduled = apps.filter((a) => a.status === 'terjadwal')
    const archived = apps.filter((a) => a.bucket === 'archived')
    const followUps = active.filter((a) => a.followup_date)

    const catMap = {}
    const chanMap = {}
    apps.forEach((a) => {
      const cat = a.category || 'Lainnya'
      catMap[cat] = (catMap[cat] || 0) + 1

      const rawChan = (a.channel || 'Other').split('(')[0].trim()
      const chanNorm = /jobstreet/i.test(rawChan)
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
      byCategory: Object.entries(catMap).map(([category, count]) => ({ category, count })),
      byChannel: Object.entries(chanMap).map(([channel, count]) => ({ channel, count })),
    }
  }, [apps])

  const filteredApps = useMemo(() => {
    return apps.filter((a) => {
      if (bucketFilter !== 'ALL' && a.bucket !== bucketFilter) return false
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const hay = `${a.company} ${a.role} ${a.location} ${a.category} ${a.channel}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [apps, bucketFilter, statusFilter, search])

  const upcomingActions = useMemo(() => {
    return apps
      .filter((a) => a.bucket === 'active' && (a.target_date || a.followup_date))
      .slice(0, 5)
  }, [apps])

  const openAddModal = () => {
    setForm(EMPTY_FORM)
    setModalMode('add')
  }

  const openEditModal = (app) => {
    setForm({
      id: app.id,
      company: app.company || '',
      role: app.role || '',
      category: app.category || 'Database & Resource',
      location: app.location || '',
      channel: app.channel || '',
      status: app.status || 'siap-kirim',
      applied_date: app.applied_date || '',
      target_date: app.target_date || '',
      followup_date: app.followup_date || '',
      job_url: '',
      notes: '',
    })
    setModalMode('edit')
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
        throw new Error(json.error || 'Failed to sync with Obsidian vault')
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
    if (modalMode === 'add') {
      await callBridge('/api/tracker/add', form, `Added "${form.company} — ${form.role}" to Obsidian Vault & Index.`)
    } else if (modalMode === 'edit') {
      await callBridge('/api/tracker/update', form, `Updated "${form.company}" in Obsidian Vault & Index.`)
    }
  }

  const handleQuickStatusChange = async (app, newStatus) => {
    await callBridge(
      '/api/tracker/update',
      { id: app.id, status: newStatus },
      `Status "${app.company}" updated to ${newStatus} in Obsidian Vault.`
    )
  }

  const handleExportCsv = () => {
    const headers = ['Company', 'Role', 'Category', 'Location', 'Channel', 'Status', 'Applied', 'FollowUp']
    const lines = [headers.join(',')]
    filteredApps.forEach((a) => {
      const row = [a.company, a.role, a.category, a.location, a.channel, a.status, a.applied_date, a.followup_date].map(
        (v) => `"${String(v || '').replace(/"/g, '""')}"`
      )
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
    <div className="space-y-6">
      {/* Mode Banner: Private Local vs Public Demo */}
      <div
        className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
          isPrivate
            ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
            : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'
        }`}
      >
        <div className="flex items-start gap-3">
          {isPrivate ? (
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
          <div className="text-xs sm:text-sm">
            <div className="font-semibold">{isPrivate ? t.privateTitle : t.demoTitle}</div>
            <p className="mt-0.5 text-xs opacity-85">
              {isPrivate ? t.privateDesc : t.demoDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs opacity-80">Synced: {trackerData?.synced_at || '-'}</span>
          {canEditVault && (
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow transition hover:bg-emerald-500"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.addBtn.replace(/^\+\s*/, '')}
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="ml-3 opacity-70 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.totalTracked}</span>
            <Send className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{stats.total}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.activePipeline}</span>
            <Clock className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="mt-1 text-2xl font-bold text-cyan-600 dark:text-cyan-400">{stats.active}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.sentCount}</span>
            <CheckCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.sent}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.scheduledCount}</span>
            <Calendar className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.scheduled}</div>
        </div>
        <div className="col-span-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none sm:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.followUpQueue}</span>
            <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-1 text-2xl font-bold text-amber-600 dark:text-amber-400">{stats.followUps}</div>
        </div>
      </div>

      {/* Upcoming Action + Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Calendar className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            {t.upcomingTitle}
          </h3>
          <div className="space-y-2.5">
            {upcomingActions.map((a) => {
              const dueBadge = getFollowUpBadge(a.followup_date, a.status)
              return (
                <div
                  key={a.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-slate-900 dark:text-white">{a.company}</div>
                    {dueBadge && (
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${dueBadge.cls}`}>
                        {dueBadge.text}
                      </span>
                    )}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">{a.role}</div>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {a.target_date && (
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300">
                        Target: {a.target_date}
                      </span>
                    )}
                    {a.followup_date && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                        Follow-Up: {a.followup_date}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            {t.categoryChart}
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.byCategory} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis type="number" stroke={chartTheme.axis} fontSize={12} allowDecimals={false} />
                <YAxis type="category" dataKey="category" stroke={chartTheme.label} fontSize={11} width={140} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartTheme.tooltipBg,
                    borderColor: chartTheme.tooltipBorder,
                    color: chartTheme.tooltipText,
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Applications" fill="#3b82f6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none">
          <h3 className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
            {t.channelChart}
          </h3>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.byChannel}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="channel" stroke={chartTheme.axis} fontSize={11} />
                <YAxis stroke={chartTheme.axis} fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartTheme.tooltipBg,
                    borderColor: chartTheme.tooltipBorder,
                    color: chartTheme.tooltipText,
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Applications" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Filters & Table */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'active', label: `Active (${stats.active})` },
              { id: 'archived', label: `Archived (${stats.archived})` },
              { id: 'ALL', label: `All (${stats.total})` },
            ].map((b) => (
              <button
                key={b.id}
                onClick={() => setBucketFilter(b.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  bucketFilter === b.id
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {b.label}
              </button>
            ))}

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">{t.allStatuses}</option>
              {Object.entries(STATUS_META).map(([val, m]) => (
                <option key={val} value={val}>
                  {m.label}
                </option>
              ))}
            </select>

            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              {t.exportCsv}
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:placeholder-slate-500 sm:w-64"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="pb-3 pr-4 font-semibold">Company</th>
                <th className="pb-3 pr-4 font-semibold">Role</th>
                <th className="pb-3 pr-4 font-semibold">Category</th>
                <th className="pb-3 pr-4 font-semibold">Location</th>
                <th className="pb-3 pr-4 font-semibold">Channel</th>
                <th className="pb-3 pr-4 font-semibold">Status</th>
                <th className="pb-3 pr-4 font-semibold">Applied</th>
                <th className="pb-3 pr-4 font-semibold">Follow-Up</th>
                {canEditVault && <th className="pb-3 font-semibold text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredApps.map((app) => {
                const meta = STATUS_META[app.status] || {
                  label: app.status,
                  badge: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
                }
                const dueBadge = getFollowUpBadge(app.followup_date, app.status)
                return (
                  <tr key={app.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">{app.company}</td>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-200">{app.role}</td>
                    <td className="py-3 pr-4 text-slate-500 dark:text-slate-400">{app.category}</td>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">{app.location}</td>
                    <td className="py-3 pr-4 text-slate-500 dark:text-slate-400">{app.channel}</td>
                    <td className="py-3 pr-4">
                      {canEditVault ? (
                        <select
                          value={app.status}
                          disabled={saving}
                          onChange={(e) => handleQuickStatusChange(app, e.target.value)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium focus:outline-none ${meta.badge}`}
                        >
                          {Object.entries(STATUS_META).map(([val, m]) => (
                            <option key={val} value={val} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
                              {m.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badge}`}>
                          {meta.label}
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">{app.applied_date || '-'}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-1.5">
                        <span className="text-amber-700 dark:text-amber-300">{app.followup_date || '-'}</span>
                        {dueBadge && (
                          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${dueBadge.cls}`}>
                            {dueBadge.text}
                          </span>
                        )}
                      </div>
                    </td>
                    {canEditVault && (
                      <td className="py-3 text-right">
                        <button
                          onClick={() => openEditModal(app)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <Edit3 className="h-3 w-3" />
                          {t.edit}
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
              {filteredApps.length === 0 && (
                <tr>
                  <td colSpan={canEditVault ? 9 : 8} className="py-8 text-center text-slate-500">
                    {t.empty}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add / Edit Modal (Two-Way Obsidian Sync) */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {modalMode === 'add' ? 'Tambah Lamaran Baru (Sync ke Obsidian)' : `Edit Lamaran: ${form.company}`}
              </h3>
              <button onClick={() => setModalMode(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">Company *</label>
                  <input
                    required
                    disabled={modalMode === 'edit'}
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    placeholder="e.g. PT Vale Indonesia Tbk"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">Role *</label>
                  <input
                    required
                    disabled={modalMode === 'edit'}
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    placeholder="e.g. Database Geologist"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="Database & Resource">Database &amp; Resource</option>
                    <option value="Data & Reconciliation">Data &amp; Reconciliation</option>
                    <option value="Eksplorasi & Operasi">Eksplorasi &amp; Operasi</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {Object.entries(STATUS_META).map(([val, m]) => (
                      <option key={val} value={val}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">Location</label>
                  <input
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Sorowako / Jakarta HO"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">Channel</label>
                  <input
                    value={form.channel}
                    onChange={(e) => setForm({ ...form, channel: e.target.value })}
                    placeholder="e.g. Jobstreet (ID: ...)"
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">Applied Date</label>
                  <input
                    type="date"
                    value={form.applied_date}
                    onChange={(e) => setForm({ ...form, applied_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">Target Send</label>
                  <input
                    type="date"
                    value={form.target_date}
                    onChange={(e) => setForm({ ...form, target_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">Follow-Up Date</label>
                  <input
                    type="date"
                    value={form.followup_date}
                    onChange={(e) => setForm({ ...form, followup_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              {modalMode === 'add' && (
                <>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">Job URL (Optional)</label>
                    <input
                      value={form.job_url}
                      onChange={(e) => setForm({ ...form, job_url: e.target.value })}
                      placeholder="https://id.jobstreet.com/id/job/..."
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700 dark:text-slate-300">Notes (Optional)</label>
                    <textarea
                      rows="2"
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      placeholder="Key requirements, salary target, or cover letter notes..."
                      className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                >
                  {saving ? t.saving : t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
