// Everything the app learns about the reader lives here: reactions become keyword
// weights, and those weights re-rank the feed on top of the backend's AI relevance.
// It's kept in localStorage, so it's per browser.

const KEY = "curator.v1";

const STOP = new Set(
  ("the and for with from that this have has had was were are but not you your our who " +
    "can could would will may might just amid into over after before about than what how why " +
    "its his her their them they she him new says said say more most first last year years day " +
    "days week weeks report reports news live update updates video watch here get gets make makes " +
    "one two three top best now also out off all any been being does did done like via per amp " +
    "inc ltd during against between under while where when which some other only still back " +
    "dont wont cant isnt doesnt didnt arent wasnt shes hes theyre youre thats whats")
    .split(" ")
);

export const DAILY_SIZE = 5;

export const today = () => new Date().toLocaleDateString("en-CA");
const dayOffset = (iso, n) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("en-CA");
};

const newId = () =>
  "u-" +
  (window.crypto?.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36));

const fresh = () => ({
  userId: newId(),
  owner: null, // id of the account this browser's data belongs to; null while reading as a guest
  interests: [],
  weights: {},
  reactions: {},
  total: 0,
  streak: { count: 0, last: null },
  daily: { date: null, items: [], done: [] },
});

export const load = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY));
    if (saved && saved.userId) return { ...fresh(), ...saved };
  } catch {
    // Storage blocked or corrupt; start fresh
  }
  return fresh();
};

/** A clean slate, used on sign-out so the next person on this device starts fresh. */
export const reset = () => {
  const s = fresh();
  save(s);
  return s;
};

// The backend refuses saved state over 200,000 characters; stay well under it.
export const MAX_SYNC_CHARS = 150000;
const MAX_REACTIONS = 600;
const MAX_WEIGHTS = 400;

/** Interests are saved as one comma-separated string of at most this many characters. */
export const MAX_INTERESTS_CHARS = 255;
export const joinInterests = (list) => list.join(", ");

/** The strongest weights and the newest reactions. */
const trim = (weights, reactions, maxWeights, maxReactions) => ({
  weights: Object.fromEntries(
    Object.entries(weights).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, maxWeights)
  ),
  reactions: Object.fromEntries(Object.entries(reactions).slice(-maxReactions)),
});

/** The part of the store that's saved to the account, trimmed so it always fits. */
export const syncable = ({ weights, reactions, total, streak, daily }) => {
  let maxW = MAX_WEIGHTS;
  let maxR = MAX_REACTIONS;
  for (;;) {
    const state = { ...trim(weights, reactions, maxW, maxR), total, streak, daily };
    if (JSON.stringify(state).length <= MAX_SYNC_CHARS || (maxW === 0 && maxR === 0)) return state;
    maxW = Math.floor(maxW / 2);
    maxR = Math.floor(maxR / 2);
  }
};

/**
 * Combine what this browser learned with what the account has saved; nothing is dropped.
 * fromGuest: the browser's data was learned as a guest, so it's added on top of the account's.
 * Otherwise it's an older copy of the same account, and the account wins on conflicts.
 */
export const mergeState = (local, remote, fromGuest = false) => {
  const t = today();
  const pickStreak = (a, b) => {
    if (!a?.last) return b || a;
    if (!b?.last) return a;
    if (a.last !== b.last) return a.last > b.last ? a : b;
    return a.count >= b.count ? a : b;
  };
  const pickDaily = (a, b) => {
    const aToday = a?.date === t;
    const bToday = b?.date === t;
    if (aToday && bToday) return (a.done?.length || 0) >= (b.done?.length || 0) ? a : b;
    return bToday ? b : aToday ? a : b || a;
  };
  const remoteWeights = remote.weights || {};
  let weights = { ...local.weights, ...remoteWeights };
  if (fromGuest) {
    weights = { ...remoteWeights };
    Object.entries(local.weights || {}).forEach(([w, n]) => {
      weights[w] = (weights[w] || 0) + n;
      if (weights[w] === 0) delete weights[w];
    });
  }
  return {
    weights,
    reactions: { ...local.reactions, ...(remote.reactions || {}) },
    total: fromGuest ? (local.total || 0) + (remote.total || 0) : Math.max(local.total || 0, remote.total || 0),
    streak: pickStreak(local.streak, remote.streak),
    daily: pickDaily(local.daily, remote.daily),
  };
};

export const save = (store) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // Private mode or full storage; the session still works
  }
};

export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

