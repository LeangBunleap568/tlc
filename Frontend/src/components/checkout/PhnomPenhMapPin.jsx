export default function PhnomPenhMapPin({ pinTransform, label }) {
  return (
    <svg
      className="pinmap"
      viewBox="0 0 300 150"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
    >
      <rect className="pm-bg" width="300" height="150" />
      <path className="pm-grid" d="M0 38H300M0 76H300M0 114H300M60 0V150M120 0V150M180 0V150M240 0V150" />
      <path className="pm-river" d="M96 0C108 34 84 56 112 84S140 126 132 150" />
      <path className="pm-road" d="M0 100C80 90 150 70 300 60" />
      <g transform={pinTransform}>
        <path className="pm-pin" d="M0 0C-6-9-10-13-10-18a10 10 0 1120 0c0 5-4 9-10 18z" />
        <circle className="pm-dot" cy="-18" r="3.6" />
      </g>
    </svg>
  );
}
