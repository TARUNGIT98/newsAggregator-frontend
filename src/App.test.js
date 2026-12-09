import * as T from "./taste";

const story = (title, url = title) => ({ title, url, relevance: 0.3 });

test("a thumbs up moves similar stories above others", () => {
  const articles = [story("Markets slide on rate fears - Wire"), story("New AI chips cut power use - Tech")];
  let s = { weights: {}, reactions: {}, total: 0 };
  s = T.applyReaction(s, story("Smaller AI chips arrive - Daily", "x"), "up");
  expect(T.rankArticles(articles, s.weights)[0].title).toMatch(/AI chips/);
  expect(s.total).toBe(1);
});

test("tapping the same reaction again undoes it", () => {
  let s = { weights: {}, reactions: {}, total: 0 };
  const a = story("Rocket launch delayed");
  s = T.applyReaction(s, a, "up");
  s = T.applyReaction(s, a, "up");
  expect(s.weights).toEqual({});
  expect(s.reactions).toEqual({});
});

test("source suffix is stripped from headlines", () => {
  expect(T.cleanTitle("Big news today - The Paper")).toBe("Big news today");
});

test("saved state is trimmed to fit the backend's limit", () => {
  const reactions = {};
  const weights = {};
  for (let i = 0; i < 5000; i++) {
    reactions[`https://example.com/a-very-long-article-path/${i}/${"x".repeat(60)}`] = "up";
    weights[`word${i}`] = (i % 7) - 3 || 1;
  }
  const state = T.syncable({ weights, reactions, total: 5000, streak: { count: 2, last: null }, daily: { date: null, items: [], done: [] } });
  expect(JSON.stringify(state).length).toBeLessThanOrEqual(T.MAX_SYNC_CHARS);
  expect(Object.keys(state.reactions).pop()).toContain("/4999/"); // newest kept
  expect(Object.values(state.weights).every((w) => Math.abs(w) === 3)).toBe(true); // strongest kept
});

test("guest learning is added to the account; an older copy of the account is not double counted", () => {
  const remote = { weights: { chips: 3 }, reactions: { a: "up" }, total: 10 };
  const local = { weights: { chips: 2, f1: 1 }, reactions: { b: "up" }, total: 2, streak: {}, daily: {} };
  const guest = T.mergeState(local, remote, true);
  expect(guest.weights).toEqual({ chips: 5, f1: 1 });
  expect(guest.total).toBe(12);
  expect(guest.reactions).toEqual({ a: "up", b: "up" });
  const same = T.mergeState(local, remote, false);
  expect(same.weights.chips).toBe(3);
  expect(same.total).toBe(10);
});

test("a fresh store belongs to no account", () => {
  expect(T.reset().owner).toBeNull();
});
