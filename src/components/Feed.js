import React from "react";
import { ThumbDown, ThumbUp, TrendUp } from "./Icons";
import StoryImage from "./StoryImage";
import { cleanTitle, timeAgo } from "../taste";

export const TABS = [
  ["foryou", "For You"],
  ["general", "Top stories"],
  ["technology", "Technology"],
  ["business", "Business"],
  ["sports", "Sports"],
  ["science", "Science"],
  ["health", "Health"],
  ["entertainment", "Entertainment"],
];

const iconBtn = "w-11 h-11 rounded-xl border flex items-center justify-center transition-colors";

const Feed = ({ tab, onTab, stories, reactions, onReact, prevRanks, toast, showMatch, loading, error, focus, onClearFocus }) => (
  <section id="feed" aria-label="Your feed" className="flex flex-col gap-4 scroll-mt-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 font-display text-3xl font-bold">Your feed, live</h2>
        <p className="m-0 text-[15px] text-muted">Alfred re-ranks it the moment you react. Try a thumbs up.</p>
      </div>
      {toast && (
        <div key={toast.id} role="status" className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-ink text-white text-sm font-medium animate-rise">
          <TrendUp className="text-[#86EFAC]" /> {toast.text}
        </div>
      )}
    </div>

    <nav aria-label="Categories" className="flex gap-2 overflow-x-auto pb-1">
      {TABS.map(([value, label]) => (
        <button key={value} type="button" onClick={() => onTab(value)} aria-pressed={tab === value}
                className={`flex-none min-h-[44px] px-4 rounded-full border text-[15px] font-medium whitespace-nowrap transition-colors ${
                  tab === value ? "bg-brand border-brand text-white" : "bg-white border-line text-[#1F3A2B] hover:border-brand"
                }`}>
          {label}
        </button>
      ))}
    </nav>

    {focus && (
      <p className="m-0 flex items-center gap-2 text-sm text-body">
        Showing stories about <strong className="text-dash-deep">{focus}</strong>
        <button type="button" onClick={onClearFocus} className="underline font-semibold text-brand-light min-h-[44px] px-1">Show all</button>
      </p>
    )}

    <div aria-live="polite">
      {error && <p className="text-dash-deep text-lg">{error}</p>}

      {loading && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="rounded-[20px] border border-line overflow-hidden">
              <div className="h-[140px] bg-[#F1F5F3] animate-pulse" />
              <div className="p-[18px] flex flex-col gap-2.5">
                <div className="h-3 w-1/3 bg-[#F1F5F3] rounded animate-pulse" />
                <div className="h-5 w-full bg-[#F1F5F3] rounded animate-pulse" />
                <div className="h-5 w-4/5 bg-[#F1F5F3] rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && stories.length === 0 && (
        <p className="text-body">No stories match. Try another tab or clear the search.</p>
      )}

      {!loading && (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5">
          {stories.map((s, rank) => {
            const r = reactions[s.url];
            const delta = prevRanks && prevRanks[s.url] != null ? prevRanks[s.url] - rank : 0;
            return (
              <article key={s.url}
                       className={`relative flex flex-col rounded-[20px] overflow-hidden bg-white border border-line transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_30px_rgba(20,83,45,0.08)] ${
                         r === "down" ? "opacity-50" : ""
                       } ${delta > 0 ? "animate-bump" : ""}`}>
                <StoryImage src={s.urlToImage} className="h-[140px]">
                  {/* Only real moves: a one-place slip as others jump ahead is just noise */}
                  {(delta > 0 || delta <= -3) && (
                    <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-bold ${
                      delta > 0 ? "bg-brand text-white" : "bg-dash-soft text-dash-deep"
                    }`}>
                      {delta > 0 ? `↑ ${delta}` : `↓ ${-delta}`}
                    </span>
                  )}
                </StoryImage>
                <div className="p-[18px] flex flex-col gap-2.5 flex-grow">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold tracking-[0.06em] uppercase text-brand truncate">{s.source?.name}</span>
                    {showMatch && (
                      <span className={`px-2.5 py-1 rounded-full text-[13px] font-semibold ${
                        s.match >= 80 ? "bg-brand text-white" : s.match >= 60 ? "bg-brand-soft text-brand-deep" : "bg-[#F1F5F3] text-[#3F5247]"
                      }`}>{s.match}%</span>
                    )}
                  </div>
                  <h3 className="m-0 font-grotesk text-lg leading-snug font-semibold">
                    <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-ink no-underline hover:text-brand">
                      {cleanTitle(s.title)}
                    </a>
                  </h3>
                  <div className="flex items-center justify-between gap-2 mt-auto pt-1.5">
                    <span className="text-[13px] font-medium text-muted">{timeAgo(s.publishedAt)}</span>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => onReact(s, "up")} aria-pressed={r === "up"} aria-label="More like this"
                              className={`${iconBtn} ${r === "up" ? "bg-brand-soft border-[#86EFAC] text-brand-deep" : "bg-white border-line text-[#3F5247] hover:border-brand hover:text-brand"}`}>
                        <ThumbUp />
                      </button>
                      <button type="button" onClick={() => onReact(s, "down")} aria-pressed={r === "down"} aria-label="Fewer like this"
                              className={`${iconBtn} ${r === "down" ? "bg-dash-soft border-[#FDBA74] text-dash-deep" : "bg-white border-line text-[#3F5247] hover:border-dash-text hover:text-dash-deep"}`}>
                        <ThumbDown />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  </section>
);

export default Feed;
