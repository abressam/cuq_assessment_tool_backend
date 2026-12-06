/** CUQ Lab mark: a speech bubble holding a rising bar chart. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFC66B" />
          <stop offset="1" stopColor="#FF7A59" />
        </linearGradient>
      </defs>
      <path d="M6 4h20a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4H14l-6 5v-5H6a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4z" fill="url(#logo-g)" />
      <rect x="9" y="15" width="3.2" height="5" rx="1.2" fill="#1A1446" />
      <rect x="14.4" y="11.5" width="3.2" height="8.5" rx="1.2" fill="#1A1446" />
      <rect x="19.8" y="8.5" width="3.2" height="11.5" rx="1.2" fill="#1A1446" />
    </svg>
  );
}