/** Headline without the " - Source" suffix NewsAPI appends. */
export const cleanTitle = (title = "") => title.replace(/\s+[-–|]\s+[^-–|]+$/, "");

export const keywords = (text = "") => [
  ...new Set(
    text
      .toLowerCase()
      .replace(/[’']/g, "")
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w))
  ),
];

const articleWords = (a) => keywords(cleanTitle(a.title));

const boost = (a, weights) =>
  clamp(articleWords(a).reduce((sum, w) => sum + (weights[w] || 0), 0) * 6, -45, 45);

/** 1–99. Backend relevance (cosine similarity, ~0.1–0.6) scaled up, plus what reactions taught us. */
export const matchPct = (a, weights) =>
  clamp(Math.round((a.relevance != null ? a.relevance * 160 : 50) + boost(a, weights)), 1, 99);

export const rankArticles = (articles, weights) =>
  articles
    .map((a, i) => ({ ...a, match: matchPct(a, weights), order: i }))
    .sort((x, y) => y.match - x.match || x.order - y.order);

const val = (v) => (v === "up" ? 1 : v === "down" ? -1 : 0);

/** Toggle a reaction and move the keyword weights by the difference. */
export const applyReaction = (store, article, v) => {
  const old = store.reactions[article.url] || null;
  const next = old === v ? null : v;
  const delta = val(next) - val(old);
  const weights = { ...store.weights };
  if (delta) {
    articleWords(article).forEach((w) => {
      weights[w] = (weights[w] || 0) + delta;
      if (weights[w] === 0) delete weights[w];
    });
  }
  const reactions = { ...store.reactions };
  if (next) reactions[article.url] = next;
  else delete reactions[article.url];
  return { ...store, weights, reactions, total: store.total + (next && !old ? 1 : 0) };
};

export const completeDaily = (store) => {
  const t = today();
  const { count, last } = store.streak;
  if (last === t) return store;
  return { ...store, streak: { count: last === dayOffset(t, -1) ? count + 1 : 1, last: t } };
};

/** Streak still alive if the last finished day was today or yesterday. */
export const liveStreak = (streak) =>
  streak.last === today() || streak.last === dayOffset(today(), -1) ? streak.count : 0;

export const weekDots = (streak) => {
  const t = today();
  const alive = liveStreak(streak);
  return Array.from({ length: 7 }, (_, i) => {
    const date = dayOffset(t, i - 6);
    const label = new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { weekday: "narrow" });
    let on = false;
    if (alive && streak.last) {
      const first = dayOffset(streak.last, -(streak.count - 1));
      on = date >= first && date <= streak.last;
    }
    return { date, label, on, isToday: date === t };
  });
};

export const knownPct = (store) =>
  clamp(Math.round(12 + store.interests.length * 8 + store.total * 3), 0, 97);

const LEVELS = [
  [30, "Just met you"],
  [50, "Getting to know you"],
  [70, "Getting warmer"],
  [85, "Knows your taste"],
  [95, "Reads your mind"],
  [101, "Basically you"],
];

export const level = (known) => {
  const i = LEVELS.findIndex(([cap]) => known < cap);
  const next = LEVELS[i + 1];
  return {
    name: LEVELS[i][1],
    next: next ? `${LEVELS[i][0] - known}% to “${next[1]}”. Every reaction counts.` : "Top level reached.",
  };
};

const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);

/** Topics the reader keeps liking, strongest first. */
export const topTastes = (weights, n = 5) =>
  Object.entries(weights)
    .filter(([, w]) => w > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([word, w]) => ({
      word,
      label: cap(word),
      w: clamp(30 + w * 14, 8, 100),
      tag: w >= 3 ? "Loves" : w === 2 ? "Likes" : "Curious",
    }));

/** Words that show up across several of today's headlines. */
export const trendingTopics = (articles, n = 6) => {
  const counts = {};
  articles.forEach((a) => articleWords(a).forEach((w) => (counts[w] = (counts[w] || 0) + 1)));
  return Object.entries(counts)
    .filter(([, c]) => c >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([word, c]) => ({ word, label: cap(word), count: c, hot: c >= 3 }));
};

export const mentions = (article, word) => articleWords(article).includes(word);

export const timeAgo = (iso) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (!Number.isFinite(minutes) || minutes < 0) return "";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h ago`;
  return `${Math.round(minutes / (60 * 24))}d ago`;
};

export const readTime = (a) =>
  `${clamp(Math.round(((a.description || "").split(/\s+/).length * 6) / 200), 1, 6)} min read`;
