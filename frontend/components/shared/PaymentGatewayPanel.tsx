'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { api } from '@/lib/admin-api'

export function PaymentGatewayPanel({ title = 'Payment Gateway Management' }: { title?: string }) {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [provider, setProvider] = useState('razorpay')
  const [displayName, setDisplayName] = useState('Razorpay Live / Sandbox')
  const [keyId, setKeyId] = useState('')
  const [keySecret, setKeySecret] = useState('')
  const [salt, setSalt] = useState('')
  const [beneficiaryName, setBeneficiaryName] = useState('GurukulGateway')
  const [upiId, setUpiId] = useState('')
  const [isSandbox, setIsSandbox] = useState(true)
  const [checkoutMode, setCheckoutMode] = useState<'single' | 'multi'>('multi')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const [res, modeRes] = await Promise.all([
        api<{ data: { items: any[] } }>('/payment-gateways'),
        api<{ data?: { checkout_mode?: string } }>('/payment-gateways/checkout-mode').catch(() => ({ data: { checkout_mode: 'multi' } })),
      ])
      setItems(res?.data?.items || [])
      if (modeRes?.data?.checkout_mode) {
        setCheckoutMode(modeRes.data.checkout_mode === 'single' ? 'single' : 'multi')
      }
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMsg('')
    setErr('')
    try {
      await api('/payment-gateways', 'POST', {
        provider,
        display_name: displayName,
        key_id: keyId,
        key_secret: keySecret,
        salt,
        beneficiary_name: beneficiaryName,
        upi_id: upiId,
        is_sandbox: isSandbox,
        is_active: true,
      })
      setMsg('Payment gateway configured & validated.')
      setKeyId('')
      setKeySecret('')
      setSalt('')
      setUpiId('')
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Validation failed.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (gw: any) => {
    setMsg('')
    setErr('')
    try {
      const res = await api<{ data: any }>(`/payment-gateways/${gw.id}/toggle`, 'POST', {})
      setMsg(`${gw.display_name} is now ${res?.data?.is_active ? 'Active' : 'Inactive'}.`)
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Could not toggle gateway.')
    }
  }

  const handleValidate = async (gw: any) => {
    setMsg('')
    setErr('')
    try {
      const res = await api<{ data: any }>(`/payment-gateways/${gw.id}/validate`, 'POST', {})
      setMsg(res?.data?.message || 'Gateway validated.')
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Gateway validation failed.')
      await load()
    }
  }

  const handleSetDefault = async (gw: any) => {
    setMsg('')
    setErr('')
    try {
      await api(`/payment-gateways/${gw.id}/set-default`, 'POST', {})
      setMsg(`${gw.display_name} set as Platform Default.`)
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Could not set default gateway.')
    }
  }

  const handleCheckoutMode = async (mode: 'single' | 'multi') => {
    setCheckoutMode(mode)
    try {
      await api('/payment-gateways/checkout-mode', 'POST', { checkout_mode: mode })
      setMsg(`Checkout mode switched to ${mode === 'single' ? 'Single Default Gateway' : 'Multi-Gateway Picker'}.`)
    } catch (e: any) {
      setErr(e?.message || 'Could not update checkout mode.')
    }
  }

  const handleDelete = async (gw: any) => {
    if (!confirm(`Delete payment gateway "${gw.display_name}"?`)) return
    try {
      await api(`/payment-gateways/${gw.id}`, 'DELETE')
      setMsg('Gateway deleted.')
      await load()
    } catch (e: any) {
      setErr(e?.message || 'Could not delete gateway.')
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <span>💳</span> {title}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure Razorpay, Instamojo (with Private Salt), PayU (with Salt), Cashfree, Stripe, or UPI QR and choose your active checkout mode.
          </p>
        </div>
        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1 border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => void handleCheckoutMode('multi')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition ${
              checkoutMode === 'multi' ? 'bg-[#1b1f7a] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Multi-Gateway Options
          </button>
          <button
            type="button"
            onClick={() => void handleCheckoutMode('single')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition ${
              checkoutMode === 'single' ? 'bg-[#1b1f7a] text-white' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Single Default Only
          </button>
        </div>
      </div>

      {msg && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <span>✓</span> {msg}
        </div>
      )}
      {err && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          <span>⚠</span> {err}
        </div>
      )}

      <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Provider</label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
          >
            <option value="razorpay">Razorpay</option>
            <option value="instamojo">Instamojo (API + Auth + Salt)</option>
            <option value="payu">PayU (Merchant Key + Salt)</option>
            <option value="cashfree">Cashfree</option>
            <option value="stripe">Stripe</option>
            <option value="upi">UPI / Direct QR</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Display Name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
            required
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Beneficiary / Payee Name</label>
          <input
            type="text"
            value={beneficiaryName}
            onChange={(e) => setBeneficiaryName(e.target.value)}
            placeholder="GurukulGateway"
            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
          />
        </div>
        {provider === 'upi' || provider === 'upi_manual' ? (
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">UPI ID (e.g. school@oksbi)</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="school@oksbi"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
              required
            />
          </div>
        ) : (
          <>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {provider === 'razorpay'
                  ? 'Key ID (rzp_test_... / rzp_live_...)'
                  : provider === 'instamojo'
                    ? 'Instamojo API Key (X-Api-Key)'
                    : provider === 'payu'
                      ? 'PayU Merchant Key'
                      : provider === 'stripe'
                        ? 'Publishable Key (pk_test_...)'
                        : 'Merchant / App ID'}
              </label>
              <input
                type="text"
                value={keyId}
                onChange={(e) => setKeyId(e.target.value)}
                placeholder={provider === 'razorpay' ? 'rzp_test_12345678' : 'Enter Key ID'}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                required
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {provider === 'instamojo' ? 'Auth Token (X-Auth-Token)' : provider === 'payu' ? 'Secret / Alt Key (Optional)' : 'Key Secret'}
              </label>
              <input
                type="password"
                value={keySecret}
                onChange={(e) => setKeySecret(e.target.value)}
                placeholder="Enter secret / auth token"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                required={provider !== 'payu'}
              />
            </div>
            {(provider === 'instamojo' || provider === 'payu') && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {provider === 'instamojo' ? 'Private Salt (MAC Verification) *' : 'Merchant Salt (v1 / v2) *'}
                </label>
                <input
                  type="password"
                  value={salt}
                  onChange={(e) => setSalt(e.target.value)}
                  placeholder="Enter Private / Merchant Salt"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                  required
                />
              </div>
            )}
          </>
        )}
        <div className="flex items-end gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 pb-2">
            <input type="checkbox" checked={isSandbox} onChange={(e) => setIsSandbox(e.target.checked)} />
            Sandbox / Test Mode
          </label>
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            <span>＋</span> {saving ? 'Validating...' : 'Save & Validate Gateway'}
          </button>
        </div>
      </form>

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
            <tr>
              <th className="px-3 py-2.5">Gateway</th>
              <th className="px-3 py-2.5">Provider</th>
              <th className="px-3 py-2.5">Mode</th>
              <th className="px-3 py-2.5">Validation</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">Loading gateways...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">No payment gateways configured yet.</td></tr>
            ) : (
              items.map((gw) => (
                <tr key={gw.id} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2.5 font-semibold text-slate-900">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{gw.display_name}</span>
                      {gw.is_default && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold uppercase">
                          Default
                        </span>
                      )}
                    </div>
                    {gw.salt_masked && <div className="text-[10px] text-slate-500">Salt: {gw.salt_masked}</div>}
                    {gw.last_error && <div className="text-[11px] font-normal text-rose-600">{gw.last_error}</div>}
                  </td>
                  <td className="px-3 py-2.5 uppercase text-slate-600 font-semibold">{gw.provider}</td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${gw.is_sandbox ? 'bg-amber-50 text-amber-700' : 'bg-indigo-50 text-indigo-700'}`}>
                      {gw.is_sandbox ? 'Sandbox' : 'Live'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${gw.validation_status === 'valid' ? 'bg-emerald-50 text-emerald-700' : gw.validation_status === 'invalid' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
                      {gw.validation_status}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${gw.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                      {gw.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                    {!gw.is_default && (
                      <button
                        type="button"
                        onClick={() => void handleSetDefault(gw)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-[11px] font-semibold cursor-pointer"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleToggle(gw)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${gw.is_active ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100' : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'}`}
                    >
                      <span>⏻</span> {gw.is_active ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleValidate(gw)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold cursor-pointer"
                    >
                      <span>🛡</span> Test API
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(gw)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 text-[11px] font-semibold"
                    >
                      <span>🗑</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
