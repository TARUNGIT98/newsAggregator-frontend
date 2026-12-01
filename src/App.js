import React, { useEffect, useMemo, useState } from "react";
import { api, errorMessage } from "./api";
import * as T from "./taste";
import Header from "./components/Header";
import Trending from "./components/Trending";
import DailyFive from "./components/DailyFive";
import Feed from "./components/Feed";
import { Interests, StreakWeek, TasteMeter } from "./components/Sidebar";

const slim = ({ title, description, summary, url, urlToImage, source, publishedAt, relevance }) =>
  ({ title, description, summary, url, urlToImage, source, publishedAt, relevance });

const rankMap = (stories) => Object.fromEntries(stories.map((s, i) => [s.url, i]));

const reactionToast = (v) => ({
  id: Date.now(),
  text: v === "up" ? "Alfred moved similar stories up your feed" : "Got it. Alfred will show fewer like that",
});

function App() {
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
  // Bumped after interests are saved, so the feed is fetched again with the new ranking
  const [rankVersion, setRankVersion] = useState(0);

  const { userId } = store;
  const personalised = store.interests.length > 0;

  useEffect(() => T.save(store), [store]);

  // Wake the backend as soon as the page opens.
  useEffect(() => {
    let live = true;
    api.get("/api/health")
      .then(() => live && setServer("ready"))
      .catch(() => live && setServer("down"));
    return () => { live = false; };
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    setPrevRanks(null);
    setFocus(null);
    const params = { category: tab === "foryou" ? "general" : tab, country };
    // The ranked call returns only stories above the backend's relevance cut-off, so the
    // plain call (served from the backend's cache) fills in the rest below them.
    const requests = [api.get("/api/news", { params })];
    if (personalised) requests.push(api.get("/api/news", { params: { ...params, userId } }));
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
  }, [tab, country, personalised, userId, rankVersion]);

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

  const changeInterests = async (list) => {
    setStore((s) => ({ ...s, interests: list }));
    if (list.length === 0) return;
    setSaving(true);
    try {
      await api.post(`/api/preferences/update/${encodeURIComponent(userId)}`, {
        preferredCategories: list.join(", "),
      });
      setRankVersion((v) => v + 1);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const known = T.knownPct(store);
  const streak = T.liveStreak(store.streak);
  const showMatch = personalised || store.total > 0;

  return (
    <div className="min-h-screen bg-white text-ink font-sans">
      <Header query={query} onQuery={setQuery} country={country} onCountry={setCountry} streak={streak} known={known} />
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
          <Interests interests={store.interests} onChange={changeInterests} saving={saving} />
          <StreakWeek dots={T.weekDots(store.streak)} streak={streak} doneToday={store.streak.last === T.today()} />
        </aside>
      </main>

      <footer className="border-t border-line">
        <p className="max-w-[1240px] mx-auto px-4 sm:px-6 py-6 m-0 text-sm text-muted">
          Stories via NewsAPI, ranked by Alfred, your AI assistant, using sentence embeddings. Your reactions and streak stay in this browser.
        </p>
      </footer>
    </div>
  );
}

export default App;
