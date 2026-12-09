import React, { useState } from "react";
import { Close } from "./Icons";
import { joinInterests, MAX_INTERESTS_CHARS } from "../taste";

const RING = 2 * Math.PI * 52;

export const TasteMeter = ({ known, level, tastes }) => (
  <section className="rounded-3xl p-6 bg-white border border-line flex flex-col items-center gap-3.5 text-center">
    <h2 className="m-0 self-stretch text-left font-display text-xl font-bold">Taste meter</h2>
    <div className="relative w-[150px] h-[150px]">
      <svg width="150" height="150" viewBox="0 0 120 120" role="img" aria-label={`Alfred knows your taste ${known} percent`}>
        <circle cx="60" cy="60" r="52" fill="none" stroke="#E9F1EC" strokeWidth="10" />
        <circle cx="60" cy="60" r="52" fill="none" stroke="#166534" strokeWidth="10" strokeLinecap="round"
                strokeDasharray={`${((RING * known) / 100).toFixed(1)} ${RING.toFixed(1)}`} transform="rotate(-90 60 60)"
                className="transition-[stroke-dasharray] duration-700 ease-out" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-grotesk text-4xl font-bold text-ink">{known}%</span>
        <span className="text-xs font-semibold text-muted">Alfred knows you</span>
      </div>
    </div>
    <p className="m-0 text-base font-bold text-brand-deep">{level.name}</p>
    <p className="m-0 text-sm leading-normal text-muted">{level.next}</p>
    <div className="self-stretch flex flex-col gap-3 pt-2.5 border-t border-line text-left">
      {tastes.length === 0 ? (
        <p className="m-0 text-sm text-muted">React to a few stories and Alfred will learn the topics you like.</p>
      ) : (
        tastes.map((t) => (
          <div key={t.word} className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[13px] font-semibold text-[#1F3A2B]">
              <span>{t.label}</span><span className="text-muted">{t.tag}</span>
            </div>
            <div className="h-2 rounded-full bg-[#E9F1EC] overflow-hidden">
              <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${t.w}%` }} />
            </div>
          </div>
        ))
      )}
    </div>
  </section>
);

export const Interests = ({ interests, onChange, saving, signedIn, onSignIn, error }) => {
  const [draft, setDraft] = useState("");
  const [tooLong, setTooLong] = useState(false);
  const add = async (e) => {
    e.preventDefault();
    // Commas would split one interest into several when saved
    const next = draft.replace(/,/g, " ").replace(/\s+/g, " ").trim();
    if (!next || interests.some((i) => i.toLowerCase() === next.toLowerCase())) return;
    const list = [...interests, next];
    if (list.length > 12 || joinInterests(list).length > MAX_INTERESTS_CHARS) {
      setTooLong(true);
      return;
    }
    setTooLong(false);
    if (await onChange(list)) setDraft("");
  };
  const note = tooLong ? "That's as many interests as Alfred can hold. Remove one to add another." : error;
  return (
    <section className="rounded-3xl p-6 bg-white border border-line flex flex-col gap-3.5">
      <div className="flex flex-col gap-1">
        <h2 className="m-0 font-display text-xl font-bold">For you</h2>
        <p className="m-0 text-sm leading-normal text-muted">Alfred ranks every story against these.</p>
      </div>
      {interests.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {interests.map((i) => (
            <span key={i} className="flex items-center gap-1 pl-3.5 pr-1 py-1 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-sm font-medium text-brand-deep">
              {i}
              <button type="button" aria-label={`Remove ${i}`} onClick={() => { setTooLong(false); onChange(interests.filter((x) => x !== i)); }}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-brand hover:bg-brand-soft">
                <Close size={14} />
              </button>
            </span>
          ))}
        </div>
      )}
      {!signedIn ? (
        <div className="flex flex-col gap-2.5">
          <p className="m-0 text-sm text-body">Sign in so Alfred can save your interests and rank every story for you.</p>
          <button type="button" onClick={onSignIn}
                  className="h-11 rounded-xl bg-brand text-white font-semibold hover:bg-brand-deep">
            Sign in to add interests
          </button>
        </div>
      ) : (
      <form onSubmit={add} className="flex gap-2">
        <label htmlFor="add-topic" className="sr-only">Add an interest</label>
        <input id="add-topic" type="text" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={40}
               placeholder={interests.length ? "Add another" : "e.g. AI chips, Formula 1"}
               className="flex-1 min-w-0 h-11 px-3.5 rounded-xl border border-line text-[15px] text-ink focus:outline-none focus:ring-2 focus:ring-brand/40" />
        <button type="submit" disabled={saving}
                className="h-11 px-5 rounded-xl bg-brand text-white font-semibold hover:bg-brand-deep disabled:opacity-60">
          {saving ? "Saving…" : "Add"}
        </button>
      </form>
      )}
      {signedIn && note && (
        <p role="alert" className="m-0 text-sm font-medium text-dash-deep">{note}</p>
      )}
    </section>
  );
};

export const StreakWeek = ({ dots, streak, doneToday }) => (
  <section className="rounded-3xl p-6 bg-white border border-line flex flex-col gap-3.5">
    <div className="flex items-center justify-between">
      <h2 className="m-0 font-display text-xl font-bold">This week</h2>
      <span className="text-sm font-bold text-dash-deep">{streak} {streak === 1 ? "day" : "days"}</span>
    </div>
    <div className="flex justify-between">
      {dots.map((d) => (
        <span key={d.date} title={d.date}
              className={`w-[34px] h-[34px] rounded-full flex items-center justify-center text-xs font-semibold ${
                d.on && d.isToday ? "bg-dash text-[#431407]" : d.on ? "bg-dash-soft text-dash-deep" : d.isToday ? "border-2 border-dash text-ink" : "bg-[#F1F5F3] text-muted"
              }`}>
          {d.label}
        </span>
      ))}
    </div>
    <p className="m-0 text-sm leading-normal text-muted">
      {doneToday ? `Today counted. Come back tomorrow to make it ${streak + 1}.` : "Finish today’s Daily 5 to keep your streak alive."}
    </p>
  </section>
);
