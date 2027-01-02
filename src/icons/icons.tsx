import type { SVGProps } from 'react';

/** Hand-drawn line icons, one stroke weight, drawn for this app. */
type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 24, children, ...rest }: P) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

/** Mihrab arch with a hanging lamp — "today". */
export const MihrabIcon = (p: P) => (
  <Svg {...p}>
    <path d="M5 21V10.5C5 6.4 8.1 3.6 12 2.5c3.9 1.1 7 3.9 7 8V21" />
    <path d="M3 21h18" />
    <path d="M12 7v3" />
    <path d="M10.5 10h3l-.6 3h-1.8z" />
  </Svg>
);

/** Mushaf resting open on a rahl (folding stand). */
export const RahlIcon = (p: P) => (
  <Svg {...p}>
    <path d="M12 7.5C10 6 7 5.5 3.5 6v8c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V6C17 5.5 14 6 12 7.5z" />
    <path d="M12 7.5v8" />
    <path d="M6 21l6-5.5 6 5.5" />
  </Svg>
);

/** Eight-pointed star (khatam), one per memorized page. */
export const StarIcon = (p: P) => (
  <Svg {...p}>
    <path d="M12 2.5l2.7 2.8h3.9v3.9L21.5 12l-2.9 2.8v3.9h-3.9L12 21.5l-2.7-2.8H5.4v-3.9L2.5 12l2.9-2.8V5.3h3.9z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);

/** Three arches of an arcade — the riwaq. */
export const RiwaqIcon = (p: P) => (
  <Svg {...p}>
    <path d="M2.5 20.5v-8c0-2.2 1.2-3.6 3.2-4.7 2 1.1 3.2 2.5 3.2 4.7v8" />
    <path d="M8.9 20.5V10c0-2.6 1.1-4.3 3.1-5.7 2 1.4 3.1 3.1 3.1 5.7v10.500" />
    <path d="M15.100 12.500c0-2.200 1.200-3.600 3.200-4.700 2 1.100 3.200 2.500 3.200 4.700v8" />
    <path d="M1.500 20.500h21" />
  </Svg>
);

export const LockIcon = (p: P) => (
  <Svg {...p}>
    <path d="M6 11h12v9H6z" />
    <path d="M8.500 11V8a3.500 3.500 0 0 1 7 0v3" />
    <path d="M12 14.500v2" />
  </Svg>
);

/** Ear with sound — listen. */
export const EarIcon = (p: P) => (
  <Svg {...p}>
    <path d="M7 9.500a5 5 0 0 1 10 0c0 3.500-3.500 4.200-3.500 7.500a3 3 0 0 1-5.500 1.500" />
    <path d="M10 10a2.200 2.200 0 0 1 4.200-.8" />
  </Svg>
);

export const HintIcon = (p: P) => (
  <Svg {...p}>
    <path d="M9 17.500h6M10 20.500h4" />
    <path d="M8.500 14.500a6 6 0 1 1 7 0c-.7.500-.5 1.500-.5 3H9c0-1.500.2-2.500-.5-3z" />
  </Svg>
);

/** Palm tree — stories. */
export const PalmIcon = (p: P) => (
  <Svg {...p}>
    <path d="M12.5 21c.3-4.5-.2-8.5-1-12" />
    <path d="M11.5 9C9.5 6 6 5.5 3.5 7c2.5-.2 4.6.6 6 2.5" />
    <path d="M11.5 9c1-3.3 4.2-5 7.5-4-2.3.5-4 1.8-5 3.8" />
    <path d="M11.5 9c-3-.6-6 .7-7.5 3.5 2-1.3 4.2-1.8 6.5-1.3" />
    <path d="M11.5 9c3-.8 6.3.2 8 3-2.2-1.2-4.5-1.5-6.7-1" />
    <path d="M8 21h9" />
  </Svg>
);

/** Prayer beads — progress (counting). */
export const BeadsIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="4" r="1.6" />
    <circle cx="17" cy="6" r="1.6" />
    <circle cx="19.5" cy="11" r="1.6" />
    <circle cx="17.5" cy="16" r="1.6" />
    <circle cx="7" cy="6" r="1.6" />
    <circle cx="4.5" cy="11" r="1.6" />
    <circle cx="6.5" cy="16" r="1.6" />
    <path d="M12 17.5v2.5" />
    <path d="M10.5 22h3l-1.5-2z" />
  </Svg>
);

