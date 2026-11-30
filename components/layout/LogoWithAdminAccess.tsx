'use client'

import { useRouter } from 'next/navigation'
import { useState, useRef, useEffect } from 'react'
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
 * Logo with secret admin access: click 4 times quickly to open admin login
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

  useEffect(() => {
    if (clicks === 4) {
      // 4 clicks detected - redirect to admin login
      router.push(`/${locale}/admin/login`)
      setClicks(0)
    }
  }, [clicks, router, locale])

  function handleClick(e: React.MouseEvent) {
    // If regular navigation, let it work normally
    if (e.metaKey || e.ctrlKey || e.shiftKey) return

    e.preventDefault()
    
    // Increment click count
    setClicks(prev => prev + 1)

    // Reset counter after 1 second
    if (timeoutRef.current) clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(() => {
      const currentClicks = clicks + 1
      if (currentClicks < 4) {
        // If less than 4 clicks, navigate normally
        router.push(`/${locale}`)
      }
      setClicks(0)
    }, 1000)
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
