import React from "react";
import { ThumbDown, ThumbUp, Flame } from "./Icons";
import StoryImage from "./StoryImage";
import { DAILY_SIZE, cleanTitle, readTime } from "../taste";

const weekday = () => new Date().toLocaleDateString("en-US", { weekday: "long" });

const MatchBadge = ({ match }) => (
  <span className={`px-2.5 py-1 rounded-full text-[13px] font-semibold whitespace-nowrap ${
    match >= 80 ? "bg-brand text-white" : match >= 60 ? "bg-brand-soft text-brand-deep" : "bg-[#F1F5F3] text-[#3F5247]"
  }`}>
    {match}% match
  </span>
);

const DailyFive = ({ items, done, onAct, streak, showMatch, loading }) => {
  const total = Math.min(DAILY_SIZE, items.length);
  const finished = total > 0 && done >= total;
  const cur = items[done];

  return (
    <section aria-label="Daily 5" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <p className="m-0 text-[13px] font-bold tracking-[0.08em] uppercase text-dash-text">Alfred’s Daily 5 · {weekday()}</p>
          <h1 className="m-0 font-display text-[34px] sm:text-[44px] leading-[1.05] font-bold">Five stories. Two minutes. Done.</h1>
          <p className="m-0 text-[15px] text-muted">Picked for you by Alfred, your AI assistant.</p>
        </div>
        {total > 0 && (
          <p className="m-0 text-[15px] font-semibold text-body">{finished ? `All ${total} done` : `${done + 1} of ${total}`}</p>
        )}
      </div>

      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: total || DAILY_SIZE }, (_, i) => (
          <span key={i} className={`flex-1 h-1.5 rounded-full transition-colors duration-300 ${
            i < done ? "bg-brand" : i === done && !finished ? "bg-dash" : "bg-line"
          }`} />
        ))}
      </div>

      {loading && total === 0 && (
        <div className="h-[340px] rounded-[28px] bg-[#F1F5F3] animate-pulse" aria-hidden="true" />
      )}

      {cur && !finished && (
        <article key={cur.url} className="flex flex-wrap rounded-[28px] overflow-hidden bg-white border border-line shadow-[0_24px_60px_rgba(16,35,26,0.10)] animate-rise">
          <StoryImage src={cur.urlToImage} iconSize={64} className="flex-[1_1_320px] min-h-[260px] sm:min-h-[340px]">
            <span className="absolute top-4 right-4 px-2.5 py-1 rounded-full bg-white/90 text-brand-deep text-[13px] font-semibold">{readTime(cur)}</span>
          </StoryImage>
          <div className="flex-[1_1_360px] p-6 sm:p-8 flex flex-col gap-4">
            <div className="flex items-center gap-2.5 flex-wrap">
              {showMatch && <MatchBadge match={cur.match} />}
              {cur.source?.name && <span className="text-sm font-medium text-muted">{cur.source.name}</span>}
            </div>
            <h2 className="m-0 font-grotesk text-2xl sm:text-[30px] leading-[1.15] font-bold tracking-tight">{cleanTitle(cur.title)}</h2>
            {(cur.summary || cur.description) && (
              <p className="m-0 text-[17px] leading-relaxed text-body">{cur.summary || cur.description}</p>
            )}
            <a href={cur.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-light hover:text-brand">
              Read the full story
            </a>
            <div className="flex gap-2.5 mt-auto flex-wrap">
              <button type="button" onClick={() => onAct("down")}
                      className="flex-1 flex items-center justify-center gap-2 min-h-[52px] px-5 rounded-2xl border border-line bg-white font-semibold text-ink hover:border-dash-text hover:text-dash-deep">
                <ThumbDown /> Less
              </button>
              <button type="button" onClick={() => onAct("skip")}
                      className="flex-1 min-h-[52px] px-5 rounded-2xl border border-line bg-white font-semibold text-ink hover:border-ink">
                Skip
              </button>
              <button type="button" onClick={() => onAct("up")}
                      className="flex-[1.6] flex items-center justify-center gap-2 min-h-[52px] px-5 rounded-2xl bg-brand text-white font-semibold hover:bg-brand-deep">
                <ThumbUp /> More like this
              </button>
            </div>
          </div>
        </article>
      )}

      {finished && (
        <article className="rounded-[28px] p-8 sm:p-10 bg-ink text-white flex flex-wrap items-center gap-8 animate-rise">
          <div className="w-[120px] h-[120px] flex-none rounded-full bg-dash flex items-center justify-center text-white">
            <Flame size={60} strokeWidth={1.8} />
          </div>
          <div className="flex-[1_1_300px] flex flex-col gap-2.5">
            <p className="m-0 text-[13px] font-bold tracking-[0.08em] uppercase text-[#FDBA74]">You’re all caught up</p>
            <h2 className="m-0 font-display text-4xl font-bold leading-tight">
              {streak}-day streak. {streak > 1 ? "Nice." : "Off to a start."}
            </h2>
            <p className="m-0 text-base leading-relaxed text-[#D6E4DB]">
              Alfred has re-ranked your feed from today’s picks. A fresh Daily 5 is waiting tomorrow.
            </p>
            <a href="#feed" className="self-start mt-1.5 flex items-center min-h-[44px] px-5 rounded-xl bg-white text-ink font-semibold no-underline">
              Keep exploring
            </a>
          </div>
        </article>
      )}
    </section>
  );
};

export { MatchBadge };
export default DailyFive;
