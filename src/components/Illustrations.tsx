import type { MoodKey } from '../lib/types';

/** Big, friendly sitting frog used in the dashboard hero. */
export function FrogSitting({ className = '', size = 220 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 240 210" width={size} height={(size * 210) / 240} className={className} role="img" aria-label="Calm frog mascot">
      {/* calm sparkle lines */}
      <g stroke="#C9A7EE" strokeWidth="5" strokeLinecap="round" opacity="0.9">
        <path d="M30 70 l16 8" />
        <path d="M24 100 l18 0" />
        <path d="M38 40 l12 12" />
        <path d="M210 70 l-16 8" />
        <path d="M216 100 l-18 0" />
        <path d="M202 40 l-12 12" />
      </g>
      {/* shadow / lily pad */}
      <ellipse cx="120" cy="196" rx="86" ry="10" fill="#2E1352" opacity="0.35" />
      {/* back legs */}
      <ellipse cx="62" cy="170" rx="34" ry="24" fill="#6A33A3" />
      <ellipse cx="178" cy="170" rx="34" ry="24" fill="#6A33A3" />
      <path d="M36 190 q10 -8 30 -4 q-6 8 -30 4z" fill="#5A2A8E" />
      <path d="M204 190 q-10 -8 -30 -4 q6 8 30 4z" fill="#5A2A8E" />
      {/* body */}
      <path d="M58 182 C52 122 82 96 120 96 C158 96 188 122 182 182 Z" fill="#7B40B5" />
      <path d="M84 184 C82 142 98 120 120 120 C142 120 158 142 156 184 Z" fill="#E9D8FA" />
      {/* front arms */}
      <path d="M82 128 q-8 30 4 56" stroke="#7B40B5" strokeWidth="16" strokeLinecap="round" fill="none" />
      <path d="M158 128 q8 30 -4 56" stroke="#7B40B5" strokeWidth="16" strokeLinecap="round" fill="none" />
      <g fill="#6A33A3">
        <ellipse cx="84" cy="188" rx="14" ry="6" />
        <ellipse cx="156" cy="188" rx="14" ry="6" />
      </g>
      {/* head */}
      <circle cx="86" cy="46" r="26" fill="#7B40B5" />
      <circle cx="154" cy="46" r="26" fill="#7B40B5" />
      <ellipse cx="120" cy="74" rx="66" ry="40" fill="#7B40B5" />
      <ellipse cx="80" cy="36" rx="9" ry="5" fill="#fff" opacity="0.3" />
      <ellipse cx="148" cy="36" rx="9" ry="5" fill="#fff" opacity="0.3" />
      {/* closed eyes */}
      <g stroke="#2A0F48" strokeWidth="4.5" strokeLinecap="round" fill="none">
        <path d="M72 50 q14 10 28 0" />
        <path d="M140 50 q14 10 28 0" />
      </g>
      {/* cheeks + smile */}
      <ellipse cx="74" cy="78" rx="11" ry="6.5" fill="#D9A6F2" opacity="0.9" />
      <ellipse cx="166" cy="78" rx="11" ry="6.5" fill="#D9A6F2" opacity="0.9" />
      <path d="M104 80 q16 14 32 0" stroke="#2A0F48" strokeWidth="4.5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Collegiate campus silhouette (tower + hall + trees). */
export function CampusScene({ className = '', tone = 'light' }: { className?: string; tone?: 'light' | 'dark' }) {
  const c = tone === 'light'
    ? { far: '#8E5CC6', mid: '#A57AD3', near: '#B996DF', win: '#7A47B2', tree: '#7E4CB8' }
    : { far: '#3A1B62', mid: '#4A2577', near: '#55308A', win: '#2C1150', tree: '#3F1E69' };
  return (
    <svg viewBox="0 0 600 240" className={className} preserveAspectRatio="xMaxYMax meet" aria-hidden>
      {/* back trees */}
      <g fill={c.tree}>
        <circle cx="40" cy="200" r="34" />
        <circle cx="80" cy="186" r="40" />
        <circle cx="560" cy="196" r="36" />
        <circle cx="520" cy="206" r="30" />
      </g>
      {/* left wing */}
      <g fill={c.far}>
        <rect x="120" y="140" width="130" height="100" />
        <path d="M120 140 l65 -40 l65 40z" />
      </g>
      {/* right wing */}
      <g fill={c.far}>
        <rect x="370" y="130" width="150" height="110" />
        <path d="M370 130 l75 -42 l75 42z" />
      </g>
      {/* central hall */}
      <g fill={c.mid}>
        <rect x="220" y="120" width="180" height="120" />
        <path d="M220 120 l90 -46 l90 46z" />
      </g>
      {/* tower */}
      <g fill={c.near}>
        <rect x="282" y="40" width="56" height="200" />
        <path d="M276 44 l34 -44 l34 44z" />
        <rect x="276" y="38" width="68" height="10" />
      </g>
      {/* windows */}
      <g fill={c.win}>
        <path d="M300 70 a10 10 0 0 1 20 0 v22 h-20z" />
        <path d="M300 118 a10 10 0 0 1 20 0 v22 h-20z" />
        {[236, 262, 352, 378].map((x) => <path key={x} d={`M${x} 150 a7 7 0 0 1 14 0 v22 h-14z`} />)}
        {[136, 160, 184, 208].map((x) => <rect key={x} x={x} y="164" width="12" height="20" rx="6" />)}
        {[392, 418, 444, 470, 496].map((x) => <rect key={x} x={x} y="160" width="12" height="20" rx="6" />)}
        <path d="M296 200 a14 14 0 0 1 28 0 v40 h-28z" />
      </g>
      {/* front trees */}
      <g fill={c.tree}>
        <circle cx="160" cy="226" r="26" />
        <circle cx="196" cy="232" r="20" />
        <circle cx="440" cy="228" r="24" />
        <circle cx="476" cy="232" r="20" />
      </g>
    </svg>
  );
}

export function Leaves({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <path d="M70 118 C60 90 62 60 92 22 C108 60 100 96 70 118Z" fill="#7FB77A" />
      <path d="M70 118 C76 86 84 58 92 22" stroke="#4E8A4A" strokeWidth="2" fill="none" />
      <path d="M58 118 C36 104 20 84 14 52 C44 62 60 86 58 118Z" fill="#A3CF98" />
      <path d="M58 118 C46 96 30 72 14 52" stroke="#6FA765" strokeWidth="2" fill="none" />
    </svg>
  );
}

export function LotusScene({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 140" className={className} aria-hidden>
      <ellipse cx="60" cy="128" rx="54" ry="10" fill="#7FB77A" opacity="0.7" />
      <ellipse cx="150" cy="132" rx="40" ry="8" fill="#A3CF98" opacity="0.7" />
      <g transform="translate(120 112)">
        <path d="M0 0 C-40 -6 -56 -30 -58 -44 C-30 -40 -12 -24 0 0Z" fill="#B48DDD" />
        <path d="M0 0 C40 -6 56 -30 58 -44 C30 -40 12 -24 0 0Z" fill="#B48DDD" />
        <path d="M0 0 C-26 -14 -34 -50 -26 -74 C-6 -56 2 -30 0 0Z" fill="#9260C7" />
        <path d="M0 0 C26 -14 34 -50 26 -74 C6 -56 -2 -30 0 0Z" fill="#9260C7" />
        <path d="M0 0 C-14 -30 -12 -70 0 -92 C12 -70 14 -30 0 0Z" fill="#7136A8" />
      </g>
      <g transform="translate(40 124) scale(0.45)">
        <path d="M0 0 C-26 -14 -34 -50 -26 -74 C-6 -56 2 -30 0 0Z" fill="#B48DDD" />
        <path d="M0 0 C26 -14 34 -50 26 -74 C6 -56 -2 -30 0 0Z" fill="#B48DDD" />
        <path d="M0 0 C-14 -30 -12 -70 0 -92 C12 -70 14 -30 0 0Z" fill="#9260C7" />
      </g>
    </svg>
  );
}

const FACE: Record<MoodKey, { fill: string; ring: string; mouth: string; brows?: string }> = {
  great: { fill: '#A8DBA0', ring: '#6FA765', mouth: 'M13 24 q7 8 14 0' },
  good: { fill: '#F8D96E', ring: '#D9B23A', mouth: 'M14 24 q6 5 12 0' },
  okay: { fill: '#F6E39A', ring: '#D8BF5A', mouth: 'M14 25 h12' },
  low: { fill: '#F5AE82', ring: '#D98552', mouth: 'M14 27 q6 -5 12 0', brows: 'M11 13 l5 2 M29 13 l-5 2' },
  rough: { fill: '#F2826E', ring: '#D45A45', mouth: 'M13 28 q7 -8 14 0', brows: 'M11 12 l6 3 M29 12 l-6 3' },
};

export function MoodFace({ mood, size = 48, className = '' }: { mood: MoodKey; size?: number; className?: string }) {
  const f = FACE[mood];
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={className} aria-hidden>
      <defs>
        <radialGradient id={`face-${mood}`} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="60%" stopColor={f.fill} />
          <stop offset="100%" stopColor={f.ring} />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill={`url(#face-${mood})`} />
      <g fill="#3B2A1A">
        <ellipse cx="14.5" cy="17" rx="1.9" ry="2.3" />
        <ellipse cx="25.5" cy="17" rx="1.9" ry="2.3" />
      </g>
      {f.brows && <path d={f.brows} stroke="#3B2A1A" strokeWidth="1.6" strokeLinecap="round" />}
      <path d={f.mouth} stroke="#3B2A1A" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}
