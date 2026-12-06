const I = ({ size = 16, className = '', children, ...rest }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`ico${className ? ` ${className}` : ''}`}
    aria-hidden="true"
    {...rest}
  >
    {children}
  </svg>
)

export const IconSword = (p) => (
  <I {...p}>
    <path d="M14.5 17.5 3 6V3h3l11.5 11.5" />
    <path d="M13 19l6-6" />
    <path d="M16 16l4 4" />
    <path d="M19 21l2-2" />
    <path d="M14.5 6.5 18 3h3v3l-3.5 3.5" />
    <path d="M5 14l4 4" />
    <path d="M7 17l-3 3" />
    <path d="M3 19l2 2" />
  </I>
)

export const IconBook = (p) => (
  <I {...p}>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    <path d="M9 7h6" />
    <path d="M9 11h5" />
  </I>
)

export const IconSearch = (p) => (
  <I {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </I>
)

export const IconQuill = (p) => (
  <I {...p}>
    <path d="M20.2 3.8a5.5 5.5 0 0 0-7.8 0L4 12.2V20h7.8l8.4-8.4a5.5 5.5 0 0 0 0-7.8z" />
    <path d="M14 6 4 16" />
    <path d="M15 15H9" />
  </I>
)

export const IconD20 = (p) => (
  <I {...p}>
    <polygon points="12 2 21 7 21 17 12 22 3 17 3 7" />
    <path d="M12 2 7 15h10L12 2z" />
    <path d="M3 7l4 8-4 2" />
    <path d="M21 7l-4 8 4 2" />
    <path d="M7 15l5 7 5-7" />
  </I>
)

export const IconTorch = (p) => (
  <I {...p}>
    <path d="M12 2c2.2 3 4.5 4.8 4.5 8a4.5 4.5 0 0 1-9 0c0-2.2 1.2-4 2.3-5.4 0 1.4.8 2.2 1.7 2.2-.4-1.6 0-3.2.5-4.8z" />
    <path d="M8.5 14.5h7" />
    <path d="M10 14.5 11 22h2l1-7.5" />
  </I>
)

export const IconTorchOut = (p) => (
  <I {...p}>
    <path d="M10 9c0-1.5 1-2.5 2-3.5" />
    <path d="M14 8c0-1.2.8-2 1.5-2.8" />
    <path d="M8.5 14.5h7" />
    <path d="M10 14.5 11 22h2l1-7.5" />
    <path d="M3 3l18 18" />
  </I>
)

export const IconArrowUp = (p) => (
  <I {...p}>
    <path d="M12 19V5" />
    <path d="m5 12 7-7 7 7" />
  </I>
)

export const IconBell = (p) => (
  <I {...p}>
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.7 21a2 2 0 0 1-3.4 0" />
  </I>
)

export const IconBellOff = (p) => (
  <I {...p}>
    <path d="M18 8a6 6 0 0 0-9.3-5" />
    <path d="M6.2 6.2A6 6 0 0 0 6 8c0 7-3 9-3 9h14" />
    <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    <path d="M2 2l20 20" />
  </I>
)

export const IconSun = (p) => (
  <I {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </I>
)

export const IconMoon = (p) => (
  <I {...p}>
    <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11z" />
  </I>
)

export const IconPlay = (p) => (
  <I {...p}>
    <polygon points="6 4 20 12 6 20 6 4" />
  </I>
)

export const IconPause = (p) => (
  <I {...p}>
    <rect x="6" y="4" width="4" height="16" />
    <rect x="14" y="4" width="4" height="16" />
  </I>
)

export const IconShare = (p) => (
  <I {...p}>
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
  </I>
)

export const IconMessage = (p) => (
  <I {...p}>
    <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.8-.9L3 20.5l1.5-4.7A8.4 8.4 0 1 1 21 11.5z" />
  </I>
)

export const IconRefresh = (p) => (
  <I {...p}>
    <path d="M21 12a9 9 0 1 1-2.6-6.4L21 8" />
    <path d="M21 3v5h-5" />
  </I>
)

export const IconLock = (p) => (
  <I {...p}>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </I>
)

export const IconCopy = (p) => (
  <I {...p}>
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </I>
)

export const IconPrint = (p) => (
  <I {...p}>
    <path d="M6 9V3h12v6" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="7" />
  </I>
)

export const IconEdit = (p) => (
  <I {...p}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
  </I>
)

export const IconTrash = (p) => (
  <I {...p}>
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14" />
  </I>
)

export const IconClose = (p) => (
  <I {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </I>
)

export const IconCheck = (p) => (
  <I {...p}>
    <path d="M20 6 9 17l-5-5" />
  </I>
)

export const IconUndo = (p) => (
  <I {...p}>
    <path d="M3 7v6h6" />
    <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
  </I>
)

export const IconDownload = (p) => (
  <I {...p}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="m7 10 5 5 5-5M12 15V3" />
  </I>
)

export const IconUpload = (p) => (
  <I {...p}>
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
    <path d="m17 8-5-5-5 5M12 3v12" />
  </I>
)

export const IconLink = (p) => (
  <I {...p}>
    <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.5 1.5" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.5-1.5" />
  </I>
)

export const IconSave = (p) => (
  <I {...p}>
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
    <path d="M17 21v-8H7v8M7 3v5h8" />
  </I>
)

export const IconFolder = (p) => (
  <I {...p}>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />
  </I>
)

export const IconSparkles = (p) => (
  <I {...p}>
    <path d="M12 3l1.6 4.8L18.5 9.5l-4.9 1.7L12 16l-1.6-4.8L5.5 9.5l4.9-1.7L12 3z" />
    <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z" />
  </I>
)

export const IconSkull = (p) => (
  <I {...p}>
    <circle cx="9" cy="12" r="1" fill="currentColor" />
    <circle cx="15" cy="12" r="1" fill="currentColor" />
    <path d="M8 20v-2a7 7 0 1 1 8 0v2H8z" />
    <path d="M10 20v-2M14 20v-2" />
  </I>
)

export const IconShield = (p) => (
  <I {...p}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </I>
)

export const IconDragon = (p) => (
  <I {...p}>
    <path d="M4 17c1-4 4-6 8-6 2.5 0 4.5-1 5.5-3 .5-1 1.5-2 2.5-2-1 2.5-1 4.5 0 6.5-2 1-3 2.5-3 5.5H4z" />
    <path d="M14 6 12 3M17 6l1-3" />
    <circle cx="16.5" cy="9.5" r=".7" fill="currentColor" />
  </I>
)

export const IconScroll = (p) => (
  <I {...p}>
    <path d="M8 21h10a2 2 0 0 0 2-2v-1H8a2 2 0 0 0 0 4z" />
    <path d="M18 18V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v13a3 3 0 0 0 3 3h1" />
    <path d="M8 8h6M8 12h6" />
  </I>
)

export const IconCoins = (p) => (
  <I {...p}>
    <circle cx="9" cy="9" r="5" />
    <path d="M14.5 9.5A5 5 0 1 1 9.5 14.5" />
  </I>
)

export const IconClover = (p) => (
  <I {...p}>
    <circle cx="9.5" cy="8.5" r="3" />
    <circle cx="14.5" cy="8.5" r="3" />
    <circle cx="9.5" cy="13.5" r="3" />
    <circle cx="14.5" cy="13.5" r="3" />
    <path d="M12 15v6" />
  </I>
)

export const IconCamp = (p) => (
  <I {...p}>
    <path d="M3 20h18L12 5 3 20z" />
    <path d="M12 13v7M9 20l3-5 3 5" />
  </I>
)

export const IconVibrate = (p) => (
  <I {...p}>
    <rect x="8" y="4" width="8" height="16" rx="1.5" />
    <path d="M5 8v8M2 10v4M19 8v8M22 10v4" />
  </I>
)

export const IconPhone = (p) => (
  <I {...p}>
    <rect x="6" y="2" width="12" height="20" rx="2" />
    <path d="M12 18h.01" />
  </I>
)

export const IconCalendar = (p) => (
  <I {...p}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M16 3v4M8 3v4M3 10h18" />
  </I>
)

export const IconWrench = (p) => (
  <I {...p}>
    <path d="M14.7 6.3a4.5 4.5 0 0 0-5.8 5.8l-5.6 5.6a1.5 1.5 0 0 0 2.1 2.1l5.6-5.6a4.5 4.5 0 0 0 5.8-5.8l-2.4 2.4-2.1-2.1 2.4-2.4z" />
  </I>
)
