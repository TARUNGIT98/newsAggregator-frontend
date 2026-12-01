import React, { useEffect, useRef, useState } from "react";
import { errorMessage } from "../api";
import { Flame, Leaf, Spark, TrendUp } from "./Icons";

const PERKS = [
  [Flame, "Keep your streak and Daily 5 on every device"],
  [Spark, "Alfred remembers what you like and ranks every story for you"],
  [TrendUp, "Your interests and reactions, saved to your account"],
];

const field =
  "w-full h-12 px-4 rounded-xl border border-line bg-white text-[15px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/40";

/** Sign in / create account. Guests can always go back to reading. */
const AuthPage = ({ initialMode = "signin", reason, onSignIn, onSignUp, onBack }) => {
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const firstField = useRef(null);

  const signingUp = mode === "signup";

  useEffect(() => window.scrollTo(0, 0), []);

  useEffect(() => {
    setError(null);
    firstField.current?.focus();
  }, [mode]);

  const submit = async (e) => {
    e.preventDefault();
    if (signingUp && password.length < 8) {
      setError("Use at least 8 characters for your password.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (signingUp) await onSignUp(name.trim(), email.trim(), password);
      else await onSignIn(email.trim(), password);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-ink font-sans flex flex-wrap">
      <section className="flex-[1_1_420px] bg-brand text-white px-6 sm:px-12 py-10 sm:py-14 flex flex-col gap-10">
        <button type="button" onClick={onBack} className="self-start flex items-center gap-2.5 text-white min-h-[44px]">
          <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center"><Leaf size={22} /></span>
          <span className="font-display text-[26px] font-bold">Curator</span>
        </button>
        <div className="flex flex-col gap-4 max-w-md">
          <p className="m-0 text-[13px] font-bold tracking-[0.08em] uppercase text-[#FDBA74]">Meet Alfred</p>
          <h1 className="m-0 font-display text-4xl sm:text-5xl font-bold leading-[1.05]">
            Your AI assistant for the news that fits you.
          </h1>
          <p className="m-0 text-lg leading-relaxed text-[#D6E4DB]">
            Five stories a day, picked for you, getting smarter every time you react.
          </p>
        </div>
        <ul className="m-0 p-0 list-none flex flex-col gap-4 max-w-md">
          {PERKS.map(([Icon, text]) => (
            <li key={text} className="flex items-center gap-3.5 text-base">
              <span className="w-10 h-10 flex-none rounded-xl bg-white/10 flex items-center justify-center text-[#FDBA74]"><Icon /></span>
              {text}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex-[1_1_420px] px-6 sm:px-12 py-10 sm:py-14 flex items-center justify-center">
        <div className="w-full max-w-[420px] flex flex-col gap-6">
          <div className="flex p-1 rounded-2xl bg-[#F1F5F3]" role="tablist" aria-label="Account">
            {[["signin", "Sign in"], ["signup", "Create account"]].map(([value, label]) => (
              <button key={value} type="button" role="tab" aria-selected={mode === value} onClick={() => setMode(value)}
                      className={`flex-1 min-h-[44px] rounded-xl text-[15px] font-semibold transition-colors ${
                        mode === value ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
                      }`}>
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1.5">
            <h2 className="m-0 font-display text-3xl font-bold">{signingUp ? "Create your account" : "Welcome back"}</h2>
            <p className="m-0 text-[15px] text-muted">
              {reason || (signingUp ? "Your streak and taste so far come with you." : "Alfred kept your Daily 5 ready.")}
            </p>
          </div>

          <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
            {signingUp && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-name" className="text-sm font-semibold">Name</label>
                <input id="auth-name" ref={firstField} type="text" autoComplete="name" maxLength={60}
                       value={name} onChange={(e) => setName(e.target.value)} placeholder="What should Alfred call you?" className={field} />
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-email" className="text-sm font-semibold">Email</label>
              <input id="auth-email" ref={signingUp ? undefined : firstField} type="email" autoComplete="email" required
                     value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={field} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="auth-password" className="text-sm font-semibold">Password</label>
              <div className="relative">
                <input id="auth-password" type={show ? "text" : "password"} required minLength={signingUp ? 8 : undefined}
                       autoComplete={signingUp ? "new-password" : "current-password"}
                       value={password} onChange={(e) => setPassword(e.target.value)}
                       placeholder={signingUp ? "At least 8 characters" : "Your password"} className={`${field} pr-20`} />
                <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show}
                        className="absolute right-1.5 top-1.5 h-9 px-3 rounded-lg text-sm font-semibold text-brand-light hover:bg-brand-soft">
                  {show ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {error && <p role="alert" className="m-0 px-4 py-3 rounded-xl bg-dash-soft text-dash-deep text-sm font-medium">{error}</p>}

            <button type="submit" disabled={busy || !email || !password}
                    className="min-h-[52px] rounded-2xl bg-brand text-white text-base font-semibold hover:bg-brand-deep disabled:opacity-60">
              {busy ? "One moment…" : signingUp ? "Create account" : "Sign in"}
            </button>
          </form>

          <p className="m-0 text-sm text-muted text-center">
            {signingUp ? "Already have an account? " : "New to Curator? "}
            <button type="button" onClick={() => setMode(signingUp ? "signin" : "signup")}
                    className="font-semibold text-brand-light underline min-h-[44px]">
              {signingUp ? "Sign in" : "Create one"}
            </button>
          </p>
          <button type="button" onClick={onBack} className="self-center text-sm font-semibold text-ink underline min-h-[44px]">
            Keep reading as a guest
          </button>
        </div>
      </section>
    </div>
  );
};

export default AuthPage;
