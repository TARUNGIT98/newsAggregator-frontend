import React, { useEffect, useMemo, useRef, useState } from "react";
import { api, errorMessage } from "./api";
import * as T from "./taste";
import useAuth from "./useAuth";
import Header from "./components/Header";
import Trending from "./components/Trending";
import DailyFive from "./components/DailyFive";
import Feed from "./components/Feed";
import AuthPage from "./components/AuthPage";
import { Interests, StreakWeek, TasteMeter } from "./components/Sidebar";

const slim = ({ title, description, summary, url, urlToImage, source, publishedAt, relevance }) =>
  ({ title, description, summary, url, urlToImage, source, publishedAt, relevance });

const rankMap = (stories) => Object.fromEntries(stories.map((s, i) => [s.url, i]));

const reactionToast = (v) => ({
  id: Date.now(),
  text: v === "up" ? "Alfred moved similar stories up your feed" : "Got it. Alfred will show fewer like that",
});

const splitInterests = (text) => (text ? text.split(",").map((s) => s.trim()).filter(Boolean) : []);

function App() {
  const auth = useAuth();
  const { user } = auth;
  const [authView, setAuthView] = useState(null); // null, or { mode, reason } while the login page shows
  const [store, setStore] = useState(T.load);
  const [tab, setTab] = useState("foryou");
  const [country, setCountry] = useState("us");
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState(null);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [server, setServer] = useState("waking");
  const [prevRanks, setPrevRanks] = useState(null);
  const [toast, setToast] = useState(null);
  const [saving, setSaving] = useState(false);
  // True once the account's saved state has been merged in, so we don't overwrite it early
  const [synced, setSynced] = useState(false);
  // Account sync problems, shown apart from the news feed. Bumping syncTry retries the load.
  const [syncError, setSyncError] = useState(null);
  const [syncTry, setSyncTry] = useState(0);
  const [interestsError, setInterestsError] = useState(null);
  // Bumped after interests are saved, so the feed is fetched again with the new ranking
  const [rankVersion, setRankVersion] = useState(0);
  const storeRef = useRef(store);
  storeRef.current = store;

  const userKey = user?.id || null;
  const personalised = Boolean(user) && store.interests.length > 0;

  useEffect(() => T.save(store), [store]);

  // Wake the backend as soon as the page opens.
  useEffect(() => {
    let live = true;
    api.get("/api/health", { guest: true })
      .then(() => live && setServer("ready"))
      .catch(() => live && setServer("down"));
    return () => { live = false; };
  }, []);

  // On sign-in: pull the account's interests and learned state and merge in this browser's.
  // What was learned as a guest is added to the account; data left by a different account
  // on this device is thrown away, never copied into this one.
  useEffect(() => {
    setSynced(false);
    if (!userKey) {
      setSyncError(null);
      return undefined;
    }
    let live = true;
    let retry;
    api.get("/api/preferences/me")
      .then(async ({ data }) => {
        if (!live) return;
        let remote = null;
        try {
          remote = data.state ? JSON.parse(data.state) : null;
        } catch {
          remote = null;
        }
        const current = storeRef.current;
        const fromGuest = !current.owner;
        const local = fromGuest || current.owner === userKey ? current : T.reset();
        const remoteInterests = splitInterests(data.interests);
        const interests = remoteInterests.length ? remoteInterests : fromGuest ? local.interests : [];
        setStore({ ...local, ...(remote ? T.mergeState(local, remote, fromGuest) : {}), interests, owner: userKey });
        setSynced(true);
        setSyncError(null);
        if (!remoteInterests.length && interests.length) {
          await api.put("/api/preferences/me", { interests: T.joinInterests(interests) }).catch(() => {});
        }
        setRankVersion((v) => v + 1);
      })
      .catch((err) => {
        if (!live || err.response?.status === 401) return; // 401 already signed the reader out
        setSyncError("Couldn't load your saved progress from your account. Retrying shortly.");
        retry = setTimeout(() => setSyncTry((n) => n + 1), 15000);
      });
    return () => {
      live = false;
      clearTimeout(retry);
    };
  }, [userKey, syncTry]);

  // Keep the account up to date as the reader reacts (debounced). A failed save is retried
  // with the next change, and a short while later if nothing changes.
  const [saveTry, setSaveTry] = useState(0);
  useEffect(() => {
    if (!userKey || !synced || store.owner !== userKey) return undefined;
    let retry;
    const timer = setTimeout(() => {
      api.put("/api/preferences/me", { state: JSON.stringify(T.syncable(store)) })
        .then(() => setSyncError(null))
        .catch((err) => {
          if (err.response?.status === 401) return;
          setSyncError("Couldn't save your progress to your account. Alfred will keep trying.");
          retry = setTimeout(() => setSaveTry((n) => n + 1), 30000);
        });
    }, 1500);
    return () => {
      clearTimeout(timer);
      clearTimeout(retry);
    };
  }, [store, userKey, synced, saveTry]);

  // A rejected or expired login ends the session the same way signing out does, so the
  // next person on this device never sees, or inherits, this account's data.
  useEffect(() => {
    const onSignedOut = () => {
      setStore(T.reset());
      setRankVersion((v) => v + 1);
    };
    window.addEventListener("curator:signed-out", onSignedOut);
    return () => window.removeEventListener("curator:signed-out", onSignedOut);
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    setPrevRanks(null);
    setFocus(null);
    const params = { category: tab === "foryou" ? "general" : tab, country };
    // The ranked call returns only stories above the backend's relevance cut-off, so the
    // plain guest call (served from the backend's cache) fills in the rest below them.
    const requests = [api.get("/api/news", { params, guest: true })];
    if (personalised) requests.push(api.get("/api/news", { params: { ...params, ranked: true } }));
    Promise.all(requests)
      .then(([plain, ranked]) => {
        if (!live) return;
        let data = plain.data;
        if (ranked) {
          const top = new Set(ranked.data.map((a) => a.url));
          data = [...ranked.data, ...plain.data.filter((a) => !top.has(a.url)).map((a) => ({ ...a, relevance: 0.1 }))];
        }
        setArticles(data);
        setServer("ready");
      })
      .catch((err) => live && setError(errorMessage(err)))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [tab, country, personalised, rankVersion]);

  // Pick today's Daily 5 once, from the top of the For You feed.
  useEffect(() => {
    if (tab !== "foryou" || articles.length === 0) return;
    setStore((s) =>
      s.daily.date === T.today()
        ? s
        : { ...s, daily: { date: T.today(), done: [], items: T.rankArticles(articles, s.weights).slice(0, T.DAILY_SIZE).map(slim) } }
    );
  }, [articles, tab]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const ranked = useMemo(() => T.rankArticles(articles, store.weights), [articles, store.weights]);
  const trending = useMemo(() => T.trendingTopics(articles), [articles]);
  const stories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ranked.filter(
      (a) =>
        (!focus || T.mentions(a, focus)) &&
        (!q || `${a.title} ${a.description || ""} ${a.source?.name || ""}`.toLowerCase().includes(q))
    );
  }, [ranked, focus, query]);

  const daily = store.daily.date === T.today() ? store.daily : { items: [], done: [] };
  const dailyItems = daily.items.map((a) => ({ ...a, match: T.matchPct(a, store.weights) }));

  const reactFeed = (article, v) => {
    setPrevRanks(rankMap(stories));
    setToast(store.reactions[article.url] === v ? null : reactionToast(v));
    setStore((s) => T.applyReaction(s, article, v));
  };

  const actDaily = (v) => {
    const item = daily.items[daily.done.length];
    if (!item) return;
    if (v !== "skip") {
      setPrevRanks(rankMap(stories));
      setToast(reactionToast(v));
    }
    setStore((s) => {
      let n = v === "skip" || s.reactions[item.url] === v ? s : T.applyReaction(s, item, v);
      const done = [...n.daily.done, item.url];
      n = { ...n, daily: { ...n.daily, done } };
      return done.length >= Math.min(T.DAILY_SIZE, n.daily.items.length) ? T.completeDaily(n) : n;
    });
  };

  /** Saves the new list; on failure the old one comes back. Resolves true when saved. */
  const changeInterests = async (list) => {
    if (!user) {
      setAuthView({ mode: "signup", reason: "Create a free account so Alfred can save your interests." });
      return false;
    }
    const before = store.interests;
    setStore((s) => ({ ...s, interests: list }));
    setSaving(true);
    setInterestsError(null);
    try {
      await api.put("/api/preferences/me", { interests: T.joinInterests(list) });
      setRankVersion((v) => v + 1);
      return true;
    } catch (err) {
      setStore((s) => ({ ...s, interests: before }));
      setInterestsError(errorMessage(err));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const signedIn = (fn) => async (...args) => {
    await fn(...args);
    setAuthView(null);
    window.scrollTo(0, 0);
  };

  const signOut = () => {
    auth.signOut();
    setStore(T.reset()); // the next person on this device starts fresh
    setRankVersion((v) => v + 1);
  };

  if (authView) {
    return (
      <AuthPage initialMode={authView.mode} reason={authView.reason}
                onSignIn={signedIn(auth.signIn)} onSignUp={signedIn(auth.signUp)}
                onBack={() => setAuthView(null)} />
    );
  }

  const known = T.knownPct(store);
  const streak = T.liveStreak(store.streak);
  const showMatch = personalised || store.total > 0;

  return (
    <div className="min-h-screen bg-white text-ink font-sans">
      <Header query={query} onQuery={setQuery} country={country} onCountry={setCountry} streak={streak} known={known}
              user={user} checking={auth.checking} onSignIn={() => setAuthView({ mode: "signin" })} onSignOut={signOut} />
      <Trending topics={trending} focus={focus}
                onFocus={(w) => { setFocus(w); if (w) document.getElementById("feed")?.scrollIntoView({ behavior: "smooth" }); }} />

      {server === "waking" && loading && (
        <div className="bg-brand-soft text-brand-deep text-sm font-medium" role="status">
          <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-2.5">
            <span className="w-4 h-4 rounded-full border-2 border-brand border-t-transparent animate-spin" aria-hidden="true" />
            Waking up Alfred. Free hosting naps when idle, so the first load can take up to a minute.
          </div>
        </div>
      )}

      {user && syncError && (
        <div className="bg-dash-soft text-dash-deep text-sm font-medium" role="status">
          <p className="max-w-[1240px] mx-auto px-4 sm:px-6 py-2.5 m-0">{syncError}</p>
        </div>
      )}

      {user && (
        <p className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-6 m-0 text-[15px] text-body">
          Good to see you, <strong className="text-ink">{user.name}</strong>.
        </p>
      )}

      <main className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-8 pb-16 flex flex-wrap gap-7 items-start">
        <div className="flex-[999_1_560px] min-w-0 flex flex-col gap-10">
          <DailyFive items={dailyItems} done={daily.done.length} onAct={actDaily} streak={streak}
                     showMatch={showMatch} loading={loading} />
          <Feed tab={tab} onTab={setTab} stories={stories} reactions={store.reactions} onReact={reactFeed}
                prevRanks={prevRanks} toast={toast} showMatch={showMatch} loading={loading} error={error}
                focus={focus} onClearFocus={() => setFocus(null)} />
        </div>

        <aside aria-label="Your taste" className="flex-[1_1_290px] flex flex-col gap-5">
          <TasteMeter known={known} level={T.level(known)} tastes={T.topTastes(store.weights)} />
          <Interests interests={store.interests} onChange={changeInterests} saving={saving} error={interestsError}
                     signedIn={Boolean(user)} onSignIn={() => setAuthView({ mode: "signup", reason: "Create a free account so Alfred can save your interests." })} />
          <StreakWeek dots={T.weekDots(store.streak)} streak={streak} doneToday={store.streak.last === T.today()} />
        </aside>
      </main>

      <footer className="border-t border-line">
        <p className="max-w-[1240px] mx-auto px-4 sm:px-6 py-6 m-0 text-sm text-muted">
          Stories via NewsAPI, ranked by Alfred, your AI assistant, using sentence embeddings.{" "}
          {user ? "Your interests, reactions and streak are saved to your account." : "As a guest, your reactions and streak stay in this browser."}
        </p>
      </footer>
    </div>
  );
}

export default App;
