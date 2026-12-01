import React from "react";

/** Words showing up across many of today's headlines. Tap one to focus the feed on it. */
const Trending = ({ topics, focus, onFocus }) => {
  if (topics.length === 0) return null;
  return (
    <div className="border-b border-dash-line bg-dash-tint">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-3 flex items-center gap-3 overflow-x-auto">
        <span className="flex-none text-[13px] font-bold tracking-[0.08em] uppercase text-dash-text">Trending now</span>
        {topics.map((t) => {
          const on = focus === t.word;
          return (
            <button key={t.word} type="button" aria-pressed={on} onClick={() => onFocus(on ? null : t.word)}
                    className={`flex-none flex items-center gap-2 min-h-[44px] px-4 rounded-full border text-sm font-medium whitespace-nowrap transition-colors ${
                      on ? "bg-dash-soft border-dash-line text-dash-deep" : "bg-white border-line text-ink hover:border-dash"
                    }`}>
              <span className="relative flex w-2.5 h-2.5">
                {t.hot && <span className="absolute inline-flex w-full h-full rounded-full bg-dash opacity-70 animate-ping" />}
                <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-dash" />
              </span>
              {t.label}
              <span className="text-xs font-semibold text-muted">{t.count} stories</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default Trending;
