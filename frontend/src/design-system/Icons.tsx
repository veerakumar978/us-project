import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const base = (props: IconProps): IconProps => ({
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.85,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
  ...props,
});

export const BrandMark = (props: IconProps) => (
  <svg viewBox="0 0 32 32" width={28} height={28} aria-hidden="true" focusable="false" {...props}>
    <defs>
      <linearGradient id="us-brand-grad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0EA5B7" />
        <stop offset="55%" stopColor="#06626E" />
        <stop offset="100%" stopColor="#12233D" />
      </linearGradient>
    </defs>
    <rect width="32" height="32" rx="9" fill="url(#us-brand-grad)" />
    <rect
      x="0.75"
      y="0.75"
      width="30.5"
      height="30.5"
      rx="8.25"
      fill="none"
      stroke="#ffffff"
      strokeOpacity="0.4"
      strokeWidth="1.5"
    />
    <path
      d="M10 9.5v7.5a6 6 0 0 0 12 0V9.5"
      fill="none"
      stroke="#ffffff"
      strokeWidth="3"
      strokeLinecap="round"
    />
    <circle cx="23.5" cy="9.5" r="2.1" fill="#A5F3FC" />
  </svg>
);

export const ConnectIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 19.2c0-3 2.7-5 6-5s6 2 6 5" />
    <circle cx="17.5" cy="9.5" r="2.4" />
    <path d="M16.5 14.5c2.4.2 4.5 1.8 4.5 4.2" />
  </svg>
);

export const BriefcaseIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <rect x="3" y="7" width="18" height="13" rx="2.5" />
    <path d="M8.5 7V5.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V7" />
    <path d="M3 12.5h18" />
  </svg>
);

export const LearnIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M3 6.5c2.8-1 6-.8 9 1.2 3-2 6.2-2.2 9-1.2v12c-2.8-1-6-.8-9 1.2-3-2-6.2-2.2-9-1.2z" />
    <path d="M12 7.7v12" />
  </svg>
);

export const JobsIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
    <path d="M8.5 11h5M11 8.5v5" />
  </svg>
);

export const ChatIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M5 18.5 3.5 21l3.7-1.2A8.8 8.8 0 1 0 5 18.5Z" />
    <path d="M8.5 11.5h7M8.5 14.5h4.5" />
  </svg>
);

export const ShieldIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M12 3 5 6v5.5c0 4.6 3 8.1 7 9.5 4-1.4 7-4.9 7-9.5V6l-7-3Z" />
    <path d="m9.2 12 1.9 1.9 3.8-3.8" />
  </svg>
);

export const SparkIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M12 3.5 14 9l5.5 2-5.5 2-2 5.5-2-5.5L4.5 11 10 9l2-5.5Z" />
  </svg>
);

export const PinIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11Z" />
    <circle cx="12" cy="10" r="2.2" />
  </svg>
);

export const CheckCircleIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8.6 12.2 2.3 2.3 4.6-4.7" />
  </svg>
);

export const LayersIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8 12 3.5Z" />
    <path d="m3.5 12 8.5 4.5 8.5-4.5" />
    <path d="m3.5 16 8.5 4.5 8.5-4.5" />
  </svg>
);

export const ActivityIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M3 12h4l2.5-6 5 12 2.5-6H21" />
  </svg>
);

export const ArrowRightIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M5 12h14m-5-5 5 5-5 5" />
  </svg>
);

export const InfoIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 10.5v5.5M12 7.6v.1" />
  </svg>
);

export const AlertIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M12 3.5 21 19.5H3L12 3.5Z" />
    <path d="M12 9.5v4.5M12 16.6v.1" />
  </svg>
);

export const UserIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <circle cx="12" cy="8.2" r="3.6" />
    <path d="M4.8 19.5c.7-3.4 3.6-5.5 7.2-5.5s6.5 2.1 7.2 5.5" />
  </svg>
);

export const MailIcon = (props: IconProps) => (
  <svg {...base(props)}>
    <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
    <path d="m4 7 8 6 8-6" />
  </svg>
);
