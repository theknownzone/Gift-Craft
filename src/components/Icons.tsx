type IconProps = {
  size?: number
  className?: string
}

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
})

export function GiftIcon({ size = 24, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3" y="8" width="18" height="13" rx="2.5" />
      <path d="M2 8h20M12 8v13" />
      <path d="M12 8C10.5 4.5 8 3 6.5 4.2 4.8 5.6 6.5 8 12 8Zm0 0c1.5-3.5 4-5 5.5-3.8C19.2 5.6 17.5 8 12 8Z" />
    </svg>
  )
}

export function VaultIcon({ size = 24, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 7.8V5.2M12 18.8v-2.6M7.8 12H5.2M18.8 12h-2.6" />
    </svg>
  )
}

export function SearchIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  )
}

export function PlusIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function CopyIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="9" y="9" width="11" height="11" rx="2.5" />
      <path d="M15 5.5A2.5 2.5 0 0 0 12.5 3H6.5A2.5 2.5 0 0 0 4 5.5v6A2.5 2.5 0 0 0 6.5 14" />
    </svg>
  )
}

export function ShareIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="17" cy="5.5" r="2.5" />
      <circle cx="6.5" cy="12" r="2.5" />
      <circle cx="17" cy="18.5" r="2.5" />
      <path d="M8.8 10.8l6.4-4M8.8 13.2l6.4 4" />
    </svg>
  )
}

export function CheckIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="m4.5 12.5 4.5 4.5L19.5 6.5" />
    </svg>
  )
}

export function CloseIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

export function DotsIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="12" cy="5.5" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18.5" r="1.35" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function PinIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M9 3.5h6l-1 5 3.5 3.5H6.5L10 8.5z" />
      <path d="M12 12v8.5" />
    </svg>
  )
}

export function CalendarIcon({ size = 14, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  )
}

export function TrashIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 7h16M9.5 7V4.8h5V7M6.5 7l.8 12.2a2 2 0 0 0 2 1.8h5.4a2 2 0 0 0 2-1.8L17.5 7" />
    </svg>
  )
}

export function ArrowIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

export function ImageIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <circle cx="8.5" cy="9.5" r="1.6" />
      <path d="m4 17 4.8-4.4a2 2 0 0 1 2.7 0L20 20" />
    </svg>
  )
}

export function SparkIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.8 2.8M15.2 15.2 18 18M18 6l-2.8 2.8M8.8 15.2 6 18" />
    </svg>
  )
}

export function ScanIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M3 8V6a3 3 0 0 1 3-3h2M21 8V6a3 3 0 0 0-3-3h-2M3 16v2a3 3 0 0 0 3 3h2M21 16v2a3 3 0 0 1-3 3h-2" />
      <path d="M3 12h18" />
    </svg>
  )
}

export function DownloadIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 3v11M7.5 10.5 12 15l4.5-4.5M4 19h16" />
    </svg>
  )
}

export function RefreshIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M20 12a8 8 0 1 1-2.6-5.9M20 4v4.6h-4.6" />
    </svg>
  )
}

export function UploadIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M4 19h16" />
    </svg>
  )
}

export function PasteIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M9 4.5h6v3.2H9zM15 5.6h2.4A1.6 1.6 0 0 1 19 7.2v12.2a1.6 1.6 0 0 1-1.6 1.6H6.6A1.6 1.6 0 0 1 5 19.4V7.2a1.6 1.6 0 0 1 1.6-1.6H9" />
      <path d="M8.4 12.2h7.2M8.4 16h4.4" />
    </svg>
  )
}

export function FeelIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M3 12h2.4l2-5.2 3.2 10.4 2.4-7.2 1.8 2H21" />
    </svg>
  )
}

export function FlameIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M12 3s5 4.2 5 8.6A5 5 0 0 1 7 12c0-1.8.8-3.2 1.8-4.3" />
      <path d="M12 21a2.8 2.8 0 0 1-2.8-2.8c0-1.9 2.8-4.2 2.8-4.2s2.8 2.3 2.8 4.2A2.8 2.8 0 0 1 12 21Z" />
    </svg>
  )
}

export function ChevronIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="m14 6-6 6 6 6" />
    </svg>
  )
}

export function EyeIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  )
}

export function LockIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="4.5" y="10" width="15" height="10.5" rx="2.4" />
      <path d="M8.2 10V7.6a3.8 3.8 0 0 1 7.6 0V10" />
    </svg>
  )
}

export function BowlIcon({ size = 22, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z" />
      <path d="M7 20h10" />
      <path d="M9 7.5c0-1.2 1.2-1.6 1.2-2.8M13.6 7.5c0-1.2 1.2-1.6 1.2-2.8" />
    </svg>
  )
}

export function ShirtIcon({ size = 22, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M9 4 5 6.4 3.4 11l3.4 1.4V20h10.4v-7.6L20.6 11 19 6.4 15 4" />
      <path d="M9 4c0 1.7 1.3 3 3 3s3-1.3 3-3" />
    </svg>
  )
}

