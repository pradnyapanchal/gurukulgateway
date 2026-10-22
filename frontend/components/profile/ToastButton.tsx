'use client'

import type { ReactNode } from 'react'
import { useToast } from './Toast'

export default function ToastButton({ message, className, children }: Readonly<{ message: string; className: string; children: ReactNode }>) {
  const say = useToast()
  return <button type="button" onClick={() => say(message)} className={className}>{children}</button>
}
