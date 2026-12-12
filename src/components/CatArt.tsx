import React from "react";

export function CatArt() {
  return (
    <svg viewBox="0 0 240 200" xmlns="http://www.w3.org/2000/svg">
      <path
        className="tail"
        d="M74 134c-36 2-58-20-48-58"
        fill="none"
        stroke="#ef8f3f"
        strokeWidth="14"
        strokeLinecap="round"
      />

      <g className="leg leg-far leg-left">
        <rect x="62" y="140" width="16" height="40" rx="8" fill="#d97f35" />
        <ellipse cx="70" cy="184" rx="14" ry="7" fill="#d97f35" />
      </g>
      <g className="leg leg-far leg-right">
        <rect x="168" y="140" width="16" height="40" rx="8" fill="#d97f35" />
        <ellipse cx="176" cy="184" rx="14" ry="7" fill="#d97f35" />
      </g>

      <ellipse cx="120" cy="122" rx="88" ry="42" fill="#ffb46b" />
      <ellipse cx="142" cy="136" rx="52" ry="26" fill="#ffe0bd" />

      <g className="leg leg-near leg-left">
        <rect x="88" y="150" width="20" height="44" rx="10" fill="#ffb46b" />
        <ellipse cx="98" cy="198" rx="16" ry="8" fill="#ffb46b" />
      </g>
      <g className="leg leg-near leg-right">
        <rect x="160" y="150" width="20" height="44" rx="10" fill="#ffb46b" />
        <ellipse cx="170" cy="198" rx="16" ry="8" fill="#ffb46b" />
      </g>

      <g className="head">
        <path className="ear ear-left" d="M95 46 84 6 130 32Z" fill="#ffb46b" />
        <path className="ear ear-right" d="M155 42 166 8 120 34Z" fill="#ffb46b" />
        <path d="M99 42 92 20 126 36Z" fill="#ff9db0" />
        <path d="M151 38 158 18 128 34Z" fill="#ff9db0" />
        <ellipse cx="125" cy="74" rx="50" ry="48" fill="#ffb46b" />
        <ellipse cx="125" cy="92" rx="28" ry="20" fill="#ffe0bd" />

        <g className="eye eye-left">
          <circle cx="103" cy="72" r="13" fill="#ffffff" />
          <circle className="pupil" cx="105" cy="72" r="7" fill="#2b1a12" />
          <circle cx="102" cy="69" r="2.4" fill="#ffffff" />
        </g>
        <g className="eye eye-right">
          <circle cx="147" cy="72" r="13" fill="#ffffff" />
          <circle className="pupil" cx="149" cy="72" r="7" fill="#2b1a12" />
          <circle cx="146" cy="69" r="2.4" fill="#ffffff" />
        </g>

        <path d="M111 84h28l-14 12z" fill="#ff7b93" />
        <path
          d="M125 96c-9 7-19 5-24-3M125 96c9 7 19 5 24-3"
          fill="none"
          stroke="#2b1a12"
          strokeWidth="3"
          strokeLinecap="round"
        />

        <g stroke="#2b1a12" strokeWidth="2.4" strokeLinecap="round" opacity=".4">
          <path d="M113 86 91 80M113 94 91 96M137 86 159 80M137 94 159 96" />
        </g>
      </g>
    </svg>
  );
}
