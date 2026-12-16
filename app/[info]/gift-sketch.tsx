/** Decorative ink drawing. The steps alongside it carry the full explanation. */
export function GiftSketch() {
  return (
    <svg
      className="gift-sketch"
      viewBox="0 0 420 402"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g strokeWidth="2.6">
        <path d="M82 373q85-17 258-5M110 380q70-8 154-5m12 0 23 1" opacity=".45" />
        <path d="M98 372q102-7 218-5" strokeWidth="9" opacity=".1" />
      </g>
      {/* The rim behind the gifts */}
      <path fill="var(--color-sand)" d="M80 234q100-15 251-1l-36 51-187 12Z" />
      <g className="sketch-contents">
        {/* The little notebook */}
        <g transform="rotate(13 272 208)">
          <path fill="var(--color-card)" d="M222 163q-2-13 13-13h76q8 0 9 7l2 113-100 3Z" />
          <path d="m229 157 84-1" strokeWidth="2" />
          <path fill="var(--color-sugar)" d="M221 165q0-7 9-5l85 1q9 0 8 10l1 100-103 4Z" />
          <path d="m235 161 2 95m73-93 1 87" strokeWidth="3" />
          <path fill="var(--color-card)" d="m249 181 47 1-1 26-46-2Z" strokeWidth="2.7" />
          <path d="m256 191 32 1m-28 6 24 1" strokeWidth="2" />
          <path fill="var(--color-accent-3)" d="M279 158v-22l9 6 7-7 1 23Z" strokeWidth="3" />
        </g>
        {/* A sprig of leaves */}
        <path d="M204 261Q221 196 192 151" />
        <path
          fill="var(--color-mint)"
          d="M201 172q-33-2-34-39 36 6 34 39Zm8 20q-5-32 29-46-1 31-29 46Z"
        />
        <path fill="var(--color-leaf)" d="M207 221q7-26 36-28-6 28-36 28Z" />
        <path d="m183 151 16 20m25-5-13 23" strokeWidth="2.3" />
        {/* A heart mug */}
        <g transform="rotate(-13 146 216)">
          <path
            fill="var(--color-accent-3)"
            fillRule="evenodd"
            d="M115 193c-59-32-64 50 0 45Zm-1 13c-36-18-38 21 0 19Z"
          />
          <path fill="var(--color-accent-3)" d="M106 180q-2 64 14 73t62 2q18-4 17-75Z" />
          <ellipse cx="152" cy="180" rx="46" ry="10" fill="var(--color-card)" />
          <path d="M124 182q24-7 55-1" strokeWidth="2.5" />
          <path
            fill="var(--color-card)"
            strokeWidth="3"
            d="M153 206c-13-17-35 2 0 24 34-21 15-41 0-24Z"
          />
          <path d="M187 199q1 7-2 17" stroke="var(--color-card)" strokeWidth="3.5" />
        </g>
      </g>
      {/* Folded paper, box and ribbon */}
      <path
        fill="var(--color-card)"
        strokeWidth="3"
        d="m79 249-14-40 32 9 20 25 16-9 32 20 42-18 32 16 27-19 12 9 25-23 14 9 29-16-18 46Z"
      />
      <path
        fill="var(--color-accent)"
        d="M80 234q74 10 152 3l99-4-6 114q-1 14-15 14l-194 6q-21 2-23-15Z"
      />
      <path fill="var(--color-accent-deep)" d="m291 235 40-2-6 114q-1 14-15 14l-21 1Z" />
      <path fill="var(--color-accent-2)" d="m166 240 45-1 4 125-43 2Z" />
      <path
        d="M177 250q0 38 3 58m0 10 1 9M103 251l4 40m2 9 1 6"
        stroke="var(--color-card)"
        strokeWidth="4.5"
      />
      <path d="m301 339 15-13m-15 21 14-12m-10 16 10-8" strokeWidth="2" opacity=".6" />
      <path d="M212 239q43 1 46 35" strokeWidth="2.6" />
      <g transform="rotate(13 260 294)">
        <path fill="var(--color-card)" d="m240 282 13-14h15l14 14-1 41-42-1Z" strokeWidth="3" />
        <circle cx="260" cy="277" r="2" />
        <path
          fill="var(--color-accent-3)"
          d="M260 296c-9-12-22 1 0 15 22-15 8-27 0-15Z"
          strokeWidth="2.4"
        />
      </g>
      <g className="sketch-lid">
        <g transform="rotate(-10 190 94)">
          <path fill="var(--color-accent-deep)" d="m53 89 25-19q110 2 227-1l25 17Z" />
          <path fill="var(--color-accent)" d="M53 89q112-5 277-3l-1 38q-135-3-272 3Z" />
          <path fill="var(--color-accent-deep)" d="m291 86 39 0-1 38-39-1Z" />
          <path fill="var(--color-accent-2)" d="m151 70 43 1 12 15 1 38-45 1-1-38Z" />
          <path d="M67 99q30-3 71-2m32 1 1 11" stroke="var(--color-card)" />
          <path
            fill="var(--color-accent-2)"
            fillRule="evenodd"
            d="M176 75C69 79 83-5 132 14q26 8 44 61Zm-16-13c-46-2-59-44-29-32q14 7 29 32ZM178 74C205-10 291 9 255 50q-22 24-77 24Zm18-13c31-1 65-37 35-30q-21 7-35 30Z"
          />
          <path fill="var(--color-accent-2)" d="M161 77q-1-23 17-23 20 1 17 24-11 6-34-1Z" />
          <path d="M170 66q1-6 10-5m44-38 7-2" stroke="var(--color-card)" strokeWidth="3" />
        </g>
      </g>
      <g className="sketch-glints" strokeWidth="3">
        <path
          fill="var(--color-accent)"
          d="M56 138q1 19 15 23-14 1-17 21-2-17-15-21 13-4 17-23Zm305 41q1 15 13 18-11 2-14 17-1-14-12-17 11-3 13-18ZM64 297q2 14 11 17-11 2-12 16-2-14-13-16 11-3 14-17Z"
        />
        <path
          fill="var(--color-accent-3)"
          d="m351 88 7 12-8 12-8-12Zm6 176 8 11-8 11-8-11ZM82 66l5 8-6 8-5-9Z"
        />
        <path d="m60 274-18-3m9-17 13 6m-9 24 10-3m284 36 17 6m-19 6 10 10m-12-32 16-4M267 42l13-15m-2 25 17-6" />
        <path d="M193 29q6-14 17-17" strokeWidth="2.5" />
      </g>
    </svg>
  );
}
