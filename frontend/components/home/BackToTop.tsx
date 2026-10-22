'use client'

export default function BackToTop() {
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="flex items-center gap-2 hover:text-white"
    >
      Back to top <span aria-hidden="true">↑</span>
    </button>
  )
}
