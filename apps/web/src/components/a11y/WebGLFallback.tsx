export function WebGLFallback({ reason }: { reason?: string }) {
  return (
    <div
      className="flex h-full w-full items-center justify-center p-6"
      role="img"
      aria-label={reason ?? 'J.A.R.V.I.S. holographic core 2D fallback'}
    >
      <div className="relative flex h-64 w-64 items-center justify-center sm:h-80 sm:w-80">
        <svg viewBox="0 0 240 240" className="h-full w-full" aria-hidden="true">
          <circle
            cx="120"
            cy="120"
            r="102"
            fill="none"
            stroke="#00E5FF"
            strokeOpacity="0.28"
            strokeWidth="1.5"
            strokeDasharray="10 6"
          />
          <circle
            cx="120"
            cy="120"
            r="80"
            fill="none"
            stroke="#00E5FF"
            strokeOpacity="0.55"
            strokeWidth="2"
          />
          <circle
            cx="120"
            cy="120"
            r="56"
            fill="none"
            stroke="#FFB020"
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeDasharray="4 8"
          />
          <circle
            cx="120"
            cy="120"
            r="34"
            fill="#00E5FF"
            fillOpacity="0.16"
            stroke="#5CF0FF"
            strokeWidth="2.5"
          />
        </svg>
        <span className="font-display absolute text-xs tracking-[0.2em] text-[#94C5DB] uppercase">
          2D Hologram Core
        </span>
      </div>
    </div>
  );
}
