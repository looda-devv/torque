/**
 * Inline icon set — 20x20 on a 24 viewBox, 1.6 stroke, currentColor.
 * Kept local so the app ships no icon dependency.
 */
type Props = { className?: string };

const base = (className?: string) => ({
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className: className ?? "h-[18px] w-[18px]",
  "aria-hidden": true,
});

export const IconGauge = ({ className }: Props) => (
  <svg {...base(className)}>
    <path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
    <path d="m13.5 10.5 4-4" />
    <path d="M4.2 18a9 9 0 1 1 15.6 0" />
  </svg>
);

export const IconAsset = ({ className }: Props) => (
  <svg {...base(className)}>
    <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
    <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
  </svg>
);

export const IconTicket = ({ className }: Props) => (
  <svg {...base(className)}>
    <path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1.5a2.5 2.5 0 0 0 0 5V16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-1.5a2.5 2.5 0 0 0 0-5V8Z" />
    <path d="M13 6v2M13 11v2M13 16v2" strokeDasharray="0.1 3.2" />
  </svg>
);

export const IconParts = ({ className }: Props) => (
  <svg {...base(className)}>
    <path d="M3 7.5 12 3l9 4.5-9 4.5-9-4.5Z" />
    <path d="m3 12 9 4.5L21 12M3 16.5 12 21l9-4.5" />
  </svg>
);

export const IconReport = ({ className }: Props) => (
  <svg {...base(className)}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </svg>
);

export const IconPlus = ({ className }: Props) => (
  <svg {...base(className)}><path d="M12 5v14M5 12h14" /></svg>
);

export const IconX = ({ className }: Props) => (
  <svg {...base(className)}><path d="M18 6 6 18M6 6l12 12" /></svg>
);

export const IconCheck = ({ className }: Props) => (
  <svg {...base(className)}><path d="m4 12.5 5 5L20 6.5" /></svg>
);

export const IconPlay = ({ className }: Props) => (
  <svg {...base(className)}><path d="M7 5.5v13l11-6.5-11-6.5Z" /></svg>
);

export const IconArrowLeft = ({ className }: Props) => (
  <svg {...base(className)}><path d="M19 12H5m0 0 6-6m-6 6 6 6" /></svg>
);

export const IconArrowRight = ({ className }: Props) => (
  <svg {...base(className)}><path d="M5 12h14m0 0-6-6m6 6-6 6" /></svg>
);

export const IconChevronRight = ({ className }: Props) => (
  <svg {...base(className)}><path d="m9 5 7 7-7 7" /></svg>
);

export const IconSearch = ({ className }: Props) => (
  <svg {...base(className)}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
);

export const IconAlert = ({ className }: Props) => (
  <svg {...base(className)}>
    <path d="M12 3.8 2.9 19.2A1 1 0 0 0 3.8 20.7h16.4a1 1 0 0 0 .9-1.5L12 3.8Z" />
    <path d="M12 9.5v4.2M12 17h.01" />
  </svg>
);

export const IconDownload = ({ className }: Props) => (
  <svg {...base(className)}><path d="M12 3v12m0 0 4.5-4.5M12 15l-4.5-4.5M4 19h16" /></svg>
);

export const IconLogout = ({ className }: Props) => (
  <svg {...base(className)}>
    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
    <path d="M10 16.5 14.5 12 10 7.5M14 12H3" />
  </svg>
);

export const IconMenu = ({ className }: Props) => (
  <svg {...base(className)}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);

export const IconTrash = ({ className }: Props) => (
  <svg {...base(className)}>
    <path d="M4 7h16M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7" />
    <path d="M6.5 7 7.4 19a1.6 1.6 0 0 0 1.6 1.5h6a1.6 1.6 0 0 0 1.6-1.5L17.5 7" />
  </svg>
);

export const IconClock = ({ className }: Props) => (
  <svg {...base(className)}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 1.8" /></svg>
);

export const IconWrench = ({ className }: Props) => (
  <svg {...base(className)}>
    <path d="M15.2 3.5a5.5 5.5 0 0 0-6.6 7l-5 5a2 2 0 0 0 2.9 2.9l5-5a5.5 5.5 0 0 0 7-6.6L15.6 9.7 14.3 8.4l2.9-2.9-2-2Z" />
  </svg>
);

export const IconSpark = ({ className }: Props) => (
  <svg {...base(className)}>
    <path d="M12 3v3.5M12 17.5V21M3 12h3.5M17.5 12H21M5.6 5.6l2.5 2.5M15.9 15.9l2.5 2.5M18.4 5.6l-2.5 2.5M8.1 15.9l-2.5 2.5" />
  </svg>
);
