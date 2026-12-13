type P = { size?: number; className?: string };

const base = (size = 18) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

export const Mic = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0" />
    <path d="M12 18v3" />
  </svg>
);

export const MicOff = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M15 5v5.5M9 9.5V6a3 3 0 0 1 5.6-1.5" />
    <path d="M5 11a7 7 0 0 0 10.5 6.1M19 11v.5" />
    <path d="M12 18v3" />
    <path d="M4 4l16 16" />
  </svg>
);

export const Cam = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <rect x="3" y="6" width="12" height="12" rx="3" />
    <path d="M15 11l6-3.5v9L15 13z" />
  </svg>
);

export const CamOff = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M15 10.5V9a3 3 0 0 0-3-3H6" />
    <path d="M3 8v7a3 3 0 0 0 3 3h6a3 3 0 0 0 2.4-1.2" />
    <path d="M15 13l6 3.5v-9L15 11z" />
    <path d="M4 4l16 16" />
  </svg>
);

export const Screen = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <rect x="3" y="4" width="18" height="12" rx="2.5" />
    <path d="M9 20h6M12 16v4" />
    <path d="M12 12V7.5M10 9l2-2 2 2" />
  </svg>
);

export const Board = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <rect x="3" y="4" width="18" height="13" rx="2.5" />
    <path d="M7 13c1.6-3 2.6-3 3.6-1.2S13 14 14.2 10.6 16.4 7.6 17 9" />
    <path d="M12 17v3" />
  </svg>
);

export const Chat = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M20 12.5a7.5 7.5 0 0 1-10.9 6.7L4 20l.9-4.6A7.5 7.5 0 1 1 20 12.5z" />
  </svg>
);

export const Sparkle = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M12 3.5l1.7 4.9 4.8 1.7-4.8 1.7L12 16.7l-1.7-4.9L5.5 10l4.8-1.7z" />
    <path d="M18.5 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z" />
  </svg>
);

export const Leave = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M4 14.5c0-2 3.6-3.5 8-3.5s8 1.5 8 3.5V19H4z" />
    <path d="M15.5 4.6c1 .8 1.4 2.3.9 3.7M8.5 4.6c-1 .8-1.4 2.3-.9 3.7" />
    <path d="M12 6.5v4" />
  </svg>
);

export const Copy = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <rect x="9" y="9" width="11" height="11" rx="2.5" />
    <path d="M15 6.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h.5" />
  </svg>
);

export const Send = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M4.5 12l15-7-6.2 15-2.3-6.3z" />
  </svg>
);

export const Close = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const Dot = ({ size = 6, className }: P) => (
  <svg width={size} height={size} viewBox="0 0 8 8" className={className} aria-hidden>
    <circle cx="4" cy="4" r="4" fill="currentColor" />
  </svg>
);

export const Blur = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 4.2v1.6M12 18.2v1.6M4.2 12h1.6M18.2 12h1.6M6.6 6.6l1.1 1.1M16.3 16.3l1.1 1.1M17.4 6.6l-1.1 1.1M7.7 16.3l-1.1 1.1" />
    <path d="M9.6 9.6a3.4 3.4 0 0 0 0 4.8" opacity=".45" />
  </svg>
);

export const Expand = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </svg>
);

export const Pip = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <rect x="3" y="5" width="18" height="14" rx="2.5" />
    <rect x="12" y="11" width="7" height="6" rx="1.4" />
  </svg>
);

export const Pin = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M9 4h6l-1 5 3 3v2H7v-2l3-3z" />
    <path d="M12 14v6" />
  </svg>
);

export const Sun = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" />
  </svg>
);

export const Moon = ({ size, className }: P) => (
  <svg {...base(size)} className={className} aria-hidden>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8.2 8.2 0 1 0 10.5 10.5z" />
  </svg>
);
