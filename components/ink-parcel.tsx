// The diagram and the hero use the same drawing. Only the hero unties the bow.
export function InkLid({ interactive = false }: { interactive?: boolean }) {
  return (
    <>
      <path fill="var(--color-accent-deep)" d="m53 89 25-19q110 2 227-1l25 17Z" />
      <path fill="var(--color-accent)" d="M53 89q112-5 277-3l-1 38q-135-3-272 3Z" />
      <path fill="var(--color-accent-deep)" d="m291 86 39 0-1 38-39-1Z" />
      <path d="M67 99q30-3 71-2" stroke="var(--color-card)" />
      <g className={interactive ? 'parcel-lid__ribbon' : undefined}>
        <path fill="var(--color-accent-2)" d="m151 70 43 1 12 15 1 38-45 1-1-38Z" />
        <path d="m170 98 1 11" stroke="var(--color-card)" />
      </g>
      <g
        fill="var(--color-accent-2)"
        fillRule="evenodd"
        className={interactive ? 'parcel-bow' : undefined}
      >
        <path
          className={interactive ? 'parcel-bow__left' : undefined}
          d="M176 75C69 79 83-5 132 14q26 8 44 61Zm-16-13c-46-2-59-44-29-32q14 7 29 32Z"
        />
        <g className={interactive ? 'parcel-bow__right' : undefined}>
          <path d="M178 74C205-10 291 9 255 50q-22 24-77 24Zm18-13c31-1 65-37 35-30q-21 7-35 30Z" />
          <path d="m224 23 7-2" stroke="var(--color-card)" strokeWidth="3" />
        </g>
        <g className={interactive ? 'parcel-bow__knot' : undefined}>
          <path d="M161 77q-1-23 17-23 20 1 17 24-11 6-34-1Z" />
          <path d="M170 66q1-6 10-5" stroke="var(--color-card)" strokeWidth="3" />
        </g>
      </g>
    </>
  );
}

const paper = {
  viewBox: '42 0 300 300',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export function InkParcel() {
  return (
    <span className="parcel-object" aria-hidden="true">
      <svg className="parcel-body" {...paper}>
        <path fill="var(--color-accent)" d="M68 112l246-4-5 164q1 16-15 16l-198 4q-19 0-19-16Z" />
        <path fill="var(--color-accent-deep)" d="m276 113 38-5-5 164q1 16-15 16l-22 1Z" />
        <path d="m284 264 14-12m-15 21 15-13m-11 19 11-9" strokeWidth="2" />
        <path d="m85 144 3 51m1 12 1 7" stroke="var(--color-card)" strokeWidth="5" />
        <g className="parcel-body__ribbon">
          <path fill="var(--color-accent-2)" d="m162 119 45-1 3 172-45 1Z" />
          <path d="m172 143 1 39m0 12v6" stroke="var(--color-card)" />
        </g>
        <path d="M72 131q133-7 237-3" strokeWidth="8" opacity=".13" />
        <path d="M207 124q37 8 36 43" strokeWidth="2.7" />
        <g transform="rotate(12 244 187)">
          <path fill="var(--color-card)" d="m207 180 23-22h24l26 21-1 46-73 1Z" strokeWidth="3.3" />
          <circle cx="242" cy="167" r="2" />
          <path
            fill="var(--color-accent-3)"
            strokeWidth="2.6"
            d="M243 185c-10-14-32 1 0 20 33-21 10-33 0-20Z"
          />
          <path d="m224 214 37-1" strokeWidth="2" />
        </g>
        <g strokeWidth="3">
          <path
            fill="var(--color-accent)"
            d="M38 147q1 19 14 23-14 3-16 22-2-18-15-22 13-4 17-23ZM345 223q1 17 13 20-12 1-14 18-3-16-14-19 12-4 15-19Z"
          />
          <path fill="var(--color-accent-3)" d="m41 226 7 11-8 11-7-11Zm307-95 8 12-9 11-7-12Z" />
          <path d="m47 118-14-8m15-4-6-9m289 96 15-7m-14 15 10 1" />
        </g>
      </svg>
      <svg className="parcel-lid" {...paper}>
        <InkLid interactive />
        <path d="m265 44 17-16m-7 28 19-5M80 43l-15-9m23-5-6-12" strokeWidth="3.5" />
        <path
          fill="var(--color-accent)"
          strokeWidth="3"
          d="M190 7q1 10 9 13-9 2-10 14-2-11-10-14 8-2 11-13Z"
        />
      </svg>
    </span>
  );
}
