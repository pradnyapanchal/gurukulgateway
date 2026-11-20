'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { triggerGlobalToast } from '@/components/common/GlobalToast'

interface DirectPortalLoginModalProps {
  isOpen: boolean
  onClose: () => void
}

const PRESET_OWNERS = [
  {
    name: 'Sanjana Prajapati',
    email: 'nobita.dev143264@gmail.com',
    schoolName: "Welham Girls' School",
    city: 'Dehradun',
    role: 'owner',
  },
  {
    name: 'Sanjana Prajapati',
    email: 'sanjanaprajapati396@gmail.com',
    schoolName: 'Dhruv Global School',
    city: 'Pune',
    role: 'owner',
  },
  {
    name: 'Admissions Desk',
    email: 'admissions@doonschool.com',
    schoolName: 'The Doon School',
    city: 'Dehradun',
    role: 'owner',
  },
  {
    name: 'Principal Office',
    email: 'contact@akash.edu.in',
    schoolName: 'Akash International School',
    city: 'Bangalore',
    role: 'owner',
  },
  {
    name: 'Administrator',
    email: 'donbosco@ranchi.edu.in',
    schoolName: 'Don Bosco Academy',
    city: 'Ranchi',
    role: 'owner',
  },
  {
    name: 'Military School Admin',
    email: 'rms@ajmer.edu.in',
    schoolName: 'Rashtriya Military School',
    city: 'Ajmer',
    role: 'owner',
  },
]

const PRESET_PARENTS = [
  {
    name: 'Pradnya Panchal',
    email: 'pradnya@example.com',
    childName: 'Ruhi Patil',
    city: 'Dehradun',
  },
  {
    name: 'Vikramaditya Rao',
    email: 'vikram.rao@enterprise.com',
    childName: 'Aryan Rao',
    city: 'Dehradun',
  },
  {
    name: 'Ananya Deshmukh',
    email: 'ananya.desh@gmail.com',
    childName: 'Kabir Deshmukh',
    city: 'Ranchi',
  },
]

