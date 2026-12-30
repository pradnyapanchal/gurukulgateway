'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '@/lib/admin-api'
import { pushPanelNotification } from '@/components/ui/NotificationBell'

interface TemplateVersion {
  version: number
  subject: string
  body_html: string
  body_text: string
  width: string
  saved_at: string
  saved_by?: string
}

interface EmailTemplateItem {
  id: string
  key: string
  name: string
  category: string
  send_to: string
  status: 'active' | 'draft' | 'archived'
  enabled?: boolean
  cc_super_admin?: boolean
  subject: string
  body_html: string
  body_text: string
  width: '100%' | '720px' | '600px' | '480px'
  version: number
  versions: TemplateVersion[]
  locked: boolean
  allowed_roles: string[]
  updated_at: string
}

interface ProviderStatus {
  configured: boolean
  active_provider: string
  provider_mode?: string
  sender_email: string
  reply_to_email?: string
  sender_name: string
  smtp_host?: string
  smtp_port?: number
  smtp_user?: string
  has_smtp_password?: boolean
  pop3_host?: string
  pop3_port?: number
  hint: string
}

interface EmailSendLogItem {
  id: string
  template_key: string
  template_name: string
  to_email: string
  subject: string
  status: string
  provider: string
  error: string
  is_test: boolean
  sent_by_email: string
  created_at: string
}

const VARIABLE_CHIPS = [
  'student_name',
  'owner_name',
  'college_name',
  'counselor_name',
  'session_date',
  'session_time',
  'meeting_link',
  'profile_url',
  'verified_on',
  'otp',
  'reason',
]

const SAMPLE_VALUES: Record<string, string> = {
  student_name: 'Aarav Sharma',
  owner_name: 'Dr. Meera Kulkarni',
  college_name: 'Woodstock Boarding School, Mussoorie',
  counselor_name: 'Rohan Verma',
  session_date: '15 Dec 2026',
  session_time: '11:30 AM IST',
  meeting_link: 'https://meet.gurukulgateway.com/counseling-demo',
  profile_url: 'https://gurukulgateway.com/owner/dashboard',
  verified_on: '08 Dec 2026',
  otp: '482910',
  reason: 'Please upload a valid CBSE/ICSE affiliation certificate and updated fee schedule.',
}

const TEMPLATE_CATEGORIES = [
  'Verification',
  'Counseling',
  'Promotional',
  'Admissions',
  'Newsletter',
  'Event',
  'Reminder',
  'Security',
  'Custom',
]

function htmlToPlain(html: string): string {
  if (typeof window === 'undefined') return html.replace(/<[^>]+>/g, '')
  const div = document.createElement('div')
  div.innerHTML = html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, '\n')
  return (div.textContent || div.innerText || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .join('\n')
}

function fillVariables(raw: string): string {
  return raw.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, k) => SAMPLE_VALUES[k] ?? `{{${k}}}`)
}

