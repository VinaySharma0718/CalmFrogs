interface FrogProps {
  size?: number;
  framed?: boolean;
  className?: string;
  title?: string;
  /** subtle eye style */
  awake?: boolean;
}

/** The Calm Frogs mascot: a purple frog meditating on a lily pad. */
export function Frog({ size = 120, framed = false, className = '', title = 'Calm Frogs mascot', awake = false }: FrogProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={title} className={className}>
      {framed && <circle cx="100" cy="100" r="94" fill="#fff" stroke="#5B2A8A" strokeWidth="6" />}
      {/* calm lines */}
      <g stroke="#5B2A8A" strokeWidth="4" strokeLinecap="round">
        <line x1="100" y1="22" x2="100" y2="34" />
        <line x1="80" y1="27" x2="85" y2="37" />
        <line x1="120" y1="27" x2="115" y2="37" />
      </g>
      {/* water ripples */}
      <g fill="none" stroke="#B48DDD" strokeWidth="3" strokeLinecap="round">
        <path d="M30 160 q20 6 40 2" />
        <path d="M130 162 q20 4 40 -2" />
      </g>
      {/* lotus left */}
      <g transform="translate(40 136)">
        <path d="M0 10 q-10 -4 -14 -12 q10 0 14 6z" fill="#9260C7" />
        <path d="M0 10 q10 -4 14 -12 q-10 0 -14 6z" fill="#9260C7" />
        <path d="M0 10 q-6 -10 0 -20 q6 10 0 20z" fill="#B48DDD" />
      </g>
      <g transform="translate(160 136)">
        <path d="M0 10 q-10 -4 -14 -12 q10 0 14 6z" fill="#9260C7" />
        <path d="M0 10 q10 -4 14 -12 q-10 0 -14 6z" fill="#9260C7" />
        <path d="M0 10 q-6 -10 0 -20 q6 10 0 20z" fill="#B48DDD" />
      </g>
      {/* lily pad */}
      <ellipse cx="100" cy="152" rx="58" ry="13" fill="#5B2A8A" />
      <g stroke="#9260C7" strokeWidth="2" fill="none" opacity="0.8">
        <path d="M100 152 L64 158" />
        <path d="M100 152 L84 164" />
        <path d="M100 152 L116 164" />
        <path d="M100 152 L136 158" />
      </g>
      {/* body */}
      <ellipse cx="100" cy="114" rx="33" ry="30" fill="#7136A8" />
      <ellipse cx="100" cy="118" rx="20" ry="22" fill="#DDBFF3" />
      {/* arms */}
      <path d="M72 104 q-12 10 -10 26" stroke="#7136A8" strokeWidth="10" strokeLinecap="round" fill="none" />
      <path d="M128 104 q12 10 10 26" stroke="#7136A8" strokeWidth="10" strokeLinecap="round" fill="none" />
      <circle cx="61" cy="131" r="7" fill="#7136A8" />
      <circle cx="61" cy="131" r="2.6" fill="#fff" />
      <circle cx="139" cy="131" r="7" fill="#7136A8" />
      <circle cx="139" cy="131" r="2.6" fill="#fff" />
      {/* crossed legs */}
      <ellipse cx="84" cy="140" rx="26" ry="9" fill="#62299A" />
      <ellipse cx="116" cy="140" rx="26" ry="9" fill="#6A2FA0" />
      {/* head */}
      <circle cx="80" cy="60" r="14" fill="#7136A8" />
      <circle cx="120" cy="60" r="14" fill="#7136A8" />
      <ellipse cx="100" cy="76" rx="38" ry="24" fill="#7136A8" />
      <ellipse cx="76" cy="54" rx="5" ry="3" fill="#fff" opacity="0.35" />
      <ellipse cx="116" cy="54" rx="5" ry="3" fill="#fff" opacity="0.35" />
      {awake ? (
        <g fill="#2E1549">
          <circle cx="80" cy="62" r="4" />
          <circle cx="120" cy="62" r="4" />
        </g>
      ) : (
        <g stroke="#2E1549" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M73 62 q7 5 14 0" />
          <path d="M113 62 q7 5 14 0" />
        </g>
      )}
      <ellipse cx="72" cy="78" rx="6" ry="3.5" fill="#C99AEB" />
      <ellipse cx="128" cy="78" rx="6" ry="3.5" fill="#C99AEB" />
      <path d="M90 82 q10 8 20 0" stroke="#2E1549" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function FrogMark({ size = 36 }: { size?: number }) {
  return <Frog size={size} framed title="Calm Frogs logo" />;
}