export default function DirectPortalLoginModal({ isOpen, onClose }: Readonly<DirectPortalLoginModalProps>) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'one_click' | 'custom_password'>('one_click')
  const [portalType, setPortalType] = useState<'owner' | 'parent'>('owner')

  // One-click states
  const [selectedOwnerIdx, setSelectedOwnerIdx] = useState(0)
  const [selectedParentIdx, setSelectedParentIdx] = useState(0)

  // Custom password states
  const [customEmail, setCustomEmail] = useState('nobita.dev143264@gmail.com')
  const [customName, setCustomName] = useState('Sanjana Prajapati')
  const [customSchool, setCustomSchool] = useState("Welham Girls' School")
  const [customPassword, setCustomPassword] = useState('pradnya82916')
  const [showPassword, setShowPassword] = useState(true)

  if (!isOpen) return null

  const handleDirectLogin = (targetPortal: 'owner' | 'parent') => {
    if (targetPortal === 'owner') {
      const target = PRESET_OWNERS[selectedOwnerIdx] || PRESET_OWNERS[0]!
      try {
        sessionStorage.setItem(
          'gg_impersonation',
          JSON.stringify({
            impersonating: true,
            targetName: `${target.name} (${target.schoolName})`,
            targetEmail: target.email,
            role: 'owner',
            originalAdminEmail: 'Super Admin',
          })
        )
        const targetSchoolId = target.schoolName.includes('Welham') ? 206 : 101
        localStorage.setItem(
          'gurukul_owner_active_school',
          JSON.stringify({
            id: targetSchoolId,
            name: target.schoolName,
            city: target.city,
            slug: target.schoolName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          })
        )
        localStorage.setItem('gurukul_owner_active_school_id', String(targetSchoolId))
      } catch {}

      triggerGlobalToast({
        type: 'success',
        title: 'LOGGED IN SUCCESSFULLY',
        description: `Direct Super Admin login as Owner of ${target.schoolName} (${target.email}).`,
      })
      onClose()
      router.push('/owner/dashboard')
    } else {
      const target = PRESET_PARENTS[selectedParentIdx] || PRESET_PARENTS[0]!
      try {
        sessionStorage.setItem(
          'gg_impersonation',
          JSON.stringify({
            impersonating: true,
            targetName: `${target.name} (Parent of ${target.childName})`,
            targetEmail: target.email,
            role: 'parent',
            originalAdminEmail: 'Super Admin',
          })
        )
      } catch {}

      triggerGlobalToast({
        type: 'success',
        title: 'LOGGED IN SUCCESSFULLY',
        description: `Direct Super Admin login as Parent: ${target.name} (${target.email}).`,
      })
      onClose()
      router.push('/account/dashboard')
    }
  }

  const handleSaveCustomCredentials = (loginNow: boolean) => {
    if (!customEmail.trim() || !customPassword.trim()) {
      alert('Please enter both Email and Password.')
      return
    }

    try {
      // Save to registered custom accounts list so they can log in via sign in form
      const existingAccounts = JSON.parse(localStorage.getItem('gurukul_custom_login_accounts') || '[]')
      const updated = existingAccounts.filter((a: any) => a.email.toLowerCase() !== customEmail.trim().toLowerCase())
      updated.push({
        email: customEmail.trim().toLowerCase(),
        password: customPassword.trim(),
        name: customName.trim() || 'Institution User',
        schoolName: customSchool.trim(),
        role: portalType === 'owner' ? 'school_owner' : 'parent',
        updatedAt: new Date().toISOString(),
      })
      localStorage.setItem('gurukul_custom_login_accounts', JSON.stringify(updated))

      // Also set the last known credentials for quick fill
      localStorage.setItem(`gg_pass_${customEmail.trim().toLowerCase()}`, customPassword.trim())

      triggerGlobalToast({
        type: 'success',
        title: 'PASSWORD CONFIGURED SUCCESSFULLY',
        description: `Password for "${customEmail}" set to "${customPassword}". You can now sign in with this password on the login screen.`,
      })

      if (loginNow) {
        sessionStorage.setItem(
          'gg_impersonation',
          JSON.stringify({
            impersonating: true,
            targetName: `${customName} (${customSchool})`,
            targetEmail: customEmail,
            role: portalType,
            originalAdminEmail: 'Super Admin',
          })
        )
        onClose()
        if (portalType === 'owner') {
          router.push('/owner/dashboard')
        } else {
          router.push('/account/dashboard')
        }
      } else {
        onClose()
      }
    } catch (e) {
      alert('Failed to save credentials: ' + (e instanceof Error ? e.message : 'Unknown error'))
    }
  }

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden text-(--ad-ink)">
        {/* Header */}
        <div className="bg-linear-to-r from-[#0e1f4d] to-[#1e3a8a] p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-xl backdrop-blur-xs">
              🔑
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight">Super Admin Portal Access</h2>
              <p className="text-xs text-blue-200 mt-0.5">
                Log in to any Owner or Parent dashboard, or set your own custom password to test.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-white/10 hover:bg-white/20 p-1.5 text-white transition text-xs font-bold cursor-pointer"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Top 2 Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('one_click')}
            className={`flex-1 py-3 px-4 text-center border-b-2 transition cursor-pointer ${
              activeTab === 'one_click'
                ? 'border-blue-600 text-blue-600 bg-white font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            ⚡ 1-Click Direct Login (No Password Required)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('custom_password')}
            className={`flex-1 py-3 px-4 text-center border-b-2 transition cursor-pointer ${
              activeTab === 'custom_password'
                ? 'border-blue-600 text-blue-600 bg-white font-extrabold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            🔑 Set Custom Password / Create User
          </button>
        </div>

        {/* Tab 1: One-Click Direct Login */}
        {activeTab === 'one_click' && (
          <div className="p-6 space-y-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                1. Select Which Portal to Access
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPortalType('owner')}
                  className={`rounded-xl p-3 text-left border-2 transition cursor-pointer ${
                    portalType === 'owner'
                      ? 'border-blue-600 bg-blue-50/70 text-blue-900 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center gap-1.5">
                    <span>🏫 School Owner Dashboard</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Manage school profile, fees, admission leads, photos &amp; appearance.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPortalType('parent')}
                  className={`rounded-xl p-3 text-left border-2 transition cursor-pointer ${
                    portalType === 'parent'
                      ? 'border-blue-600 bg-blue-50/70 text-blue-900 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center gap-1.5">
                    <span>👨‍👩‍👧 Parent &amp; Student Portal</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Search schools, track applications, enquiries, profile completion &amp; preferences.
                  </p>
                </button>
              </div>
            </div>

            {portalType === 'owner' ? (
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  2. Choose Institution / Owner Account
                </label>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {PRESET_OWNERS.map((owner, idx) => (
                    <div
                      key={owner.email}
                      onClick={() => setSelectedOwnerIdx(idx)}
                      className={`flex items-center justify-between p-3 rounded-xl border transition cursor-pointer ${
                        selectedOwnerIdx === idx
                          ? 'border-blue-500 bg-blue-50/80 shadow-2xs font-semibold'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-xs text-[#0e1f4d] flex items-center gap-2">
                          <span>{owner.schoolName}</span>
                          <span className="text-[10px] text-slate-400 font-normal">({owner.city})</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Owner: <strong>{owner.name}</strong> • <span className="font-mono">{owner.email}</span>
                        </div>
                      </div>
                      <input
                        type="radio"
                        checked={selectedOwnerIdx === idx}
                        onChange={() => setSelectedOwnerIdx(idx)}
                        className="size-4 accent-blue-600"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  2. Choose Parent / Student Account
                </label>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {PRESET_PARENTS.map((parent, idx) => (
                    <div
                      key={parent.email}
                      onClick={() => setSelectedParentIdx(idx)}
                      className={`flex items-center justify-between p-3 rounded-xl border transition cursor-pointer ${
                        selectedParentIdx === idx
                          ? 'border-blue-500 bg-blue-50/80 shadow-2xs font-semibold'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-xs text-[#0e1f4d]">
                          {parent.name}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Child: <strong>{parent.childName}</strong> • {parent.city} • <span className="font-mono">{parent.email}</span>
                        </div>
                      </div>
                      <input
                        type="radio"
                        checked={selectedParentIdx === idx}
                        onChange={() => setSelectedParentIdx(idx)}
                        className="size-4 accent-blue-600"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 leading-relaxed">
              💡 <strong>Instant Super Admin Session:</strong> You will be logged in immediately without entering any password. A top banner will let you jump back to Super Admin anytime.
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDirectLogin(portalType)}
                className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-5 py-2.5 text-xs font-bold text-white shadow-md transition active:scale-95 cursor-pointer"
              >
                ⚡ Log In to {portalType === 'owner' ? 'Owner Panel' : 'Student Portal'} Now →
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: Set Custom Password / Create User */}
        {activeTab === 'custom_password' && (
          <div className="p-6 space-y-4">
            <p className="text-xs text-slate-600 leading-relaxed">
              Create your own password for any owner or student account so you can test manual sign in directly through the normal login page.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Portal Type
                </label>
                <select
                  value={portalType}
                  onChange={(e) => setPortalType(e.target.value as any)}
                  className="w-full h-9 rounded-xl border border-slate-300 px-3 text-xs font-medium outline-none focus:border-blue-600 bg-white cursor-pointer"
                >
                  <option value="owner">School Owner Panel (/owner/login)</option>
                  <option value="parent">Parent &amp; Student Portal (/account/login)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  School / Institution
                </label>
                <input
                  type="text"
                  value={customSchool}
                  onChange={(e) => setCustomSchool(e.target.value)}
                  placeholder="e.g. Welham Girls' School"
                  className="w-full h-9 rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Official Account Email
              </label>
              <input
                type="email"
                value={customEmail}
                onChange={(e) => setCustomEmail(e.target.value)}
                placeholder="e.g. nobita.dev143264@gmail.com"
                className="w-full h-9 rounded-xl border border-slate-300 px-3 text-xs font-mono outline-none focus:border-blue-600"
              />
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                <span className="text-[10px] text-slate-400">Quick fill:</span>
                <button
                  type="button"
                  onClick={() => {
                    setCustomEmail('nobita.dev143264@gmail.com')
                    setCustomName('Sanjana Prajapati')
                    setCustomSchool("Welham Girls' School")
                  }}
                  className="text-[10px] text-blue-600 hover:underline"
                >
                  nobita.dev143264@gmail.com
                </button>
                <span className="text-slate-300">•</span>
                <button
                  type="button"
                  onClick={() => {
                    setCustomEmail('sanjanaprajapati396@gmail.com')
                    setCustomName('Sanjana Prajapati')
                    setCustomSchool('Dhruv Global School')
                  }}
                  className="text-[10px] text-blue-600 hover:underline"
                >
                  sanjanaprajapati396@gmail.com
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. Sanjana Prajapati"
                  className="w-full h-9 rounded-xl border border-slate-300 px-3 text-xs outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Set Your Own Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={customPassword}
                    onChange={(e) => setCustomPassword(e.target.value)}
                    placeholder="Enter custom password..."
                    className="w-full h-9 rounded-xl border border-slate-300 px-3 pr-10 text-xs font-mono outline-none focus:border-blue-600 font-bold text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800">Your Configured Login Credentials:</div>
              <div>Email: <strong className="font-mono text-blue-700">{customEmail}</strong></div>
              <div>Password: <strong className="font-mono text-emerald-700">{customPassword}</strong></div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSaveCustomCredentials(false)}
                className="rounded-xl border border-blue-600 bg-blue-50 text-blue-700 hover:bg-blue-100 px-4 py-2 text-xs font-bold transition cursor-pointer"
              >
                💾 Save Password Only
              </button>
              <button
                type="button"
                onClick={() => handleSaveCustomCredentials(true)}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2 text-xs font-bold text-white shadow-md transition active:scale-95 cursor-pointer"
              >
                🚀 Save &amp; Log In Immediately →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
