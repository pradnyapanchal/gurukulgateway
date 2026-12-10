'use client'

import { useEffect, useRef, useState } from 'react'

interface RichTextEditorProps {
  value: string
  onChange: (val: string) => void
  placeholder?: string
  minHeight?: string
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write formatted SEO content with headings, lists, links, and images...',
  minHeight = '140px',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const [htmlMode, setHtmlMode] = useState(false)

  useEffect(() => {
    if (!htmlMode && editorRef.current && editorRef.current.innerHTML !== (value || '')) {
      editorRef.current.innerHTML = value || ''
    }
  }, [value, htmlMode])

  const exec = (cmd: string, arg?: string) => {
    if (typeof document === 'undefined') return
    editorRef.current?.focus()
    document.execCommand(cmd, false, arg)
    if (editorRef.current) onChange(editorRef.current.innerHTML)
  }

  return (
    <div className="rounded-xl border border-slate-300 bg-white overflow-hidden">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px]">
        <button type="button" onClick={() => exec('formatBlock', '<h2>')} className="px-2 py-1 rounded hover:bg-slate-200 font-bold cursor-pointer">H2</button>
        <button type="button" onClick={() => exec('formatBlock', '<h3>')} className="px-2 py-1 rounded hover:bg-slate-200 font-bold cursor-pointer">H3</button>
        <button type="button" onClick={() => exec('bold')} className="px-2 py-1 rounded hover:bg-slate-200 font-bold cursor-pointer">B</button>
        <button type="button" onClick={() => exec('italic')} className="px-2 py-1 rounded hover:bg-slate-200 italic cursor-pointer">I</button>
        <button type="button" onClick={() => exec('insertUnorderedList')} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">• List</button>
        <button type="button" onClick={() => exec('insertOrderedList')} className="px-2 py-1 rounded hover:bg-slate-200 cursor-pointer">1. List</button>
        <button
          type="button"
          onClick={() => {
            const url = window.prompt('Enter link URL (https://... or /schools-in/...):', 'https://')
            if (url) exec('createLink', url)
          }}
          className="px-2 py-1 rounded hover:bg-slate-200 text-blue-700 font-semibold cursor-pointer"
        >
          Link
        </button>
        <button
          type="button"
          onClick={() => {
            const url = window.prompt('Enter image URL (https://...):', 'https://')
            if (url) exec('insertImage', url)
          }}
          className="px-2 py-1 rounded hover:bg-slate-200 text-emerald-700 font-semibold cursor-pointer"
        >
          Image
        </button>
        <button
          type="button"
          onClick={() => setHtmlMode((v) => !v)}
          className="ml-auto px-2 py-1 rounded border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          {htmlMode ? 'Visual Mode' : 'HTML Mode'}
        </button>
      </div>
      {htmlMode ? (
        <textarea
          rows={6}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full p-3 text-xs font-mono text-slate-800 focus:outline-none"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={() => {
            if (editorRef.current) onChange(editorRef.current.innerHTML)
          }}
          data-placeholder={placeholder}
          style={{ minHeight }}
          className="p-3 text-xs text-slate-800 leading-relaxed focus:outline-none prose prose-sm max-w-none"
        />
      )}
    </div>
  )
}
