import type { Status } from "@/lib/i18n";

/** Illustrated tutor. The mouth animates while `status` is "talking". */
export function Avatar({ status, label }: { status: Status; label: string }) {
  return (
    <svg className={`avatar ${status}`} viewBox="0 0 240 260" role="img" aria-label={label}>
      <defs>
        <linearGradient id="avatar-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe7c7" />
          <stop offset="1" stopColor="#ffc9a3" />
        </linearGradient>
      </defs>
      <circle cx="120" cy="130" r="118" fill="url(#avatar-bg)" />
      {/* hair back */}
      <path d="M52 120 C40 50 95 22 125 24 C175 26 205 70 192 135 C196 175 200 205 186 232 L60 232 C44 200 48 160 52 120 Z" fill="#3b2219" />
      {/* neck, shoulders, top */}
      <path d="M103 172 L103 196 C80 200 52 212 40 250 L200 250 C188 212 160 200 137 196 L137 172 Z" fill="#e8a882" />
      <path d="M40 250 C52 214 82 202 104 198 C110 212 130 212 136 198 C158 202 188 214 200 250 Z" fill="#c2410c" />
      {/* face */}
      <ellipse cx="120" cy="118" rx="52" ry="62" fill="#f2bb96" />
      {/* ears and earrings */}
      <ellipse cx="68" cy="124" rx="7" ry="11" fill="#e8a882" />
      <ellipse cx="172" cy="124" rx="7" ry="11" fill="#e8a882" />
      <circle cx="68" cy="140" r="4" fill="#f5c542" />
      <circle cx="172" cy="140" r="4" fill="#f5c542" />
      {/* fringe */}
      <path d="M66 112 C62 64 100 46 128 50 C160 54 180 80 176 112 C166 88 146 72 122 70 C104 80 86 92 66 112 Z" fill="#4a2a1f" />
      {/* brows */}
      <path className="brow" d="M88 98 Q100 91 111 97" stroke="#3b2219" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path className="brow" d="M129 97 Q140 91 152 98" stroke="#3b2219" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {/* eyes */}
      <g className="eyes">
        <ellipse cx="100" cy="114" rx="7" ry="8" fill="#fff" />
        <ellipse cx="140" cy="114" rx="7" ry="8" fill="#fff" />
        <circle cx="101" cy="115" r="4.5" fill="#4b2e1e" />
        <circle cx="141" cy="115" r="4.5" fill="#4b2e1e" />
        <circle cx="102.5" cy="113" r="1.4" fill="#fff" />
        <circle cx="142.5" cy="113" r="1.4" fill="#fff" />
      </g>
      {/* cheeks and nose */}
      <ellipse cx="88" cy="138" rx="9" ry="5" fill="#f08a7a" opacity=".35" />
      <ellipse cx="152" cy="138" rx="9" ry="5" fill="#f08a7a" opacity=".35" />
      <path d="M120 120 Q116 134 121 138" stroke="#c98563" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* mouth: closed smile, and an open shape shown while talking */}
      <path className="mouth-closed" d="M104 154 Q120 166 136 154" stroke="#a63a3a" strokeWidth="4" fill="none" strokeLinecap="round" />
      <g className="mouth-open">
        <ellipse cx="120" cy="157" rx="13" ry="8" fill="#7a1f2b" />
        <ellipse cx="120" cy="162" rx="7" ry="3" fill="#e86a7a" />
        <rect x="110" y="149" width="20" height="4" rx="2" fill="#fff" />
      </g>
    </svg>
  );
}