function buildWrappedHtml(inner: string, width: string): string {
  const maxW = ['100%', '720px', '600px', '480px'].includes(width) ? width : '600px'
  return `<div style="background:#f8fafc;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
  <div style="max-width:${maxW};margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px 24px;line-height:1.6;">
    ${inner}
  </div>
</div>`
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function exportRowsAsCsv(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))]
  downloadBlob(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`)
}

function exportRowsAsExcel(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) {
  const escHtml = (v: unknown) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
  const ths = headers.map((h) => `<th style="background:#0d2152;color:#fff;padding:6px 10px;border:1px solid #cbd5e1;">${escHtml(h)}</th>`).join('')
  const trs = rows
    .map((r) => `<tr>${r.map((c) => `<td style="padding:5px 10px;border:1px solid #cbd5e1;">${escHtml(c)}</td>`).join('')}</tr>`)
    .join('')
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /></head><body><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></body></html>`
  downloadBlob(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel;charset=utf-8;' }), `${filename}.xls`)
}

function exportRowsAsJson(filename: string, data: unknown) {
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' }), `${filename}.json`)
}

function exportRowsAsPdf(title: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) {
  const escHtml = (v: unknown) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
  const ths = headers.map((h) => `<th>${escHtml(h)}</th>`).join('')
  const trs = rows.map((r) => `<tr>${r.map((c) => `<td>${escHtml(c)}</td>`).join('')}</tr>`).join('')
  const win = window.open('', '_blank', 'width=1024,height=768')
  if (!win) return
  win.document.write(`<!DOCTYPE html><html><head><title>${escHtml(title)}</title><style>
    body{font-family:Arial,Helvetica,sans-serif;padding:24px;color:#0f172a;}
    h1{font-size:18px;margin:0 0 6px;}
    p{font-size:11px;color:#64748b;margin:0 0 14px;}
    table{width:100%;border-collapse:collapse;font-size:11px;}
    th{background:#0d2152;color:#fff;text-align:left;padding:7px 8px;border:1px solid #cbd5e1;}
    td{padding:6px 8px;border:1px solid #e2e8f0;vertical-align:top;word-break:break-word;}
    tr:nth-child(even) td{background:#f8fafc;}
  </style></head><body><h1>${escHtml(title)}</h1><p>Generated ${new Date().toLocaleString('en-IN')} · ${rows.length} record(s)</p><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></body></html>`)
  win.document.close()
  win.focus()
  setTimeout(() => win.print(), 250)
}

function unwrapApi<T>(res: unknown): T {
  const r = res as { data?: T } | null
  return (r?.data !== undefined && r.data !== null ? r.data : res) as T
}

export default function EmailTemplatesPage() {
  const [templates, setTemplates] = useState<EmailTemplateItem[]>([])
  const [logs, setLogs] = useState<EmailSendLogItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [audienceFolder, setAudienceFolder] = useState<'all' | 'students' | 'owners' | 'admin' | 'custom'>('all')
  const [activeTab, setActiveTab] = useState<'edit' | 'html' | 'text' | 'preview' | 'campaign' | 'history' | 'logs' | 'channels' | 'smtp' | 'inbox' | 'infra'>('edit')
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop')
  const [focusedTarget, setFocusedTarget] = useState<'subject' | 'body'>('body')
  const [smtpForm, setSmtpForm] = useState({
    provider_mode: 'gmail',
    smtp_host: 'smtp.gmail.com',
    smtp_port: 587,
    smtp_user: '',
    smtp_pass: '',
    pop3_host: 'pop.gmail.com',
    pop3_port: 995,
    sender_email: 'info@gurukulgateway.com',
    reply_to_email: 'info@gurukulgateway.com',
    sender_name: 'Gurukul Gateway',
  })
  const [directMail, setDirectMail] = useState({ to_email: '', subject: '', reply_to: '', message: '', channel: '' })
  const [inboxChannel, setInboxChannel] = useState('')
  const [inboxData, setInboxData] = useState<any>({ configured: false, messages: [], hint: '' })
  const [channels, setChannels] = useState<any[]>([])
  const [channelTestTo, setChannelTestTo] = useState<Record<string, string>>({})
  const [newChan, setNewChan] = useState({ key: '', label: '', description: '', sender_email: '', counsellor_emails: '' })
  const [showNewChanForm, setShowNewChanForm] = useState(false)
  const [busyChan, setBusyChan] = useState(false)
  const [dnsDomain, setDnsDomain] = useState('gurukulgateway.com')
  const [dnsHealth, setDnsHealth] = useState<any>(null)
  const [dbCleanup, setDbCleanup] = useState<any>(null)
  const [showSmtpPass, setShowSmtpPass] = useState(false)
  const [savingSmtp, setSavingSmtp] = useState(false)
  const [quickTestEmail, setQuickTestEmail] = useState('')
  const [testingQuickSmtp, setTestingQuickSmtp] = useState(false)

  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkCat, setBulkCat] = useState('Promotional')

  const [campAudience, setCampAudience] = useState<'all' | 'parents' | 'owners' | 'leads' | 'schools' | 'bdm'>('all')
  const [campCategory, setCampCategory] = useState('all')
  const [campState, setCampState] = useState('')
  const [campCity, setCampCity] = useState('')
  const [campLocality, setCampLocality] = useState('')
  const [campPreview, setCampPreview] = useState<{ total: number; sample: any[] } | null>(null)
  const [campSending, setCampSending] = useState(false)

  const [name, setName] = useState('')
  const [key, setKey] = useState('')
  const [category, setCategory] = useState('Custom')
  const [sendTo, setSendTo] = useState('Anyone')
  const [statusVal, setStatusVal] = useState<'active' | 'draft' | 'archived'>('active')
  const [subject, setSubject] = useState('')
  const [bodyHtml, setBodyHtml] = useState('')
  const [width, setWidth] = useState<'100%' | '720px' | '600px' | '480px'>('600px')

  const [saving, setSaving] = useState(false)
  const [copiedType, setCopiedType] = useState<string | null>(null)
  const [testEmail, setTestEmail] = useState('')
  const [testing, setTesting] = useState(false)
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newForm, setNewForm] = useState({ name: '', key: '', category: 'Custom', send_to: 'Anyone', subject: '' })
  const [providerStatus, setProviderStatus] = useState<ProviderStatus | null>(null)
  const [globalEnabled, setGlobalEnabled] = useState(true)
  const [adminCcEmails, setAdminCcEmails] = useState('')
  const [savingControls, setSavingControls] = useState(false)
  const [tplEnabled, setTplEnabled] = useState(true)
  const [ccSuperAdmin, setCcSuperAdmin] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [logStatusFilter, setLogStatusFilter] = useState('all')
  const [logSearch, setLogSearch] = useState('')
  const [retryingLogId, setRetryingLogId] = useState<string | null>(null)

  const editorRef = useRef<HTMLDivElement | null>(null)
  const subjectRef = useRef<HTMLInputElement | null>(null)

  const selected = useMemo(() => templates.find((t) => t.id === selectedId) || null, [templates, selectedId])

  const selectTemplate = (tpl: EmailTemplateItem) => {
    setSelectedId(tpl.id)
    setName(tpl.name)
    setKey(tpl.key)
    setCategory(tpl.category)
    setSendTo(tpl.send_to)
    setStatusVal(tpl.status)
    setTplEnabled(tpl.enabled !== false && tpl.status === 'active')
    setCcSuperAdmin(Boolean(tpl.cc_super_admin))
    setConfirmDeleteId(null)
    setSubject(tpl.subject)
    setBodyHtml(tpl.body_html)
    setWidth(tpl.width || '600px')
    if (editorRef.current) editorRef.current.innerHTML = tpl.body_html || ''
  }

  const loadData = async (keepId?: string) => {
    setLoading(true)
    try {
      const [tplRaw, logRaw, ctrlRaw, chanRaw] = await Promise.all([
        api<any>('/super-admin/email-templates'),
        api<any>('/super-admin/email-logs'),
        api<any>('/super-admin/email-controls').catch(() => null),
        api<any>('/super-admin/email-channels').catch(() => null),
      ])
      const tplRes = unwrapApi<{ items?: EmailTemplateItem[] }>(tplRaw)
      const logRes = unwrapApi<{ items?: EmailSendLogItem[] }>(logRaw)
      const ctrlRes = ctrlRaw ? unwrapApi<{ controls?: { global_enabled?: boolean; super_admin_emails?: string[] }; provider_status?: ProviderStatus }>(ctrlRaw) : null
      const chanRes = chanRaw ? unwrapApi<{ channels?: any[] }>(chanRaw) : null
      if (Array.isArray(chanRes?.channels)) {
        setChannels(
          chanRes.channels.map((c: any) => ({
            ...c,
            counsellor_emails_text: Array.isArray(c.counsellor_emails) ? c.counsellor_emails.join(', ') : '',
            smtp_pass_input: '',
          }))
        )
      }
      const list = tplRes?.items || []
      setTemplates(list)
      setLogs(logRes?.items || [])
      if (ctrlRes?.provider_status) {
        const ps = ctrlRes.provider_status
        setProviderStatus(ps)
        setSmtpForm((prev) => ({
          ...prev,
          provider_mode: ps.provider_mode || prev.provider_mode,
          smtp_host: ps.smtp_host || prev.smtp_host,
          smtp_port: ps.smtp_port || prev.smtp_port,
          smtp_user: ps.smtp_user || prev.smtp_user,
          smtp_pass: '',
          pop3_host: ps.pop3_host || prev.pop3_host,
          pop3_port: ps.pop3_port || prev.pop3_port,
          sender_email: ps.sender_email || prev.sender_email || 'info@gurukulgateway.com',
          reply_to_email: ps.reply_to_email || prev.reply_to_email || ps.sender_email || 'info@gurukulgateway.com',
          sender_name: ps.sender_name || prev.sender_name,
        }))
      }
      if (ctrlRes?.controls) {
        setGlobalEnabled(ctrlRes.controls.global_enabled !== false)
        setAdminCcEmails((ctrlRes.controls.super_admin_emails || []).join(', '))
      }
      const targetId = keepId || selectedId || (list[0]?.id ?? null)
      if (targetId) {
        const found = list.find((t) => t.id === targetId) || list[0]
        if (found) selectTemplate(found)
      }
    } catch {
      setNotice({ ok: false, msg: 'Failed to load email templates.' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (notice?.ok) {
      pushPanelNotification('Email Studio', notice.msg, '/super-admin/email-templates')
    }
  }, [notice])

  const handleSaveSmtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setSavingSmtp(true)
    setNotice(null)
    try {
      const payload: Record<string, any> = {
        provider_mode: smtpForm.provider_mode,
        smtp_host: smtpForm.smtp_host.trim() || (smtpForm.provider_mode === 'gmail' ? 'smtp.gmail.com' : ''),
        smtp_port: Number(smtpForm.smtp_port) || 587,
        smtp_user: smtpForm.smtp_user.trim(),
        pop3_host: smtpForm.pop3_host.trim() || 'pop.gmail.com',
        pop3_port: Number(smtpForm.pop3_port) || 995,
        sender_email: smtpForm.sender_email.trim() || smtpForm.smtp_user.trim(),
        reply_to_email: smtpForm.reply_to_email.trim() || smtpForm.sender_email.trim(),
        sender_name: smtpForm.sender_name.trim() || 'Gurukul Gateway',
      }
      if (smtpForm.smtp_pass.trim()) {
        payload.smtp_pass = smtpForm.smtp_pass.trim()
      }
      const raw = await api<any>('/super-admin/email-controls', 'PATCH', payload)
      const res = unwrapApi<{ provider_status?: ProviderStatus }>(raw)
      if (res?.provider_status) setProviderStatus(res.provider_status)
      setSmtpForm((prev) => ({ ...prev, smtp_pass: '' }))
      setNotice({ ok: true, msg: 'Gmail App Password / SMTP settings saved and active!' })
      await loadData(selectedId || undefined)
    } catch (err: any) {
      setNotice({ ok: false, msg: err?.message || 'Failed to save Gmail / SMTP settings.' })
    } finally {
      setSavingSmtp(false)
    }
  }

  const handleQuickSmtpTest = async () => {
    const target = quickTestEmail.trim() || smtpForm.smtp_user.trim()
    if (!target || !target.includes('@')) {
      setNotice({ ok: false, msg: 'Enter a valid recipient email for the SMTP connection test.' })
      return
    }
    setTestingQuickSmtp(true)
    setNotice(null)
    try {
      const raw = await api<any>('/super-admin/email-smtp/test', 'POST', { to_email: target })
      const res = unwrapApi<{ ok?: boolean; result?: { sent?: boolean; provider?: string; error?: string }; provider_status?: ProviderStatus }>(raw)
      if (res?.provider_status) setProviderStatus(res.provider_status)
      const ok = Boolean(res?.ok || res?.result?.sent)
      setNotice({
        ok,
        msg: ok
          ? `Test email delivered to ${target} via ${String(res?.result?.provider || 'smtp').toUpperCase()}!`
          : `SMTP test failed: ${res?.result?.error || 'Check Gmail App Password & 2-Step Verification.'}`,
      })
      await loadData(selectedId || undefined)
    } catch (err: any) {
      setNotice({ ok: false, msg: err?.message || 'SMTP connection test failed.' })
    } finally {
      setTestingQuickSmtp(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'edit' && editorRef.current && editorRef.current.innerHTML !== bodyHtml) {
      editorRef.current.innerHTML = bodyHtml
    }
  }, [activeTab, selectedId, bodyHtml])

  const categories = useMemo(() => {
    const set = new Set<string>(['All'])
    templates.forEach((t) => {
      if (t.category) set.add(t.category)
    })
    return Array.from(set)
  }, [templates])

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (audienceFolder === 'students') {
        const st = `${t.send_to} ${t.category} ${t.key}`.toLowerCase()
        if (!st.includes('student') && !st.includes('parent') && !st.includes('counsel')) return false
      } else if (audienceFolder === 'owners') {
        const st = `${t.send_to} ${t.key}`.toLowerCase()
        if (!st.includes('owner') && !st.includes('school_live') && !st.includes('photo')) return false
      } else if (audienceFolder === 'admin') {
        const st = `${t.send_to} ${t.key}`.toLowerCase()
        if (!st.includes('admin') && !st.includes('otp') && !st.includes('security')) return false
      } else if (audienceFolder === 'custom') {
        if (t.locked) return false
      }
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return t.name.toLowerCase().includes(q) || t.key.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q)
      }
      return true
    })
  }, [templates, audienceFolder, categoryFilter, search])

  const loadInboxPreview = async (chan = inboxChannel) => {
    try {
      const q = chan ? `?channel=${encodeURIComponent(chan)}` : ''
      const raw = await api<any>(`/super-admin/email-inbox-preview${q}`)
      const res = unwrapApi<any>(raw)
      setInboxData(res || { configured: false, messages: [] })
    } catch {
      setInboxData({ configured: false, messages: [], hint: 'Could not read POP3 inbox headers.' })
    }
  }

  const handleDirectSend = async (e: React.FormEvent) => {
    e.preventDefault()
    setNotice(null)
    try {
      const raw = await api<any>('/super-admin/email-direct-send', 'POST', directMail)
      const res = unwrapApi<any>(raw)
      setNotice({ ok: true, msg: `Sent from ${res?.sender_email || smtpForm.sender_email} via ${String(res?.provider || 'gmail').toUpperCase()}!` })
      setDirectMail((prev) => ({ to_email: '', subject: '', reply_to: '', message: '', channel: prev.channel }))
      await loadData(selectedId || undefined)
    } catch (err: any) {
      setNotice({ ok: false, msg: err?.message || 'Direct email send failed.' })
    }
  }

  const applyChannelList = (list: any[]) => {
    setChannels(
      list.map((c: any) => ({
        ...c,
        counsellor_emails_text: Array.isArray(c.counsellor_emails) ? c.counsellor_emails.join(', ') : '',
        smtp_pass_input: '',
      }))
    )
  }

  const loadChannels = async () => {
    try {
      const raw = await api<any>('/super-admin/email-channels')
      const res = unwrapApi<{ channels?: any[] }>(raw)
      if (Array.isArray(res?.channels)) applyChannelList(res.channels)
    } catch {}
  }

  const saveSingleChannel = async (ch: any) => {
    setBusyChan(true)
    setNotice(null)
    try {
      const payload: Record<string, any> = {
        key: ch.key,
        label: ch.label,
        description: ch.description || '',
        enabled: Boolean(ch.enabled),
        sender_name: ch.sender_name || 'Gurukul Gateway',
        sender_email: ch.sender_email || '',
        reply_to_email: ch.reply_to_email || '',
        counsellor_emails: ch.counsellor_emails_text ?? ch.counsellor_emails ?? '',
        smtp_mode: ch.smtp_mode || 'inherit',
        provider_mode: ch.provider_mode || 'gmail',
        smtp_host: ch.smtp_host || '',
        smtp_port: Number(ch.smtp_port) || 587,
        smtp_user: ch.smtp_user || '',
        pop3_host: ch.pop3_host || '',
        pop3_port: Number(ch.pop3_port) || 995,
      }
      if (ch.smtp_pass_input && ch.smtp_pass_input.trim()) {
        payload.smtp_pass = ch.smtp_pass_input.trim()
      }
      const raw = await api<any>('/super-admin/email-channels', 'POST', { channel: payload })
      const res = unwrapApi<{ channels?: any[] }>(raw)
      if (Array.isArray(res?.channels)) applyChannelList(res.channels)
      setNotice({ ok: true, msg: `Saved "${ch.label}" mailbox & counselling routing!` })
    } catch (err: any) {
      setNotice({ ok: false, msg: err?.message || 'Failed to save mailbox channel.' })
    } finally {
      setBusyChan(false)
    }
  }

  const testSingleChannel = async (chKey: string) => {
    const toEmail = (channelTestTo[chKey] || '').trim() || smtpForm.sender_email
    if (!toEmail || !toEmail.includes('@')) {
      setNotice({ ok: false, msg: 'Enter a valid recipient email for channel test.' })
      return
    }
    setBusyChan(true)
    setNotice(null)
    try {
      const raw = await api<any>('/super-admin/email-channels/test', 'POST', { channel: chKey, to_email: toEmail })
      const res = unwrapApi<any>(raw)
      setNotice({
        ok: Boolean(res?.ok),
        msg: res?.ok
          ? `Test delivered from ${res.sender_email} (${chKey}) to ${toEmail}!`
          : `Test failed (${chKey}): ${res?.result?.error || 'Check SMTP credentials.'}`,
      })
    } catch (err: any) {
      setNotice({ ok: false, msg: err?.message || 'Channel test failed.' })
    } finally {
      setBusyChan(false)
    }
  }

  const handleCreateCustomChannel = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newChan.label.trim()) return
    setBusyChan(true)
    try {
      const raw = await api<any>('/super-admin/email-channels', 'POST', {
        channel: {
          key: (newChan.key || newChan.label).trim().toLowerCase().replace(/[^a-z0-9]+/g, '_'),
          label: newChan.label.trim(),
          description: newChan.description.trim(),
          enabled: true,
          sender_name: `Gurukul Gateway ${newChan.label.trim()}`,
          sender_email: newChan.sender_email.trim(),
          reply_to_email: newChan.sender_email.trim(),
          counsellor_emails: newChan.counsellor_emails,
          smtp_mode: 'inherit',
        },
      })
      const res = unwrapApi<{ channels?: any[] }>(raw)
      if (Array.isArray(res?.channels)) applyChannelList(res.channels)
      setNewChan({ key: '', label: '', description: '', sender_email: '', counsellor_emails: '' })
      setShowNewChanForm(false)
      setNotice({ ok: true, msg: 'Added custom counselling mailbox!' })
    } catch {
      setNotice({ ok: false, msg: 'Could not add custom mailbox.' })
    } finally {
      setBusyChan(false)
    }
  }

  const handleDeleteCustomChannel = async (delKey: string) => {
    if (!window.confirm(`Delete custom mailbox "${delKey}"?`)) return
    setBusyChan(true)
    try {
      const raw = await api<any>('/super-admin/email-channels', 'POST', { delete_key: delKey })
      const res = unwrapApi<{ channels?: any[] }>(raw)
      if (Array.isArray(res?.channels)) applyChannelList(res.channels)
      setNotice({ ok: true, msg: `Deleted custom mailbox "${delKey}".` })
    } catch {
      setNotice({ ok: false, msg: 'Could not delete mailbox.' })
    } finally {
      setBusyChan(false)
    }
  }

  const autoFillDomainEmails = async () => {
    const defaults: Record<string, string> = {
      general: 'info@gurukulgateway.com',
      boarding: 'boarding@gurukulgateway.com',
      day: 'day@gurukulgateway.com',
      play: 'play@gurukulgateway.com',
      profile_counselling: 'admissions@gurukulgateway.com',
      owners: 'partners@gurukulgateway.com',
      otp_auth: 'noreply@gurukulgateway.com',
    }
    const updated = channels.map((c) => ({
      ...c,
      sender_email: c.sender_email || defaults[c.key] || `${c.key}@gurukulgateway.com`,
      reply_to_email: c.reply_to_email || c.sender_email || defaults[c.key] || `${c.key}@gurukulgateway.com`,
    }))
    setChannels(updated)
    setBusyChan(true)
    try {
      const raw = await api<any>('/super-admin/email-channels', 'POST', { channels: updated })
      const res = unwrapApi<{ channels?: any[] }>(raw)
      if (Array.isArray(res?.channels)) applyChannelList(res.channels)
      setNotice({ ok: true, msg: 'Applied @gurukulgateway.com domain addresses across all school counselling streams!' })
    } catch {
      setNotice({ ok: false, msg: 'Auto-fill save failed.' })
    } finally {
      setBusyChan(false)
    }
  }

  const loadDnsHealth = async (dom = dnsDomain) => {
    try {
      const raw = await api<any>(`/super-admin/email-dns-check?domain=${encodeURIComponent(dom)}`)
      setDnsHealth(unwrapApi<any>(raw))
    } catch {
      setNotice({ ok: false, msg: 'Failed to check DNS records.' })
    }
  }

  const loadDbCleanup = async () => {
    try {
      const raw = await api<any>('/super-admin/email-db-cleanup')
      setDbCleanup(unwrapApi<any>(raw))
    } catch {}
  }

  const handleDbCleanupAction = async (cleanNow: boolean) => {
    try {
      const raw = await api<any>('/super-admin/email-db-cleanup', 'POST', { ...(dbCleanup?.policy || {}), clean_now: cleanNow })
      const res = unwrapApi<any>(raw)
      setDbCleanup(res)
      setNotice({
        ok: true,
        msg: cleanNow
          ? `DB cleanup complete! Removed ${res?.freed?.total_deleted ?? 0} stale rows.`
          : 'Database retention cleanup policy saved.',
      })
    } catch {
      setNotice({ ok: false, msg: 'Database cleanup failed.' })
    }
  }

  const exec = (cmd: string, val?: string) => {
    if (editorRef.current) {
      editorRef.current.focus()
      document.execCommand(cmd, false, val)
      setBodyHtml(editorRef.current.innerHTML)
    }
  }

  const insertVariable = (varName: string) => {
    const token = `{{${varName}}}`
    if (focusedTarget === 'subject' && subjectRef.current) {
      const inp = subjectRef.current
      const start = inp.selectionStart ?? subject.length
      const end = inp.selectionEnd ?? subject.length
      const next = subject.slice(0, start) + token + subject.slice(end)
      setSubject(next)
      setTimeout(() => {
        inp.focus()
        inp.setSelectionRange(start + token.length, start + token.length)
      }, 0)
      return
    }
    if (editorRef.current) {
      editorRef.current.focus()
      document.execCommand('insertText', false, token)
      setBodyHtml(editorRef.current.innerHTML)
    }
  }

  const insertCtaButton = () => {
    const label = window.prompt('Button label:', 'Open Dashboard')
    if (!label) return
    const url = window.prompt('Button link URL:', '{{profile_url}}')
    if (!url) return
    exec('insertHTML', `<p style="margin:20px 0;"><a href="${url}" style="display:inline-block;background:#f97316;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:700;">${label}</a></p>`)
  }

  const handleSave = async () => {
    if (!selected) return
    setSaving(true)
    setNotice(null)
    try {
      const currentHtml = editorRef.current ? editorRef.current.innerHTML : bodyHtml
      const raw = await api<any>(`/super-admin/email-templates/${selected.id}`, 'PATCH', {
        name,
        category,
        send_to: sendTo,
        status: statusVal,
        enabled: tplEnabled,
        cc_super_admin: ccSuperAdmin,
        subject,
        body_html: currentHtml,
        body_text: htmlToPlain(currentHtml),
        width,
      })
      const res = unwrapApi<EmailTemplateItem>(raw)
      setBodyHtml(currentHtml)
      setNotice({ ok: true, msg: `Saved "${res.name}" (v${res.version}).` })
      await loadData(selected.id)
    } catch {
      setNotice({ ok: false, msg: 'Failed to save template.' })
    } finally {
      setSaving(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const slug = (newForm.key || newForm.name).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    if (!newForm.name.trim() || !slug) return
    try {
      const raw = await api<any>('/super-admin/email-templates', 'POST', {
        name: newForm.name.trim(),
        key: slug,
        category: newForm.category || 'Custom',
        send_to: newForm.send_to || 'Anyone',
        status: 'draft',
        subject: newForm.subject || `${newForm.name.trim()} — Gurukul Gateway`,
        body_html: `<h2 style="margin:0 0 12px;">${newForm.name.trim()}</h2><p>Hi {{student_name}},</p><p>Write your email message here...</p>`,
        width: '600px',
      })
      const res = unwrapApi<EmailTemplateItem>(raw)
      setShowCreateModal(false)
      setNewForm({ name: '', key: '', category: 'Custom', send_to: 'Anyone', subject: '' })
      setNotice({ ok: true, msg: `Created "${res.name}".` })
      await loadData(res.id)
    } catch {
      setNotice({ ok: false, msg: 'Could not create template (key may already exist).' })
    }
  }

  const handleDuplicate = async () => {
    if (!selected) return
    try {
      const raw = await api<any>(`/super-admin/email-templates/${selected.id}/duplicate`, 'POST')
      const res = unwrapApi<EmailTemplateItem>(raw)
      setNotice({ ok: true, msg: `Duplicated as "${res.name}".` })
      await loadData(res.id)
    } catch {
      setNotice({ ok: false, msg: 'Could not duplicate template.' })
    }
  }

  const handleArchiveToggle = async () => {
    if (!selected) return
    const action = selected.status === 'archived' ? 'restore' : 'archive'
    try {
      await api(`/super-admin/email-templates/${selected.id}/${action}`, 'POST')
      setNotice({ ok: true, msg: action === 'archive' ? 'Template archived.' : 'Template restored.' })
      await loadData(selected.id)
    } catch {
      setNotice({ ok: false, msg: `Could not ${action} template.` })
    }
  }

  const handleToggleGlobal = async (nextVal: boolean) => {
    setSavingControls(true)
    try {
      const raw = await api<any>('/super-admin/email-controls', 'POST', { global_enabled: nextVal })
      const res = unwrapApi<{ provider_status?: ProviderStatus }>(raw)
      setGlobalEnabled(nextVal)
      if (res?.provider_status) setProviderStatus(res.provider_status)
      setNotice({
        ok: true,
        msg: nextVal ? 'Global email sending ENABLED.' : 'Global email sending PAUSED. Automated emails will be skipped.',
      })
    } catch {
      setNotice({ ok: false, msg: 'Failed to update global email switch.' })
    } finally {
      setSavingControls(false)
    }
  }

  const handleSaveAdminCc = async () => {
    setSavingControls(true)
    try {
      const raw = await api<any>('/super-admin/email-controls', 'POST', { super_admin_emails: adminCcEmails })
      const res = unwrapApi<{ controls?: { super_admin_emails?: string[] } }>(raw)
      if (res?.controls) setAdminCcEmails((res.controls.super_admin_emails || []).join(', '))
      setNotice({ ok: true, msg: 'Saved Super Admin alert email(s).' })
    } catch {
      setNotice({ ok: false, msg: 'Failed to save Super Admin emails.' })
    } finally {
      setSavingControls(false)
    }
  }

  const handleQuickToggleTemplate = async (tpl: EmailTemplateItem) => {
    try {
      const nextEnabled = !(tpl.enabled !== false && tpl.status === 'active')
      await api(`/super-admin/email-templates/${tpl.id}/toggle`, 'POST', { enabled: nextEnabled })
      setNotice({ ok: true, msg: `"${tpl.name}" ${nextEnabled ? 'ENABLED' : 'DISABLED'}.` })
      await loadData(selectedId || tpl.id)
    } catch {
      setNotice({ ok: false, msg: `Could not toggle "${tpl.name}".` })
    }
  }

  const handleRetryLog = async (logId: string) => {
    setRetryingLogId(logId)
    try {
      const raw = await api<any>(`/super-admin/email-logs/${logId}/retry`, 'POST')
      const res = unwrapApi<{ result?: { sent?: boolean; mode?: string; provider?: string; error?: string }; to_email?: string }>(raw)
      const r = res?.result || {}
      setNotice({
        ok: Boolean(r.sent),
        msg: r.sent
          ? `Retried and delivered to ${res?.to_email} via ${String(r.provider || r.mode || 'provider').toUpperCase()}!`
          : `Retry did not deliver (${r.mode || 'failed'}): ${r.error || 'Check email provider configuration.'}`,
      })
      await loadData(selectedId || undefined)
    } catch {
      setNotice({ ok: false, msg: 'Retry request failed.' })
    } finally {
      setRetryingLogId(null)
    }
  }

  const handleDelete = async () => {
    if (!selected || selected.locked) return
    if (confirmDeleteId !== selected.id) {
      setConfirmDeleteId(selected.id)
      return
    }
    try {
      await api(`/super-admin/email-templates/${selected.id}`, 'DELETE')
      setConfirmDeleteId(null)
      setNotice({ ok: true, msg: `Template "${selected.name}" permanently deleted.` })
      setSelectedId(null)
      await loadData()
    } catch {
      setNotice({ ok: false, msg: 'Could not delete template.' })
    }
  }

  const handleTestSend = async () => {
    if (!selected) return
    const target = testEmail.trim()
    if (!target || !target.includes('@')) {
      setNotice({ ok: false, msg: 'Enter a valid email address for Test Send.' })
      return
    }
    setTesting(true)
    setNotice(null)
    try {
      const currentHtml = editorRef.current ? editorRef.current.innerHTML : bodyHtml
      const raw = await api<any>(`/super-admin/email-templates/${selected.id}/test-send`, 'POST', {
        to_email: target,
        subject,
        body_html: currentHtml,
        width,
      })
      const res = unwrapApi<{ result?: { sent?: boolean; mode?: string; provider?: string; error?: string } }>(raw)
      const r = res?.result || {}
      const sent = Boolean(r.sent)
      setNotice({
        ok: sent,
        msg: sent
          ? `Test email delivered to ${target} via ${String(r.provider || r.mode || 'provider').toUpperCase()}!`
          : `Test email NOT delivered (${r.mode || 'failed'}): ${r.error || 'Open Gmail / SMTP Setup tab to configure your Gmail App Password.'}`,
      })
      await loadData(selected.id)
    } catch (e: any) {
      setNotice({ ok: false, msg: e?.message || 'Test send request failed.' })
    } finally {
      setTesting(false)
    }
  }

  const handleBulkTemplateAction = async (action: string) => {
    if (!selectedIds.length) return
    if (action === 'delete' && !window.confirm(`Delete ${selectedIds.length} selected custom template(s)?`)) return
    try {
      const raw = await api<any>('/super-admin/email-templates/bulk-action', 'POST', {
        ids: selectedIds,
        action,
        category: action === 'set_category' ? bulkCat : undefined,
      })
      const res = unwrapApi<{ affected: number }>(raw)
      setNotice({ ok: true, msg: `Bulk "${action}" applied to ${res.affected} template(s).` })
      setSelectedIds([])
      await loadData(selectedId || undefined)
    } catch {
      setNotice({ ok: false, msg: 'Bulk action failed.' })
    }
  }

  const handlePreviewAudience = async () => {
    setNotice(null)
    try {
      const raw = await api<any>('/super-admin/email-templates/audience-preview', 'POST', {
        audience: campAudience,
        category: campCategory,
        state: campState,
        city: campCity,
        locality: campLocality,
      })
      setCampPreview(unwrapApi<{ total: number; sample: any[] }>(raw))
    } catch {
      setNotice({ ok: false, msg: 'Failed to preview audience.' })
    }
  }

  const handleBulkCampaignSend = async () => {
    if (!selected) return
    if (!window.confirm(`Send "${selected.name}" to matching recipients (${campPreview?.total ?? 'matched'})?`)) return
    setCampSending(true)
    setNotice(null)
    try {
      const currentHtml = editorRef.current ? editorRef.current.innerHTML : bodyHtml
      const raw = await api<any>(
        `/super-admin/email-templates/${selected.id}/bulk-send`,
        'POST',
        {
          audience: campAudience,
          category: campCategory,
          state: campState,
          city: campCity,
          locality: campLocality,
          subject,
          body_html: currentHtml,
          width,
        }
      )
      const res = unwrapApi<{ matched: number; sent: number; failed: number }>(raw)
      setNotice({ ok: true, msg: `Campaign sent: ${res.sent}/${res.matched} dispatched (${res.failed} failed).` })
      await loadData(selected.id)
    } catch {
      setNotice({ ok: false, msg: 'No recipients matched or campaign send failed.' })
    } finally {
      setCampSending(false)
    }
  }

  const fullWrappedHtml = useMemo(() => buildWrappedHtml(bodyHtml, width), [bodyHtml, width])
  const autoPlainText = useMemo(() => htmlToPlain(bodyHtml), [bodyHtml])
  const previewHtml = useMemo(() => buildWrappedHtml(fillVariables(bodyHtml), width), [bodyHtml, width])

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Email Studio — Templates, Gmail SMTP &amp; Live Dispatch</h1>
          <p className="text-xs text-slate-500">
            DB-backed templates powered strictly by Free Gmail App Password (smtp.gmail.com + pop.gmail.com) or Custom Free SMTP.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('edit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              !['smtp', 'channels', 'logs', 'inbox', 'infra'].includes(activeTab) ? 'bg-[#0d2152] text-white border-[#0d2152]' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            Templates Studio
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('inbox'); void loadInboxPreview(inboxChannel) }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              activeTab === 'inbox' ? 'bg-blue-700 text-white border-blue-700' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            Inbox &amp; Direct Reply
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('channels'); void loadChannels() }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              activeTab === 'channels' ? 'bg-teal-700 text-white border-teal-700' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            Counselling Mailboxes ({channels.length || 7})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab((prev) => (prev === 'smtp' ? 'edit' : 'smtp'))}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              activeTab === 'smtp' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            Gmail / SMTP Setup
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('infra'); void loadDnsHealth(); void loadDbCleanup() }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              activeTab === 'infra' ? 'bg-indigo-700 text-white border-indigo-700' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            DNS Auth &amp; DB Cleanup
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              activeTab === 'logs' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            Dispatch Logs ({logs.length})
          </button>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-3 py-1.5 rounded-lg bg-[#0d2152] text-white text-xs font-semibold cursor-pointer"
          >
            + New Template
          </button>
        </div>
      </div>

      {/* Provider Diagnostics & Global Master Switch */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className={`px-2.5 py-1 rounded-lg font-bold ${providerStatus?.configured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
            Provider: {providerStatus?.configured ? providerStatus.active_provider.toUpperCase() : 'NOT CONFIGURED'}
          </span>
          <span className="text-slate-600">{providerStatus?.hint || 'Checking email provider status...'}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={adminCcEmails}
            onChange={(e) => setAdminCcEmails(e.target.value)}
            placeholder="Super Admin alert emails (comma-separated)"
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs w-64"
          />
          <button
            type="button"
            disabled={savingControls}
            onClick={handleSaveAdminCc}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Save Admin Emails
          </button>
          <button
            type="button"
            disabled={savingControls}
            onClick={() => handleToggleGlobal(!globalEnabled)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
              globalEnabled ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-rose-600 hover:bg-rose-700 text-white'
            }`}
          >
            {globalEnabled ? '● All System Emails: ON' : '○ All System Emails: PAUSED'}
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs font-medium border ${
            notice.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notice.msg}
        </div>
      )}

      {activeTab === 'channels' ? (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Per-School Counselling Mailboxes &amp; Routing (Gmail App Password / Zoho Free / VPS Mailcow)
                </h2>
                <p className="text-xs text-slate-500">
                  Assign distinct From mailboxes (<strong>boarding@</strong>, <strong>day@</strong>, <strong>play@</strong>, <strong>admissions@</strong>) and counsellor desk emails for each school stream. Cached in memory for instant zero-lag page loads.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={autoFillDomainEmails} disabled={busyChan} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer">
                  Auto-Fill @gurukulgateway.com Addresses
                </button>
                <button type="button" onClick={() => setShowNewChanForm((v) => !v)} className="px-3 py-1.5 rounded-lg bg-[#0d2152] text-white text-xs font-bold cursor-pointer">
                  {showNewChanForm ? 'Close' : '+ Add Custom Mailbox'}
                </button>
              </div>
            </div>

            {showNewChanForm && (
              <form onSubmit={handleCreateCustomChannel} className="p-4 rounded-xl bg-blue-50 border border-blue-200 grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                <input required placeholder="Label (e.g. IB Curriculum Desk)" value={newChan.label} onChange={(e) => setNewChan({ ...newChan, label: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 bg-white" />
                <input placeholder="Key (e.g. ib_schools)" value={newChan.key} onChange={(e) => setNewChan({ ...newChan, key: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 bg-white" />
                <input type="email" placeholder="Sender Email (e.g. ib@gurukulgateway.com)" value={newChan.sender_email} onChange={(e) => setNewChan({ ...newChan, sender_email: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 bg-white" />
                <div className="flex gap-2">
                  <input placeholder="Counsellor Emails (comma-sep)" value={newChan.counsellor_emails} onChange={(e) => setNewChan({ ...newChan, counsellor_emails: e.target.value })} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white" />
                  <button type="submit" disabled={busyChan} className="px-3 py-2 rounded-lg bg-[#0d2152] text-white font-bold cursor-pointer">Add</button>
                </div>
              </form>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {channels.map((ch, idx) => {
              const updateCh = (patch: Record<string, any>) =>
                setChannels((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
              return (
                <div key={ch.key} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{ch.label}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono">{ch.key}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{ch.description || 'Custom counselling stream'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 cursor-pointer">
                        <input type="checkbox" checked={Boolean(ch.enabled)} onChange={(e) => updateCh({ enabled: e.target.checked })} />
                        Enabled
                      </label>
                      {ch.custom && (
                        <button type="button" onClick={() => handleDeleteCustomChannel(ch.key)} className="px-2 py-0.5 rounded border border-rose-200 text-rose-600 text-[11px] font-semibold cursor-pointer">Delete</button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Sender Display Name</label>
                      <input value={ch.sender_name || ''} onChange={(e) => updateCh({ sender_name: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">From Email (Blank = Global Default)</label>
                      <input type="email" value={ch.sender_email || ''} onChange={(e) => updateCh({ sender_email: e.target.value })} placeholder={`${ch.key}@gurukulgateway.com`} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Reply-To Email</label>
                      <input type="email" value={ch.reply_to_email || ''} onChange={(e) => updateCh({ reply_to_email: e.target.value })} placeholder={`${ch.key}@gurukulgateway.com`} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200" />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">SMTP Credential Mode</label>
                      <select value={ch.smtp_mode || 'inherit'} onChange={(e) => updateCh({ smtp_mode: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white">
                        <option value="inherit">Inherit Global SMTP (Gmail Send-As / Relay)</option>
                        <option value="custom">Dedicated Mailbox SMTP / POP3 (Mailcow / Gmail)</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Counsellor Desk Inboxes (Comma-separated lead alerts)</label>
                      <input value={ch.counsellor_emails_text ?? ''} onChange={(e) => updateCh({ counsellor_emails_text: e.target.value })} placeholder="desk@gmail.com, boarding@gurukulgateway.com" className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200" />
                    </div>
                  </div>

                  {ch.smtp_mode === 'custom' && (
                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase">Preset:</span>
                        <button type="button" onClick={() => updateCh({ provider_mode: 'gmail', smtp_host: 'smtp.gmail.com', smtp_port: 587, pop3_host: 'pop.gmail.com', pop3_port: 995 })} className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-semibold cursor-pointer">Gmail App Password</button>
                        <button type="button" onClick={() => updateCh({ provider_mode: 'smtp', smtp_host: 'mail.gurukulgateway.com', smtp_port: 587, pop3_host: 'mail.gurukulgateway.com', pop3_port: 995 })} className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-semibold cursor-pointer">VPS Mailcow (mail.gurukulgateway.com)</button>
                        <button type="button" onClick={() => updateCh({ provider_mode: 'smtp', smtp_host: 'smtp.zoho.in', smtp_port: 587, pop3_host: 'pop.zoho.in', pop3_port: 995 })} className="px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-semibold cursor-pointer">Zoho Mail Free</button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input value={ch.smtp_host || ''} onChange={(e) => updateCh({ smtp_host: e.target.value })} placeholder="SMTP Host (e.g. mail.gurukulgateway.com)" className="px-2.5 py-1.5 rounded border border-slate-300 bg-white" />
                        <input type="number" value={ch.smtp_port || 587} onChange={(e) => updateCh({ smtp_port: Number(e.target.value) || 587 })} placeholder="587" className="px-2.5 py-1.5 rounded border border-slate-300 bg-white" />
                        <input value={ch.smtp_user || ''} onChange={(e) => updateCh({ smtp_user: e.target.value })} placeholder="SMTP / Mailbox Login" className="px-2.5 py-1.5 rounded border border-slate-300 bg-white" />
                        <input type="password" value={ch.smtp_pass_input || ''} onChange={(e) => updateCh({ smtp_pass_input: e.target.value })} placeholder={ch.has_smtp_password ? '•••••••• (saved — blank to keep)' : 'Mailbox / App Password'} className="px-2.5 py-1.5 rounded border border-slate-300 bg-white" />
                        <input value={ch.pop3_host || ''} onChange={(e) => updateCh({ pop3_host: e.target.value })} placeholder="POP3 Host (optional)" className="px-2.5 py-1.5 rounded border border-slate-300 bg-white" />
                        <input type="number" value={ch.pop3_port || 995} onChange={(e) => updateCh({ pop3_port: Number(e.target.value) || 995 })} placeholder="995" className="px-2.5 py-1.5 rounded border border-slate-300 bg-white" />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <button type="button" onClick={() => saveSingleChannel(ch)} disabled={busyChan} className="px-3 py-1.5 rounded-lg bg-[#0d2152] text-white text-xs font-bold cursor-pointer">Save Mailbox</button>
                    <div className="flex items-center gap-1.5">
                      <input type="email" value={channelTestTo[ch.key] || ''} onChange={(e) => setChannelTestTo((p) => ({ ...p, [ch.key]: e.target.value }))} placeholder="test@example.com" className="px-2 py-1 rounded border border-slate-300 text-[11px] w-40" />
                      <button type="button" onClick={() => testSingleChannel(ch.key)} disabled={busyChan} className="px-2.5 py-1 rounded border border-slate-300 text-[11px] font-semibold cursor-pointer">Test Send</button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 text-xs text-slate-700">
            <h3 className="text-sm font-bold text-slate-900">
              Setup Blueprint: Unlimited Custom Mailboxes + Unified Gmail &ldquo;From&rdquo; Dropdown (Zero Hostinger / Brevo / Cloudflare)
            </h3>
            <p><strong>Option A — Zoho Mail Free (5 Mailboxes) or Gmail App Password:</strong> Verify domain via TXT, create <code>boarding@</code> / <code>day@</code> / <code>play@</code> / <code>admissions@</code>, then add each in Gmail &rarr; Settings &rarr; Accounts and Import &rarr; <em>Send mail as</em>.</p>
            <p><strong>Option B — Self-Hosted VPS Mailcow (Unlimited @gurukulgateway.com Mailboxes + 1 GB Quota):</strong> Add DNS <code>A: mail &rarr; &lt;VPS_IP&gt;</code>, <code>MX: mail.gurukulgateway.com</code>, <code>SPF: v=spf1 mx ip4:&lt;VPS_IP&gt; -all</code>, Mailcow DKIM TXT, <code>DMARC: v=DMARC1; p=none; rua=mailto:info@gurukulgateway.com</code>, and rDNS PTR. Set Quota = 1024 MB in Mailcow Admin + enable auto-expunge cron for clean VPS disk usage.</p>
          </div>
        </div>
      ) : activeTab === 'smtp' ? (
        <form onSubmit={handleSaveSmtp} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Global Default Gmail App Password / Zoho / VPS Mailcow &amp; POP3 Setup</h2>
              <p className="text-xs text-slate-500">
                Fallback SMTP &amp; POP3 used by all channels set to Inherit Global SMTP. Zero Hostinger, Brevo, or Cloudflare dependencies.
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                <button type="button" onClick={() => setSmtpForm((p) => ({ ...p, provider_mode: 'gmail', smtp_host: 'smtp.gmail.com', smtp_port: 587, pop3_host: 'pop.gmail.com', pop3_port: 995 }))} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold cursor-pointer">Preset: Free Gmail App Password</button>
                <button type="button" onClick={() => setSmtpForm((p) => ({ ...p, provider_mode: 'smtp', smtp_host: 'mail.gurukulgateway.com', smtp_port: 587, pop3_host: 'mail.gurukulgateway.com', pop3_port: 995 }))} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold cursor-pointer">Preset: VPS Mailcow (mail.gurukulgateway.com)</button>
                <button type="button" onClick={() => setSmtpForm((p) => ({ ...p, provider_mode: 'smtp', smtp_host: 'smtp.zoho.in', smtp_port: 587, pop3_host: 'pop.zoho.in', pop3_port: 995 }))} className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 border border-slate-200 text-[11px] font-semibold cursor-pointer">Preset: Zoho Mail Free</button>
              </div>
            </div>
            <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${providerStatus?.has_smtp_password ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              {providerStatus?.has_smtp_password ? 'App Password Saved' : 'App Password Not Set'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Provider Mode</label>
              <select
                value={smtpForm.provider_mode}
                onChange={(e) => {
                  const m = e.target.value
                  setSmtpForm({
                    ...smtpForm,
                    provider_mode: m,
                    smtp_host: m === 'gmail' ? 'smtp.gmail.com' : smtpForm.smtp_host,
                    smtp_port: m === 'gmail' ? 587 : smtpForm.smtp_port,
                    pop3_host: m === 'gmail' ? 'pop.gmail.com' : smtpForm.pop3_host,
                    pop3_port: m === 'gmail' ? 995 : smtpForm.pop3_port,
                  })
                }}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
              >
                <option value="gmail">Free Gmail (smtp.gmail.com + App Password)</option>
                <option value="smtp">Custom SMTP Server</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">SMTP Host</label>
              <input
                value={smtpForm.smtp_host}
                onChange={(e) => setSmtpForm({ ...smtpForm, smtp_host: e.target.value })}
                placeholder="smtp.gmail.com"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">SMTP Port</label>
              <input
                type="number"
                value={smtpForm.smtp_port}
                onChange={(e) => setSmtpForm({ ...smtpForm, smtp_port: Number(e.target.value) || 587 })}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Gmail Address / SMTP User</label>
              <input
                type="email"
                value={smtpForm.smtp_user}
                onChange={(e) => setSmtpForm({ ...smtpForm, smtp_user: e.target.value })}
                placeholder="youraccount@gmail.com"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Gmail App Password (16 chars)</label>
              <div className="flex gap-1.5">
                <input
                  type={showSmtpPass ? 'text' : 'password'}
                  value={smtpForm.smtp_pass}
                  onChange={(e) => setSmtpForm({ ...smtpForm, smtp_pass: e.target.value })}
                  placeholder={providerStatus?.has_smtp_password ? '•••••••• (saved — leave blank to keep)' : 'Enter 16-char Gmail App Password'}
                  className="flex-1 border border-slate-300 rounded-lg px-2.5 py-2"
                />
                <button
                  type="button"
                  onClick={() => setShowSmtpPass((v) => !v)}
                  className="px-2.5 py-2 rounded-lg border border-slate-300 text-[11px] font-semibold bg-slate-50 cursor-pointer"
                >
                  {showSmtpPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Sender Display Name</label>
              <input
                value={smtpForm.sender_name}
                onChange={(e) => setSmtpForm({ ...smtpForm, sender_name: e.target.value })}
                placeholder="Gurukul Gateway"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">From Email (Business Sender)</label>
              <input
                type="email"
                value={smtpForm.sender_email}
                onChange={(e) => setSmtpForm({ ...smtpForm, sender_email: e.target.value })}
                placeholder="info@gurukulgateway.com"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Default Reply-To Email</label>
              <input
                type="email"
                value={smtpForm.reply_to_email}
                onChange={(e) => setSmtpForm({ ...smtpForm, reply_to_email: e.target.value })}
                placeholder="info@gurukulgateway.com"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">POP3 Host (Live Header Inbox)</label>
              <input
                value={smtpForm.pop3_host}
                onChange={(e) => setSmtpForm({ ...smtpForm, pop3_host: e.target.value })}
                placeholder="pop.gmail.com"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">POP3 Port</label>
              <input
                type="number"
                value={smtpForm.pop3_port}
                onChange={(e) => setSmtpForm({ ...smtpForm, pop3_port: Number(e.target.value) || 995 })}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <button
              type="submit"
              disabled={savingSmtp}
              className="px-4 py-2 rounded-lg bg-[#0d2152] hover:bg-[#16347a] text-white text-xs font-bold cursor-pointer"
            >
              {savingSmtp ? 'Saving...' : 'Save Gmail / SMTP Settings'}
            </button>
            <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
              <input
                type="email"
                value={quickTestEmail}
                onChange={(e) => setQuickTestEmail(e.target.value)}
                placeholder="Recipient for quick SMTP test..."
                className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-64"
              />
              <button
                type="button"
                disabled={testingQuickSmtp}
                onClick={handleQuickSmtpTest}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                {testingQuickSmtp ? 'Sending...' : 'Send Quick Test Email'}
              </button>
            </div>
          </div>
        </form>
      ) : activeTab === 'inbox' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={handleDirectSend} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Direct Compose / Reply as {channels.find((c) => c.key === directMail.channel)?.effective_sender_email || smtpForm.sender_email || 'info@gurukulgateway.com'}
                </h2>
                <p className="text-[11px] text-slate-500">Choose a counselling mailbox or Global default; zero DB message body storage.</p>
              </div>
              <select
                value={directMail.channel}
                onChange={(e) => setDirectMail({ ...directMail, channel: e.target.value })}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
              >
                <option value="">Global ({smtpForm.sender_email || 'info@gurukulgateway.com'})</option>
                {channels.map((c) => (
                  <option key={c.key} value={c.key}>{c.label} ({c.effective_sender_email || 'inherited'})</option>
                ))}
              </select>
            </div>
            <input type="email" required value={directMail.to_email} onChange={(e) => setDirectMail({ ...directMail, to_email: e.target.value })} placeholder="Recipient email (e.g. parent@example.com)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input required value={directMail.subject} onChange={(e) => setDirectMail({ ...directMail, subject: e.target.value })} placeholder="Subject line" className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              <input type="email" value={directMail.reply_to} onChange={(e) => setDirectMail({ ...directMail, reply_to: e.target.value })} placeholder={`Reply-To (${smtpForm.reply_to_email || 'info@gurukulgateway.com'})`} className="border border-slate-300 rounded-lg px-3 py-2 text-xs" />
            </div>
            <textarea rows={6} required value={directMail.message} onChange={(e) => setDirectMail({ ...directMail, message: e.target.value })} placeholder="Type your reply..." className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#0d2152] text-white text-xs font-bold cursor-pointer">
              Send as {channels.find((c) => c.key === directMail.channel)?.effective_sender_email || smtpForm.sender_email || 'info@gurukulgateway.com'}
            </button>
          </form>
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Live POP3 Header Inbox (Zero DB Storage)</h2>
                <p className="text-[11px] text-slate-500">Reads latest 15 message headers on demand from selected channel.</p>
              </div>
              <div className="flex items-center gap-1.5">
                <select
                  value={inboxChannel}
                  onChange={(e) => {
                    const nextCh = e.target.value
                    setInboxChannel(nextCh)
                    void loadInboxPreview(nextCh)
                  }}
                  className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="">Global POP3</option>
                  {channels.filter((c) => c.smtp_mode === 'custom').map((c) => (
                    <option key={c.key} value={c.key}>{c.label}</option>
                  ))}
                </select>
                <button type="button" onClick={() => void loadInboxPreview(inboxChannel)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer">Refresh Inbox</button>
              </div>
            </div>
            {inboxData?.hint && <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-900">{inboxData.hint}</div>}
            <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
              {(inboxData?.messages || []).map((m: any) => (
                <div key={m.id} className="py-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{m.subject}</div>
                    <div className="text-[11px] text-slate-600 truncate">From: {m.from}</div>
                    <div className="text-[10px] text-slate-400">{m.date}</div>
                  </div>
                  {m.from_email && (
                    <button type="button" onClick={() => setDirectMail((prev) => ({ ...prev, to_email: m.from_email, subject: m.subject?.startsWith('Re:') ? m.subject : `Re: ${m.subject || ''}`, reply_to: smtpForm.sender_email || 'info@gurukulgateway.com', message: '' }))} className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 text-[11px] font-semibold cursor-pointer">Reply</button>
                  )}
                </div>
              ))}
              {(!inboxData?.messages || inboxData.messages.length === 0) && (
                <div className="py-8 text-center text-xs text-slate-400">Incoming emails forwarded from your registrar arrive directly in your Gmail inbox with zero database bloat.</div>
              )}
            </div>
          </div>
        </div>
      ) : activeTab === 'infra' ? (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Live DNS (MX / SPF / DKIM / DMARC) &amp; SMTP Checker</h2>
                <p className="text-[11px] text-slate-500">Checks domain email auth records for Pure Gmail + Registrar Forwarding (no Brevo/Cloudflare/Hostinger).</p>
              </div>
              <div className="flex items-center gap-2">
                <input value={dnsDomain} onChange={(e) => setDnsDomain(e.target.value)} className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-48" />
                <button type="button" onClick={() => void loadDnsHealth(dnsDomain)} className="px-3 py-1.5 rounded-lg bg-[#0d2152] text-white text-xs font-semibold cursor-pointer">Verify DNS</button>
              </div>
            </div>
            {dnsHealth?.checks && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { label: 'MX Routing', ok: dnsHealth.checks.mx?.ok, rec: (dnsHealth.checks.mx?.records || [])[0] || 'Missing MX' },
                  { label: 'SPF (TXT)', ok: dnsHealth.checks.spf?.ok, rec: (dnsHealth.checks.spf?.records || [])[0] || 'Missing v=spf1' },
                  { label: 'DKIM Signing', ok: dnsHealth.checks.dkim?.ok, rec: dnsHealth.checks.dkim?.selectors?.[0]?.selector ? `Selector: ${dnsHealth.checks.dkim.selectors[0].selector}` : 'Optional with Gmail SMTP' },
                  { label: 'DMARC Policy', ok: dnsHealth.checks.dmarc?.ok, rec: (dnsHealth.checks.dmarc?.records || [])[0] || 'Missing _dmarc record' },
                ].map((c) => (
                  <div key={c.label} className={`p-3 rounded-xl border ${c.ok ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{c.label}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] text-white ${c.ok ? 'bg-emerald-600' : 'bg-amber-600'}`}>{c.ok ? 'PASS' : 'INFO'}</span>
                    </div>
                    <p className="mt-1 text-[11px] font-mono break-all text-slate-700">{c.rec}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Application PostgreSQL Retention &amp; Time-to-Time Cleanup</h2>
                <p className="text-[11px] text-slate-500">Purges stale EmailSendLog &amp; completed Broadcast rows; preserves schools, leads, users &amp; templates.</p>
              </div>
              <button type="button" onClick={() => void handleDbCleanupAction(true)} className="px-3.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer">Clean Up Old DB Logs Now</button>
            </div>
            {dbCleanup?.counts && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  ['Email Send Logs', dbCleanup.counts.email_send_logs, dbCleanup.stale?.email_send_logs],
                  ['Broadcast Recipients', dbCleanup.counts.broadcast_recipients, dbCleanup.stale?.broadcast_recipients],
                  ['Broadcast Campaigns', dbCleanup.counts.broadcast_campaigns, dbCleanup.stale?.broadcast_campaigns],
                  ['Audit Logs', dbCleanup.counts.audit_logs, dbCleanup.stale?.audit_logs],
                ].map(([lbl, tot, stale]) => (
                  <div key={String(lbl)} className="p-3 rounded-lg border border-slate-200">
                    <div className="text-[10px] text-slate-500 font-semibold">{lbl}</div>
                    <div className="text-base font-extrabold text-slate-900">{tot ?? 0}</div>
                    <div className="text-[10px] text-amber-700 font-semibold">{stale ?? 0} stale ready</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'logs' ? (
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Email Send Logs &amp; Dispatch History ({logs.length})</h2>
              <p className="text-[11px] text-slate-500">Export full dispatch logs in Excel, CSV, JSON, or PDF format.</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const headers = ['Time', 'Template', 'Key', 'Recipient', 'Subject', 'Status', 'Provider', 'Test', 'Sent By', 'Error']
                  const rows = logs.map((l) => [new Date(l.created_at).toLocaleString('en-IN'), l.template_name, l.template_key, l.to_email, l.subject, l.status, l.provider, l.is_test ? 'Yes' : 'No', l.sent_by_email, l.error])
                  exportRowsAsExcel(`email-send-logs-${new Date().toISOString().slice(0, 10)}`, headers, rows)
                }}
                className="px-2.5 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold cursor-pointer hover:bg-emerald-100"
              >
                Excel
              </button>
              <button
                type="button"
                onClick={() => {
                  const headers = ['Time', 'Template', 'Key', 'Recipient', 'Subject', 'Status', 'Provider', 'Test', 'Sent By', 'Error']
                  const rows = logs.map((l) => [new Date(l.created_at).toLocaleString('en-IN'), l.template_name, l.template_key, l.to_email, l.subject, l.status, l.provider, l.is_test ? 'Yes' : 'No', l.sent_by_email, l.error])
                  exportRowsAsCsv(`email-send-logs-${new Date().toISOString().slice(0, 10)}`, headers, rows)
                }}
                className="px-2.5 py-1 rounded border border-blue-300 bg-blue-50 text-blue-800 text-xs font-semibold cursor-pointer hover:bg-blue-100"
              >
                CSV
              </button>
              <button
                type="button"
                onClick={() => exportRowsAsJson(`email-send-logs-${new Date().toISOString().slice(0, 10)}`, logs)}
                className="px-2.5 py-1 rounded border border-violet-300 bg-violet-50 text-violet-800 text-xs font-semibold cursor-pointer hover:bg-violet-100"
              >
                JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  const headers = ['Time', 'Template', 'Recipient', 'Subject', 'Status', 'Provider']
                  const rows = logs.map((l) => [new Date(l.created_at).toLocaleString('en-IN'), l.template_name || l.template_key, l.to_email, l.subject, l.status, l.provider])
                  exportRowsAsPdf('Gurukul Gateway — Email Send Logs', headers, rows)
                }}
                className="px-2.5 py-1 rounded border border-rose-300 bg-rose-50 text-rose-800 text-xs font-semibold cursor-pointer hover:bg-rose-100"
              >
                PDF
              </button>
              <button type="button" onClick={() => setActiveTab('edit')} className="px-3 py-1 rounded bg-slate-900 text-white text-xs cursor-pointer">
                Back to Editor
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'sent', 'failed', 'not_configured', 'skipped_disabled', 'disabled_global'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setLogStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  logStatusFilter === st ? 'bg-[#0d2152] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'all' ? `All (${logs.length})` : st}
              </button>
            ))}
            <input
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Search recipient, template, error..."
              className="ml-auto border border-slate-300 rounded-lg px-2.5 py-1 text-xs w-64"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3">Time</th>
                  <th className="py-2 px-3">Template</th>
                  <th className="py-2 px-3">Recipient</th>
                  <th className="py-2 px-3">Subject</th>
                  <th className="py-2 px-3">Status &amp; Provider</th>
                  <th className="py-2 px-3">Delivery Details / Error</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs
                  .filter((l) => logStatusFilter === 'all' || l.status === logStatusFilter)
                  .filter((l) => {
                    const q = logSearch.trim().toLowerCase()
                    if (!q) return true
                    return `${l.to_email} ${l.template_name} ${l.template_key} ${l.subject} ${l.error || ''}`.toLowerCase().includes(q)
                  })
                  .map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 px-3 text-slate-500 whitespace-nowrap">{new Date(l.created_at).toLocaleString('en-IN')}</td>
                    <td className="py-2 px-3 font-semibold">{l.template_name || l.template_key} {l.is_test && <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[10px]">TEST</span>}</td>
                    <td className="py-2 px-3">{l.to_email}</td>
                    <td className="py-2 px-3 max-w-xs truncate">{l.subject}</td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${l.status === 'sent' ? 'bg-emerald-100 text-emerald-800' : l.status.startsWith('skipped') || l.status === 'disabled_global' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                        {l.status}
                      </span>
                      <span className="ml-1.5 text-[10px] text-slate-400">{l.provider}</span>
                    </td>
                    <td className="py-2 px-3 text-[11px] text-rose-700 max-w-xs truncate" title={l.error || ''}>
                      {l.error || (l.status === 'sent' ? 'Delivered' : '—')}
                    </td>
                    <td className="py-2 px-3 text-right">
                      {l.status !== 'sent' && (
                        <button
                          type="button"
                          disabled={retryingLogId === l.id}
                          onClick={() => handleRetryLog(l.id)}
                          className="px-2.5 py-1 rounded border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {retryingLogId === l.id ? 'Retrying...' : '↻ Retry'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr><td colSpan={7} className="py-8 text-center text-slate-400">No send logs yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-3 space-y-3 h-fit">
            <div className="flex flex-wrap gap-1">
              {([
                ['all', 'All Folders'],
                ['students', 'Students & Parents'],
                ['owners', 'School Profile Owners'],
                ['admin', 'Super Admin & Security'],
                ['custom', 'Custom Templates'],
              ] as const).map(([fId, fLbl]) => (
                <button
                  key={fId}
                  type="button"
                  onClick={() => setAudienceFolder(fId)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${audienceFolder === fId ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                >
                  {fLbl}
                </button>
              ))}
            </div>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search templates..."
              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
            />
            <div className="flex flex-wrap gap-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer ${categoryFilter === cat ? 'bg-[#0d2152] text-white' : 'bg-slate-100 text-slate-600'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-200">
              <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filteredTemplates.length > 0 && filteredTemplates.every((t) => selectedIds.includes(t.id))}
                  onChange={(e) => setSelectedIds(e.target.checked ? filteredTemplates.map((t) => t.id) : [])}
                />
                Select All ({selectedIds.length})
              </label>
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  <button type="button" onClick={() => handleBulkTemplateAction('activate')} className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold cursor-pointer">Activate</button>
                  <button type="button" onClick={() => handleBulkTemplateAction('draft')} className="px-2 py-0.5 rounded bg-amber-500 text-white text-[10px] font-semibold cursor-pointer">Draft</button>
                  <button type="button" onClick={() => handleBulkTemplateAction('archive')} className="px-2 py-0.5 rounded bg-slate-600 text-white text-[10px] font-semibold cursor-pointer">Archive</button>
                  <button type="button" onClick={() => handleBulkTemplateAction('delete')} className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold cursor-pointer">Delete</button>
                  <select value={bulkCat} onChange={(e) => setBulkCat(e.target.value)} className="border rounded px-1 py-0.5 text-[10px] bg-white">
                    {TEMPLATE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <button type="button" onClick={() => handleBulkTemplateAction('set_category')} className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-semibold cursor-pointer">Move</button>
                </div>
              )}
            </div>
            <div className="space-y-1.5 max-h-[500px] overflow-y-auto">
              {loading && <div className="text-xs text-slate-400 p-2">Loading...</div>}
              {filteredTemplates.map((t) => (
                <div
                  key={t.id}
                  onClick={() => selectTemplate(t)}
                  className={`w-full text-left p-2.5 rounded-lg border cursor-pointer flex items-start gap-2 ${t.id === selectedId ? 'bg-blue-50 border-blue-400' : 'bg-white border-slate-200 hover:bg-slate-50'}`}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(t.id)}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setSelectedIds((prev) => e.target.checked ? [...prev, t.id] : prev.filter((id) => id !== t.id))}
                    className="mt-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">{t.locked ? '🔒 ' : ''}{t.name}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          void handleQuickToggleTemplate(t)
                        }}
                        title="Click to enable or disable this email notification"
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer ${
                          t.enabled !== false && t.status === 'active' ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200' : 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                        }`}
                      >
                        {t.enabled !== false && t.status === 'active' ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <div className="flex justify-between mt-1 text-[10px] text-slate-500">
                      <span className="font-mono truncate">{t.category} · {t.key}</span>
                      <span>{t.send_to} · v{t.version}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
            {!selected ? (
              <div className="py-12 text-center text-xs text-slate-400">Select a template.</div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                      Name <span className="font-mono lowercase text-slate-400">({key})</span>
                    </label>
                    <input value={name} onChange={(e) => setName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Category</label>
                    <input list="gg-tpl-cats" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Promotional, Counseling..." className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                    <datalist id="gg-tpl-cats">
                      {TEMPLATE_CATEGORIES.map((c) => <option key={c} value={c} />)}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Send To</label>
                    <select value={sendTo} onChange={(e) => setSendTo(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
                      <option value="Parent">Parent</option>
                      <option value="Student">Student</option>
                      <option value="Owner">School Profile Owner</option>
                      <option value="College owner">School Profile Owner (Primary)</option>
                      <option value="Super Admin">Super Admin</option>
                      <option value="Lead">Lead</option>
                      <option value="Anyone">Anyone</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Status &amp; Width</label>
                    <div className="flex gap-1">
                      <select value={statusVal} onChange={(e) => setStatusVal(e.target.value as 'active' | 'draft' | 'archived')} className="w-1/2 border border-slate-300 rounded-lg px-2 py-1.5 text-xs">
                        <option value="active">Active</option>
                        <option value="draft">Draft</option>
                        <option value="archived">Archived</option>
                      </select>
                      <select value={width} onChange={(e) => setWidth(e.target.value as '100%' | '720px' | '600px' | '480px')} className="w-1/2 border border-slate-300 rounded-lg px-2 py-1.5 text-xs">
                        <option value="100%">100%</option>
                        <option value="720px">720px</option>
                        <option value="600px">600px</option>
                        <option value="480px">480px</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Subject Line</label>
                  <input
                    ref={subjectRef}
                    onFocus={() => setFocusedTarget('subject')}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium"
                  />
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">Insert Variable (into {focusedTarget}):</div>
                  <div className="flex flex-wrap gap-1.5">
                    {VARIABLE_CHIPS.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => insertVariable(v)}
                        className="px-2 py-0.5 rounded bg-white border border-blue-200 text-blue-700 text-[11px] font-mono cursor-pointer"
                      >
                        {`{{${v}}}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex flex-wrap gap-1">
                    {(['edit', 'html', 'text', 'preview', 'campaign', 'history'] as const).map((tb) => (
                      <button
                        key={tb}
                        type="button"
                        onClick={() => setActiveTab(tb)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer ${activeTab === tb ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
                      >
                        {tb === 'text' ? 'Plain text' : tb === 'campaign' ? 'Bulk Campaign' : tb === 'history' ? `History (${selected.versions?.length || 0})` : tb}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selected.versions?.length > 0 && (
                      <select
                        value=""
                        onChange={(e) => {
                          const ver = selected.versions[Number(e.target.value)]
                          if (ver) {
                            setSubject(ver.subject)
                            setBodyHtml(ver.body_html)
                            if (editorRef.current) editorRef.current.innerHTML = ver.body_html
                          }
                        }}
                        className="border border-slate-300 rounded px-2 py-1 text-[11px]"
                      >
                        <option value="">History (v{selected.version})</option>
                        {selected.versions.map((v, i) => (
                          <option key={i} value={i}>v{v.version} · {new Date(v.saved_at).toLocaleDateString('en-IN')}</option>
                        ))}
                      </select>
                    )}
                    <button type="button" onClick={handleDuplicate} className="px-2.5 py-1 rounded border border-slate-300 text-xs cursor-pointer">Duplicate</button>
                    <button type="button" onClick={handleArchiveToggle} className="px-2.5 py-1 rounded border border-slate-300 text-xs cursor-pointer">{selected.status === 'archived' ? 'Restore' : 'Archive'}</button>
                    <label className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={tplEnabled} onChange={(e) => setTplEnabled(e.target.checked)} />
                      Enabled
                    </label>
                    <label className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input type="checkbox" checked={ccSuperAdmin} onChange={(e) => setCcSuperAdmin(e.target.checked)} />
                      CC Super Admin
                    </label>
                    {!selected.locked && (
                      confirmDeleteId === selected.id ? (
                        <span className="inline-flex items-center gap-1 bg-rose-50 border border-rose-300 rounded px-2 py-0.5 text-[11px]">
                          <strong className="text-rose-800">Delete?</strong>
                          <button type="button" onClick={handleDelete} className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-bold cursor-pointer">Yes</button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)} className="px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-700 cursor-pointer">No</button>
                        </span>
                      ) : (
                        <button type="button" onClick={handleDelete} className="px-2.5 py-1 rounded border border-rose-200 text-rose-600 text-xs cursor-pointer">Delete</button>
                      )
                    )}
                    <button type="button" disabled={saving} onClick={handleSave} className="px-3 py-1 rounded-lg bg-[#0d2152] text-white text-xs font-semibold cursor-pointer">
                      {saving ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>

                {activeTab === 'edit' && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                      <select onChange={(e) => { if (e.target.value) exec('formatBlock', e.target.value); e.target.value = '' }} className="border rounded px-1.5 py-1 text-[11px]">
                        <option value="">Block</option>
                        <option value="P">Paragraph</option>
                        <option value="H1">H1</option><option value="H2">H2</option><option value="H3">H3</option>
                        <option value="H4">H4</option><option value="H5">H5</option><option value="H6">H6</option>
                        <option value="BLOCKQUOTE">Quote</option>
                      </select>
                      <button type="button" onClick={() => exec('bold')} className="px-2 py-1 rounded hover:bg-slate-200 font-bold cursor-pointer">B</button>
                      <button type="button" onClick={() => exec('italic')} className="px-2 py-1 rounded hover:bg-slate-200 italic cursor-pointer">I</button>
                      <button type="button" onClick={() => exec('underline')} className="px-2 py-1 rounded hover:bg-slate-200 underline cursor-pointer">U</button>
                      <button type="button" onClick={() => exec('strikeThrough')} className="px-2 py-1 rounded hover:bg-slate-200 line-through cursor-pointer">S</button>
                      <input type="color" title="Text Color" onChange={(e) => exec('foreColor', e.target.value)} className="w-6 h-6 cursor-pointer" />
                      <input type="color" title="Highlight" defaultValue="#fef08a" onChange={(e) => exec('hiliteColor', e.target.value)} className="w-6 h-6 cursor-pointer" />
                      <button type="button" onClick={() => exec('justifyLeft')} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">Left</button>
                      <button type="button" onClick={() => exec('justifyCenter')} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">Center</button>
                      <button type="button" onClick={() => exec('justifyRight')} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">Right</button>
                      <button type="button" onClick={() => exec('insertUnorderedList')} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">• List</button>
                      <button type="button" onClick={() => exec('insertOrderedList')} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">1. List</button>
                      <button type="button" onClick={() => { const u = window.prompt('Link URL:'); if (u) exec('createLink', u) }} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">Link</button>
                      <button type="button" onClick={() => { const u = window.prompt('Image URL:'); if (u) exec('insertHTML', `<img src="${u}" style="max-width:100%;border-radius:8px;" />`) }} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">Img</button>
                      <button type="button" onClick={insertCtaButton} className="px-2 py-1 rounded hover:bg-slate-200 font-semibold cursor-pointer">+ CTA</button>
                      <button type="button" onClick={() => exec('insertHorizontalRule')} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">—</button>
                      <button type="button" onClick={() => exec('undo')} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">Undo</button>
                      <button type="button" onClick={() => exec('redo')} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">Redo</button>
                      <button type="button" onClick={() => exec('removeFormat')} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">Clear</button>
                    </div>
                    <div className="bg-slate-100 p-4 rounded-xl">
                      <div
                        ref={editorRef}
                        contentEditable
                        suppressContentEditableWarning
                        onFocus={() => setFocusedTarget('body')}
                        onInput={(e) => setBodyHtml(e.currentTarget.innerHTML)}
                        style={{ maxWidth: width }}
                        className="mx-auto bg-white border border-slate-200 rounded-xl p-6 min-h-[260px] text-sm outline-none"
                      />
                    </div>
                  </div>
                )}

                {activeTab === 'html' && (
                  <div className="space-y-2">
                    <button type="button" onClick={() => { navigator.clipboard.writeText(fullWrappedHtml); setCopiedType('html'); setTimeout(() => setCopiedType(null), 1500) }} className="px-3 py-1 rounded bg-slate-900 text-white text-xs cursor-pointer">
                      {copiedType === 'html' ? 'Copied!' : 'Copy Email HTML'}
                    </button>
                    <pre className="p-3 bg-slate-900 text-emerald-300 rounded-xl text-[11px] overflow-x-auto max-h-[340px]">{fullWrappedHtml}</pre>
                  </div>
                )}

                {activeTab === 'text' && (
                  <div className="space-y-2">
                    <button type="button" onClick={() => { navigator.clipboard.writeText(autoPlainText); setCopiedType('text'); setTimeout(() => setCopiedType(null), 1500) }} className="px-3 py-1 rounded bg-slate-900 text-white text-xs cursor-pointer">
                      {copiedType === 'text' ? 'Copied!' : 'Copy Plain Text'}
                    </button>
                    <textarea readOnly rows={11} value={autoPlainText} className="w-full p-3 bg-slate-50 border rounded-xl text-xs font-mono" />
                  </div>
                )}

                {activeTab === 'preview' && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border">
                      <div className="text-xs"><strong>Subject:</strong> {fillVariables(subject)}</div>
                      <div className="flex gap-1">
                        <button type="button" onClick={() => setPreviewMode('desktop')} className={`px-2.5 py-1 rounded text-xs cursor-pointer ${previewMode === 'desktop' ? 'bg-slate-900 text-white' : 'bg-white border'}`}>Desktop</button>
                        <button type="button" onClick={() => setPreviewMode('mobile')} className={`px-2.5 py-1 rounded text-xs cursor-pointer ${previewMode === 'mobile' ? 'bg-slate-900 text-white' : 'bg-white border'}`}>Mobile</button>
                      </div>
                    </div>
                    <div className="bg-slate-200 p-4 rounded-xl flex justify-center">
                      <div style={{ width: previewMode === 'mobile' ? '375px' : '100%' }} dangerouslySetInnerHTML={{ __html: previewHtml }} />
                    </div>
                  </div>
                )}

                {activeTab === 'campaign' && (
                  <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">Bulk Email Campaign — Filter by State, City, Locality &amp; Category</h4>
                      <p className="text-[11px] text-slate-500">Target Parents, School Profile Owners, Enquiry Leads, BDM Leads, or Schools using live database filters.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                      <select value={campAudience} onChange={(e) => setCampAudience(e.target.value as any)} className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
                        <option value="all">All Audiences</option>
                        <option value="parents">Parents / Students</option>
                        <option value="leads">Parent Enquiries</option>
                        <option value="owners">School Profile Owners</option>
                        <option value="schools">All Schools</option>
                        <option value="bdm">BDM Leads</option>
                      </select>
                      <select value={campCategory} onChange={(e) => setCampCategory(e.target.value)} className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs">
                        <option value="all">All Categories</option>
                        <option value="Boarding School">Boarding School</option>
                        <option value="Day School">Day School</option>
                        <option value="Play School">Play School</option>
                      </select>
                      <input value={campState} onChange={(e) => setCampState(e.target.value)} placeholder="State (e.g. Uttarakhand)" className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                      <input value={campCity} onChange={(e) => setCampCity(e.target.value)} placeholder="City (e.g. Dehradun)" className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                      <input value={campLocality} onChange={(e) => setCampLocality(e.target.value)} placeholder="Locality / Area" className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={handlePreviewAudience} className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold cursor-pointer">
                        Preview Matching Recipients
                      </button>
                      <button type="button" disabled={campSending} onClick={handleBulkCampaignSend} className="px-4 py-1.5 rounded-lg bg-[#0d2152] text-white text-xs font-semibold cursor-pointer disabled:opacity-50">
                        {campSending ? 'Dispatching...' : `Send Bulk Email (${campPreview ? campPreview.total : 'Matched'})`}
                      </button>
                    </div>
                    {campPreview && (
                      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
                        <div className="text-xs font-bold text-slate-800">Matched Recipients: {campPreview.total}</div>
                        <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-[11px]">
                          {campPreview.sample.map((r, idx) => (
                            <div key={idx} className="py-1.5 flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-800">{r.name} ({r.email})</span>
                              <span className="text-slate-500">{[r.role, r.category, r.city, r.state, r.locality].filter(Boolean).join(' · ')}</span>
                            </div>
                          ))}
                          {campPreview.sample.length === 0 && <div className="text-slate-400 py-3 text-center">No matching emails found for these filters.</div>}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'history' && (
                  <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Template Version History — {selected.name} (Current v{selected.version})</h4>
                        <p className="text-[11px] text-slate-500">Restore any previous revision into the editor or download version history.</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const vers = selected.versions || []
                            const headers = ['Version', 'Saved At', 'Saved By', 'Subject', 'Width']
                            const rows = vers.map((v) => [`v${v.version}`, new Date(v.saved_at).toLocaleString('en-IN'), v.saved_by || 'Super Admin', v.subject, v.width])
                            exportRowsAsExcel(`${selected.key}-history`, headers, rows)
                          }}
                          className="px-2.5 py-1 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 text-[11px] font-semibold cursor-pointer"
                        >
                          Excel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const vers = selected.versions || []
                            const headers = ['Version', 'Saved At', 'Saved By', 'Subject', 'Width']
                            const rows = vers.map((v) => [`v${v.version}`, new Date(v.saved_at).toLocaleString('en-IN'), v.saved_by || 'Super Admin', v.subject, v.width])
                            exportRowsAsCsv(`${selected.key}-history`, headers, rows)
                          }}
                          className="px-2.5 py-1 rounded border border-blue-300 bg-blue-50 text-blue-800 text-[11px] font-semibold cursor-pointer"
                        >
                          CSV
                        </button>
                        <button
                          type="button"
                          onClick={() => exportRowsAsJson(`${selected.key}-history`, selected.versions || [])}
                          className="px-2.5 py-1 rounded border border-violet-300 bg-violet-50 text-violet-800 text-[11px] font-semibold cursor-pointer"
                        >
                          JSON
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const vers = selected.versions || []
                            const headers = ['Version', 'Saved At', 'Saved By', 'Subject', 'Width']
                            const rows = vers.map((v) => [`v${v.version}`, new Date(v.saved_at).toLocaleString('en-IN'), v.saved_by || 'Super Admin', v.subject, v.width])
                            exportRowsAsPdf(`Template History — ${selected.name}`, headers, rows)
                          }}
                          className="px-2.5 py-1 rounded border border-rose-300 bg-rose-50 text-rose-800 text-[11px] font-semibold cursor-pointer"
                        >
                          PDF
                        </button>
                      </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="py-2 px-3">Version</th>
                            <th className="py-2 px-3">Saved At</th>
                            <th className="py-2 px-3">Saved By</th>
                            <th className="py-2 px-3">Subject</th>
                            <th className="py-2 px-3">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(selected.versions || []).map((v, idx) => (
                            <tr key={idx}>
                              <td className="py-2 px-3 font-bold">v{v.version}</td>
                              <td className="py-2 px-3 text-slate-500 whitespace-nowrap">{new Date(v.saved_at).toLocaleString('en-IN')}</td>
                              <td className="py-2 px-3 text-slate-600">{v.saved_by || 'Super Admin'}</td>
                              <td className="py-2 px-3 max-w-xs truncate">{v.subject}</td>
                              <td className="py-2 px-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSubject(v.subject)
                                    setBodyHtml(v.body_html)
                                    if (editorRef.current) editorRef.current.innerHTML = v.body_html
                                    setActiveTab('edit')
                                    setNotice({ ok: true, msg: `Loaded v${v.version} into editor. Click Save to apply.` })
                                  }}
                                  className="px-2.5 py-1 rounded border border-blue-300 bg-blue-50 text-blue-700 text-[11px] font-semibold cursor-pointer hover:bg-blue-100"
                                >
                                  Restore
                                </button>
                              </td>
                            </tr>
                          ))}
                          {(!selected.versions || selected.versions.length === 0) && (
                            <tr><td colSpan={5} className="py-6 text-center text-slate-400">No previous versions saved yet. Edit and save this template to record history.</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2">
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="Send test email to..."
                    className="flex-1 min-w-[220px] border border-slate-300 rounded-lg px-3 py-1.5 text-xs"
                  />
                  <button type="button" disabled={testing} onClick={handleTestSend} className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold cursor-pointer">
                    {testing ? 'Sending...' : 'Send Test Email'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white rounded-2xl max-w-md w-full p-5 space-y-3">
            <h3 className="text-sm font-bold">New Email Template</h3>
            <input required value={newForm.name} onChange={(e) => setNewForm({ ...newForm, name: e.target.value })} placeholder="Template Name" className="w-full border rounded-lg px-3 py-2 text-xs" />
            <input value={newForm.key} onChange={(e) => setNewForm({ ...newForm, key: e.target.value })} placeholder="Key slug (optional)" className="w-full border rounded-lg px-3 py-2 text-xs font-mono" />
            <div className="grid grid-cols-2 gap-2">
              <input list="gg-new-tpl-cats" value={newForm.category} onChange={(e) => setNewForm({ ...newForm, category: e.target.value })} placeholder="Category (Promotional, Counseling...)" className="border rounded-lg px-3 py-2 text-xs" />
              <datalist id="gg-new-tpl-cats">
                {TEMPLATE_CATEGORIES.map((c) => <option key={c} value={c} />)}
              </datalist>
              <select value={newForm.send_to} onChange={(e) => setNewForm({ ...newForm, send_to: e.target.value })} className="border rounded-lg px-3 py-2 text-xs">
                <option value="Anyone">Anyone</option>
                <option value="Student">Student</option>
                <option value="College owner">School Profile Owner</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <input value={newForm.subject} onChange={(e) => setNewForm({ ...newForm, subject: e.target.value })} placeholder="Subject line" className="w-full border rounded-lg px-3 py-2 text-xs" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreateModal(false)} className="px-3 py-1.5 rounded border text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded bg-[#0d2152] text-white text-xs font-semibold cursor-pointer">Create</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