/** Ramadan-style lantern — streak. `lit` fills the flame. */
export const LanternIcon = ({ lit, ...p }: P & { lit?: boolean }) => (
  <Svg {...p}>
    <path d="M12 1.5v2" />
    <path d="M9 3.5h6l1 3H8z" />
    <path d="M8 6.5c-1.5 2-2 4.5-2 7 0 2.5 1 4.5 2.5 5.5h7c1.5-1 2.5-3 2.5-5.5 0-2.5-.5-5-2-7" />
    <path d="M9.5 6.5c-.7 2-1 4.5-1 7s.4 4.2 1 5.5M14.5 6.5c.7 2 1 4.5 1 7s-.4 4.2-1 5.5" />
    <path d="M9 19l.5 2.5h5L15 19" />
    <path
      d="M12 10.5c1 1.2 1.6 2.1 1.6 3.1a1.6 1.6 0 0 1-3.2 0c0-1 .6-1.9 1.6-3.1z"
      fill={lit ? 'currentColor' : 'none'}
    />
  </Svg>
);

export const PlayIcon = (p: P) => (
  <Svg {...p}>
    <path d="M17.5 12L7 18.5v-13z" fill="currentColor" />
  </Svg>
);

export const PauseIcon = (p: P) => (
  <Svg {...p}>
    <path d="M8 5v14M16 5v14" strokeWidth={3} />
  </Svg>
);

export const RepeatIcon = (p: P) => (
  <Svg {...p}>
    <path d="M4 11V9a3 3 0 0 1 3-3h12" />
    <path d="M16 3l3 3-3 3" />
    <path d="M20 13v2a3 3 0 0 1-3 3H5" />
    <path d="M8 21l-3-3 3-3" />
  </Svg>
);

/** Eye with a veil — hide-words (tasmee') mode. */
export const BackIcon = (p: P) => (
  <Svg {...p}>
    <path d="M9 6l6 6-6 6" />
  </Svg>
);

export const NextPageIcon = (p: P) => (
  <Svg {...p}>
    <path d="M15 6l-6 6 6 6" />
  </Svg>
);

export const CloseIcon = (p: P) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

export const CheckIcon = (p: P) => (
  <Svg {...p}>
    <path d="M4.5 12.5l4.5 4.5 10.5-10.5" />
  </Svg>
);

/** Crescent over a small star — night theme. */
export const CrescentIcon = (p: P) => (
  <Svg {...p}>
    <path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.8A7 7 0 0 1 15.5 3.5z" />
  </Svg>
);

export const SunIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </Svg>
);

/** Inkwell with a reed pen — backup / export. */
export const InkwellIcon = (p: P) => (
  <Svg {...p}>
    <path d="M6 12h10v6.5a2.5 2.5 0 0 1-2.5 2.5h-5A2.5 2.5 0 0 1 6 18.5z" />
    <path d="M8 12V10h6v2" />
    <path d="M13 10l8-8" />
  </Svg>
);

export const SearchIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.500 15.500L20.500 20.500" />
  </Svg>
);

/** Settings, as three beads on their threads. */
export const TuneIcon = (p: P) => (
  <Svg {...p}>
    <path d="M3.500 7h7M15.500 7h5M3.500 17h4M12.500 17h8" />
    <circle cx="13" cy="7" r="2.500" />
    <circle cx="10" cy="17" r="2.500" />
  </Svg>
);

/** The size of the letters. */
export const TypeIcon = (p: P) => (
  <Svg {...p}>
    <path d="M12 4v16M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2M9 20h6" />
  </Svg>
);

export const ClockIcon = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </Svg>
);

/** Recitation runs from right to left, so the ayah before this one is on the right. */
export const PrevAyahIcon = (p: P) => (
  <Svg {...p}>
    <path d="M21 4v16M6.030 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.030 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z" />
  </Svg>
);

export const NextAyahIcon = (p: P) => (
  <Svg {...p}>
    <path d="M17.970 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.030 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432zM3 20V4" />
  </Svg>
);

export const BellIcon = (p: P) => (
  <Svg {...p}>
    <path d="M10.268 21a2 2 0 0 0 3.464 0M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .740-1.673C19.410 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
  </Svg>
);

/** The theme that follows the phone. */
export const DeviceIcon = (p: P) => (
  <Svg {...p}>
    <path d="M9.671 4.136a2.340 2.340 0 0 1 4.659 0 2.340 2.340 0 0 0 3.319 1.915 2.340 2.340 0 0 1 2.330 4.033 2.340 2.340 0 0 0 0 3.831 2.340 2.340 0 0 1-2.330 4.033 2.340 2.340 0 0 0-3.319 1.915 2.340 2.340 0 0 1-4.659 0 2.340 2.340 0 0 0-3.320-1.915 2.340 2.340 0 0 1-2.330-4.033 2.340 2.340 0 0 0 0-3.831A2.340 2.340 0 0 1 6.350 6.051a2.340 2.340 0 0 0 3.319-1.915" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);

export const CloudIcon = (p: P) => (
  <Svg {...p}>
    <path d="m17 15-5.500 5.500L9 18M5.516 16.070A7 7 0 1 1 15.710 8h1.790a4.500 4.500 0 0 1 3.501 7.327" />
  </Svg>
);
