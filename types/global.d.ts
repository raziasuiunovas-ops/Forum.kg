/**
 * Global type definitions for the project
 * This file provides type safety when node_modules are not installed locally
 */

// Lucide React icon types
declare module 'lucide-react' {
  import { FC, SVGProps } from 'react'
  
  export type LucideIcon = FC<SVGProps<SVGSVGElement> & { size?: number | string }>
  
  export const Bell: LucideIcon
  export const BellOff: LucideIcon
  export const Loader2: LucideIcon
  export const CheckCircle2: LucideIcon
  export const Ticket: LucideIcon
  export const Clock: LucideIcon
  export const Sparkles: LucideIcon
  export const Smartphone: LucideIcon
  export const Lock: LucideIcon
  export const Zap: LucideIcon
  export const AlertCircle: LucideIcon
  export const Send: LucideIcon
  export const Menu: LucideIcon
  export const X: LucideIcon
  export const LogOut: LucideIcon
  export const ChevronDown: LucideIcon
  export const Search: LucideIcon
  export const User: LucideIcon
  export const Settings: LucideIcon
  export const Home: LucideIcon
  export const Calendar: LucideIcon
  export const MapPin: LucideIcon
  export const Users: LucideIcon
  export const FileText: LucideIcon
  export const CreditCard: LucideIcon
  export const Package: LucideIcon
  export const BarChart: LucideIcon
  export const Shield: LucideIcon
  export const Globe: LucideIcon
  export const Mail: LucideIcon
  export const Phone: LucideIcon
  export const Eye: LucideIcon
  export const EyeOff: LucideIcon
  export const Check: LucideIcon
  export const AlertTriangle: LucideIcon
  export const Info: LucideIcon
  export const HelpCircle: LucideIcon
  export const ExternalLink: LucideIcon
  export const Download: LucideIcon
  export const Upload: LucideIcon
  export const Trash: LucideIcon
  export const Edit: LucideIcon
  export const Plus: LucideIcon
  export const Minus: LucideIcon
  export const ChevronLeft: LucideIcon
  export const ChevronRight: LucideIcon
  export const ChevronUp: LucideIcon
  export const Copy: LucideIcon
  export const Share: LucideIcon
  export const Star: LucideIcon
  export const Heart: LucideIcon
  export const MessageCircle: LucideIcon
  export const Filter: LucideIcon
  export const SortAsc: LucideIcon
  export const SortDesc: LucideIcon
  export const MoreVertical: LucideIcon
  export const MoreHorizontal: LucideIcon
  export const RefreshCw: LucideIcon
  export const ArrowLeft: LucideIcon
  export const ArrowRight: LucideIcon
  export const ArrowUp: LucideIcon
  export const ArrowDown: LucideIcon
  export const LogIn: LucideIcon
  export const UserPlus: LucideIcon
  export const UserMinus: LucideIcon
  export const UserCheck: LucideIcon
  export const Clipboard: LucideIcon
  export const Link: LucideIcon
  export const Maximize: LucideIcon
  export const Minimize: LucideIcon
  export const PlayCircle: LucideIcon
  export const PauseCircle: LucideIcon
  export const StopCircle: LucideIcon
  export const SkipForward: LucideIcon
  export const SkipBack: LucideIcon
  export const Volume: LucideIcon
  export const Volume2: LucideIcon
  export const VolumeX: LucideIcon
  export const Image: LucideIcon
  export const Video: LucideIcon
  export const Music: LucideIcon
  export const File: LucideIcon
  export const Folder: LucideIcon
  export const FolderOpen: LucideIcon
  export const Archive: LucideIcon
  export const BookOpen: LucideIcon
  export const Bookmark: LucideIcon
  export const Tag: LucideIcon
  export const Flag: LucideIcon
  export const TrendingUp: LucideIcon
  export const TrendingDown: LucideIcon
  export const Activity: LucideIcon
  export const PieChart: LucideIcon
  export const DollarSign: LucideIcon
  export const Percent: LucideIcon
  export const Target: LucideIcon
  export const Award: LucideIcon
  export const Gift: LucideIcon
  export const ShoppingCart: LucideIcon
  export const ShoppingBag: LucideIcon
  export const Briefcase: LucideIcon
  export const Code: LucideIcon
  export const Terminal: LucideIcon
  export const Command: LucideIcon
  export const Cpu: LucideIcon
  export const Database: LucideIcon
  export const Server: LucideIcon
  export const Cloud: LucideIcon
  export const CloudOff: LucideIcon
  export const Wifi: LucideIcon
  export const WifiOff: LucideIcon
  export const Bluetooth: LucideIcon
  export const Battery: LucideIcon
  export const BatteryCharging: LucideIcon
  export const Power: LucideIcon
  export const ZapOff: LucideIcon
}

// React types (basic fallback if @types/react is missing)
declare module 'react' {
  export interface FC<P = {}> {
    (props: P): JSX.Element | null
  }
  
  export interface SVGProps<T> extends HTMLAttributes<T> {
    className?: string
    onClick?: (event: any) => void
    style?: any
  }
  
  export interface HTMLAttributes<T> {
    className?: string
    style?: any
    onClick?: (event: any) => void
    onChange?: (event: any) => void
    onSubmit?: (event: any) => void
    onFocus?: (event: any) => void
    onBlur?: (event: any) => void
    id?: string
    children?: any
    role?: string
    'aria-label'?: string
    'aria-hidden'?: boolean
    'aria-current'?: string
    'aria-modal'?: boolean
    disabled?: boolean
    type?: string
    value?: any
    placeholder?: string
    href?: string
    target?: string
    rel?: string
  }
  
  export interface MouseEvent<T = Element> {
    preventDefault(): void
    stopPropagation(): void
    metaKey: boolean
    ctrlKey: boolean
    shiftKey: boolean
    altKey: boolean
  }
  
  export function useState<S>(initialState: S | (() => S)): [S, (value: S | ((prev: S) => S)) => void]
  export function useEffect(effect: () => void | (() => void), deps?: any[]): void
  export function useRef<T>(initialValue: T | null): { current: T | null }
  export function useCallback<T extends (...args: any[]) => any>(callback: T, deps: any[]): T
  export function useMemo<T>(factory: () => T, deps: any[]): T
  export function useContext<T>(context: any): T
  export function createContext<T>(defaultValue: T): any
  
  // Allow any type to be ReactNode including Element
  export type ReactNode = any
  export type JSX = any
  export type Element = any
  
  namespace JSX {
    interface Element {}
    interface IntrinsicElements {
      [elemName: string]: any
    }
  }
}

declare module 'react-dom' {
  export const version: string
}
