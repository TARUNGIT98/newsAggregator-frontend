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