export function PlaneIcon({ size = 22, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M10.5 3.6a1.6 1.6 0 0 1 3 0l1.6 7.2 5.4 3v2.4l-5.6-1.3-1.1 4.1 2.2 1.7v1.6L12 21.4l-4 1.5v-1.6l2.2-1.7-1.1-4.1-5.6 1.3v-2.4l5.4-3Z" />
    </svg>
  )
}

export function TicketIcon({ size = 22, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5v1.7a2 2 0 0 0 0 3.6v1.7A2.5 2.5 0 0 1 17.5 18h-11A2.5 2.5 0 0 1 4 15.5v-1.7a2 2 0 0 0 0-3.6Z" />
      <path d="M12 6v12" strokeDasharray="2.4 2.4" />
    </svg>
  )
}

export function GamepadIcon({ size = 22, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M7.4 7.5h9.2a4.4 4.4 0 0 1 4.3 5.3l-.8 4a2.6 2.6 0 0 1-4.5 1.3l-1.3-1.7H9.7l-1.3 1.7a2.6 2.6 0 0 1-4.5-1.3l-.8-4a4.4 4.4 0 0 1 4.3-5.3Z" />
      <path d="M8.4 11.4v2.2M7.3 12.5h2.2" />
      <path d="M15.4 11.6h.1M17.3 13.4h.1" />
    </svg>
  )
}

export function GridIcon({ size = 22, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3.6" y="3.6" width="7" height="7" rx="2" />
      <rect x="13.4" y="3.6" width="7" height="7" rx="2" />
      <rect x="3.6" y="13.4" width="7" height="7" rx="2" />
      <rect x="13.4" y="13.4" width="7" height="7" rx="2" />
    </svg>
  )
}

export function FolderIcon({ size = 22, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M3.6 7.4A2.4 2.4 0 0 1 6 5h3.4l2 2.4H18a2.4 2.4 0 0 1 2.4 2.4v7.4A2.4 2.4 0 0 1 18 19.6H6a2.4 2.4 0 0 1-2.4-2.4Z" />
    </svg>
  )
}

export function ChevronRightIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
    </svg>
  )
}


export function SunIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7" />
    </svg>
  )
}

export function MoonIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M20 14.5A8.2 8.2 0 0 1 9.5 4a8.4 8.4 0 1 0 10.5 10.5Z" />
    </svg>
  )
}

export function EditIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 20h4L19 9a2.6 2.6 0 0 0-3.7-3.7L4.3 16.4 4 20Z" />
      <path d="M14.5 6.5 17.5 9.5" />
    </svg>
  )
}

export function ArchiveIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <rect x="3.5" y="4.5" width="17" height="4" rx="1.2" />
      <path d="M5 8.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5" />
      <path d="M10 12.5h4" />
    </svg>
  )
}

export function HomeIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 10.6 12 4l8 6.6" />
      <path d="M6 10v9.5h12V10" />
    </svg>
  )
}

export function CommandIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6Z" />
    </svg>
  )
}

export function StoreIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 9.5V20h16V9.5" />
      <path d="M3 9.5 5 4h14l2 5.5a3 3 0 0 1-5.4 1.6 3 3 0 0 1-5.2 0A3 3 0 0 1 3 9.5Z" />
      <path d="M10 20v-5h4v5" />
    </svg>
  )
}

export function ChartIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 20h16" />
      <rect x="6" y="11" width="3.2" height="6" rx="1" />
      <rect x="11.4" y="7" width="3.2" height="10" rx="1" />
      <rect x="16.8" y="13" width="3.2" height="4" rx="1" />
    </svg>
  )
}

export function SettingsIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.8v2.4M12 18.8v2.4M4.6 7.7l2 1.2M17.4 15.1l2 1.2M4.6 16.3l2-1.2M17.4 8.9l2-1.2" />
    </svg>
  )
}

export function GiftHeartIcon({ size = 18, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M4 9h16v4H4zM5.5 13v7h13v-7M12 9v11" />
      <path d="M12 9C9 9 8 5 10.5 5 12 5 12 7 12 9c0-2 0-4 1.5-4C16 5 15 9 12 9Z" />
    </svg>
  )
}

export function FilterIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M3 6h18" />
      <path d="M6.5 12h11" />
      <path d="M10 18h4" />
      <circle cx="8.5" cy="6" r="2" />
      <circle cx="15" cy="12" r="2" />
      <circle cx="13" cy="18" r="2" />
    </svg>
  )
}

export function FlipIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <path d="M3.5 8.5A8 8 0 0 1 18 5.2l2 2.3" />
      <path d="M20.5 3.5v4h-4" />
      <path d="M20.5 15.5A8 8 0 0 1 6 18.8l-2-2.3" />
      <path d="M3.5 20.5v-4h4" />
    </svg>
  )
}

export function ZoomIcon({ size = 16, className }: IconProps) {
  return (
    <svg {...base(size)} className={className}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M15.8 15.8L21 21" />
      <path d="M8.5 11h5M11 8.5v5" />
    </svg>
  )
}
