import React from "react";

const Svg = ({ size = 18, children, strokeWidth = 2, ...rest }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
    {children}
  </svg>
);

export const ThumbUp = (p) => (
  <Svg {...p}><path d="M7 10v11H4V10h3z" /><path d="M7 10l4-7a2 2 0 012 2v4h5.5a2 2 0 012 2.3l-1.4 8A2 2 0 0117.1 21H7" /></Svg>
);
export const ThumbDown = (p) => (
  <Svg {...p}><path d="M17 14V3h3v11h-3z" /><path d="M17 14l-4 7a2 2 0 01-2-2v-4H5.5a2 2 0 01-2-2.3l1.4-8A2 2 0 016.9 3H17" /></Svg>
);
export const Flame = (p) => (
  <Svg {...p}><path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 2-5 5-5 8 0 4 3 7 7 7z" /></Svg>
);
export const Spark = (p) => (
  <Svg {...p}><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" /></Svg>
);
export const Search = (p) => (
  <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></Svg>
);
export const ImageIcon = (p) => (
  <Svg strokeWidth={1.5} {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 17l-5-5-8 8" /></Svg>
);
export const Close = (p) => (
  <Svg strokeWidth={2.5} {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>
);
export const Plus = (p) => (
  <Svg strokeWidth={2.5} {...p}><path d="M12 5v14M5 12h14" /></Svg>
);
export const TrendUp = (p) => (
  <Svg {...p}><path d="M3 17l6-6 4 4 8-8" /><path d="M14 7h7v7" /></Svg>
);
export const Leaf = (p) => (
  <Svg {...p}><path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14z" /><path d="M5 19l7-7" /></Svg>
);
