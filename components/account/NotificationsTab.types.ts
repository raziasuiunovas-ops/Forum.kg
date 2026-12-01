/**
 * Type definitions for NotificationsTab component
 * This file helps TypeScript understand browser APIs and component types
 */

// Re-export NotificationPermission from lib.dom.d.ts
export type NotificationPermission = 'default' | 'granted' | 'denied'

// App notification interface (not to be confused with browser Notification API)
export interface AppNotification {
  id: string
  title: string
  body: string
  createdAt: string
  readAt: string | null
  type: string
}

// Icon component type from lucide-react
export interface IconComponent {
  (props: { className?: string }): JSX.Element
}
