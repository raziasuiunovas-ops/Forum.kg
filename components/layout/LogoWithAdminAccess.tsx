'use client'

import { useRouter } from 'next/navigation'
import { useState, useRef } from 'react'
import type { AppLocale } from '@/i18n/routing'

export function LogoMark({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 40" className={className} aria-hidden="true">
      <polygon points="0,40 18,8 30,28 36,18 48,40" fill="currentColor" />
      <polygon points="14,40 30,16 40,40" fill="currentColor" opacity=".55" />
    </svg>
  )
}

/**
 * Logo with secret admin access: click 4 times quickly (within 1.5 seconds) to open admin login
 */
export function LogoWithAdminAccess({
  locale,
  name,
  logoUrl,
  dark = true,
}: {
  locale: AppLocale
  name: string
  logoUrl?: string | null
  dark?: boolean
}) {
  const router = useRouter()
  const [clicks, setClicks] = useState(0)
  const timeoutRef = useRef<NodeJS.Timeout>()

  function handleClick(e: React.MouseEvent) {
    // If regular navigation with modifiers, let it work normally
    if (e.metaKey || e.ctrlKey || e.shiftKey) return

    // Prevent default navigation
    e.preventDefault()
    
    // Increment click count
    const newClicks = clicks + 1
    setClicks(newClicks)

    // Check if reached 4 clicks
    if (newClicks >= 4) {
      // Clear any pending timeout
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
      
      // Redirect to admin login
      router.push(`/${locale}/admin/login`)
      setClicks(0)
      return
    }

    // Reset counter after 1.5 seconds if not reached 4 clicks
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      setClicks(0)
    }, 1500)
  }

  const [main, ext] = name.split('.')

  return (
    <a
      href={`/${locale}`}
      onClick={handleClick}
      className="flex items-center gap-2 cursor-pointer"
      aria-label={name}
    >
      {logoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logoUrl} alt="" className="h-7 w-auto" />
      ) : (
        <LogoMark className="h-6 w-6 text-primary" />
      )}
      <span className={`text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>
        {main}
        {ext !== undefined && <span className={dark ? 'text-white' : 'text-ink'}>.{ext}</span>}
      </span>
    </a>
  )
}
