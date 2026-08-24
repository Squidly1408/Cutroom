interface Props {
  size?: number;
  className?: string;
}

/**
 * The Cutroom mark: a play triangle sliced by a diagonal cut, on the
 * accent → violet → hot gradient used throughout the UI.
 */
export default function Logo({ size = 22, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cutroom-logo-g" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5cc8ff" />
          <stop offset="55%" stopColor="#7d5cff" />
          <stop offset="100%" stopColor="#ff5d73" />
        </linearGradient>
        <mask id="cutroom-logo-cut">
          <rect x="0" y="0" width="32" height="32" fill="#fff" />
          <rect x="14.5" y="3" width="3" height="26" fill="#000" transform="rotate(20 16 16)" />
        </mask>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="7" fill="url(#cutroom-logo-g)" />
      <polygon points="11,9 11,23 23,16" fill="#f4faff" mask="url(#cutroom-logo-cut)" />
    </svg>
  );
}
