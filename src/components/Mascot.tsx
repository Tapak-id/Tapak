import { useId } from "react";

// Maskot "Beka": rumah bulat yang ramah. Dipakai sebagai logo dan ilustrasi.
export function Mascot({ size = 32, className = "" }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" className={className} style={{ flex: "none" }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5E93FF" />
          <stop offset="1" stopColor="#0050FD" />
        </linearGradient>
      </defs>
      <rect x="80" y="14" width="13" height="24" rx="4" fill="#0038B8" />
      <path d="M60 8C66 8 70 11 76 16L101 38C107 43 109 49 109 57V92C109 104 101 113 89 113H31C19 113 11 104 11 92V57C11 49 13 43 19 38L44 16C50 11 54 8 60 8Z" fill={`url(#${id})`} />
      <ellipse cx="40" cy="38" rx="14" ry="8" fill="#fff" opacity=".22" transform="rotate(-30 40 38)" />
      <ellipse cx="45" cy="66" rx="9" ry="11" fill="#fff" />
      <ellipse cx="75" cy="66" rx="9" ry="11" fill="#fff" />
      <circle cx="46.5" cy="68" r="5" fill="#061233" />
      <circle cx="76.5" cy="68" r="5" fill="#061233" />
      <circle cx="48" cy="66" r="1.6" fill="#fff" />
      <circle cx="78" cy="66" r="1.6" fill="#fff" />
      <path d="M52 85Q60 92 68 85" stroke="#061233" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <ellipse cx="33" cy="82" rx="6" ry="4" fill="#9DBBFF" opacity=".7" />
      <ellipse cx="87" cy="82" rx="6" ry="4" fill="#9DBBFF" opacity=".7" />
    </svg>
  );
}

export function Brand({ size = 32 }: { size?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      <Mascot size={size} />
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, color: "var(--color-navy)" }}>Tapak</span>
    </span>
  );
}
