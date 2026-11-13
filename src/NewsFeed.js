import React, { useEffect, useState } from "react";
import axios from "axios";
import "./index.css";

const API_BASE =
  process.env.REACT_APP_API_URL || "https://newsaggregator-backend-ijc1.onrender.com";

// Render's free tier sleeps when idle; a cold start can take close to a minute.
const api = axios.create({ baseURL: API_BASE, timeout: 90000 });

const CATEGORIES = [
  ["general", "General"],
  ["business", "Business"],
  ["technology", "Technology"],
  ["science", "Science"],
  ["health", "Health"],
  ["sports", "Sports"],
  ["entertainment", "Entertainment"],
];

const REGIONS = [
  ["us", "United States"],
  ["gb", "United Kingdom"],
  ["in", "India"],
  ["ca", "Canada"],
  ["au", "Australia"],
  ["sg", "Singapore"],
];

// Matches MIN_RELEVANCE in the backend's AIFilteringService
const RELEVANT = 0.25;

const errorMessage = (err) =>
  err.response?.data?.error ||
  (err.code === "ECONNABORTED"
    ? "The server took too long to respond. Please try again."
    : "Couldn't reach the server. Please try again in a moment.");

const timeAgo = (iso) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (!Number.isFinite(minutes) || minutes < 0) return "";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}h ago`;
  return `${Math.round(minutes / (60 * 24))}d ago`;
};

const fieldClass =
  "p-2 rounded border border-white/20 bg-transparent focus:outline-none focus:ring-2 focus:ring-cyan-300";

const NewsFeed = () => {
  const [userId, setUserId] = useState("");
  const [interests, setInterests] = useState("");
  const [category, setCategory] = useState("general");
  const [country, setCountry] = useState("us");
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [personalised, setPersonalised] = useState(false);
  // "waking" until the backend answers its health check
  const [server, setServer] = useState("waking");

  const loadNews = async (params) => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get("/api/news", { params });
      setArticles(data);
      setPersonalised(Boolean(params.userId));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Wake the backend as soon as the page opens, then show the default feed.
  useEffect(() => {
    api
      .get("/api/health")
      .then(() => setServer("ready"))
      .catch(() => setServer("down"));
    loadNews({ category: "general", country: "us" });
  }, []);

  // Prefill interests for a returning user.
  const loadInterests = async () => {
    const id = userId.trim();
    if (!id || interests.trim()) return;
    try {
      const { data } = await api.get(`/api/preferences/${encodeURIComponent(id)}`);
      setInterests(data.preferredCategories || "");
    } catch {
      // No saved interests yet; nothing to prefill
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const id = userId.trim();
    if (id && interests.trim()) {
      try {
        await api.post(`/api/preferences/update/${encodeURIComponent(id)}`, {
          preferredCategories: interests.trim(),
        });
      } catch (err) {
        setError(errorMessage(err));
        return;
      }
    }
    const params = { category, country };
    if (id) params.userId = id;
    loadNews(params);
  };

  return (
    <div className="bg-gray-800/90 rounded-xl shadow-2xl p-6">
      {server === "waking" && (
        <p className="mb-4 text-center text-sm text-cyan-200">
          Waking up the server. Free hosting sleeps when idle, so the first load can take up to a minute.
        </p>
      )}

      <form onSubmit={onSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col">
            <label className="mb-1 font-semibold" htmlFor="category">Category</label>
            <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}
                    className={`${fieldClass} cursor-pointer`}>
              {CATEGORIES.map(([value, label]) => (
                <option key={value} value={value} className="bg-gray-800">{label}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col">
            <label className="mb-1 font-semibold" htmlFor="region">Region</label>
            <select id="region" value={country} onChange={(e) => setCountry(e.target.value)}
                    className={`${fieldClass} cursor-pointer`}>
              {REGIONS.map(([value, label]) => (
                <option key={value} value={value} className="bg-gray-800">{label}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col">
            <label className="mb-1 font-semibold" htmlFor="userId">
              User ID <span className="font-normal text-gray-300">(optional)</span>
            </label>
            <input id="userId" type="text" value={userId} onChange={(e) => setUserId(e.target.value)}
                   onBlur={loadInterests} placeholder="Pick any name to save your interests"
                   className={fieldClass} />
          </div>
          <div className="flex flex-col">
            <label className="mb-1 font-semibold" htmlFor="interests">
              Your interests <span className="font-normal text-gray-300">(optional)</span>
            </label>
            <input id="interests" type="text" value={interests} onChange={(e) => setInterests(e.target.value)}
                   placeholder="e.g. AI chips, Formula 1, climate" maxLength={500}
                   disabled={!userId.trim()} className={`${fieldClass} disabled:opacity-50`} />
          </div>
        </div>
        <p className="mt-3 text-sm text-gray-300">
          With a user ID and interests, the AI ranks stories by how closely they match what you care about.
        </p>

        <div className="flex justify-center mt-6">
          <button type="submit" disabled={loading}
                  className="px-6 py-3 rounded-full bg-cyan-500 hover:bg-cyan-600 disabled:opacity-60 transition-colors font-bold text-gray-900 shadow-md focus:outline-none focus:ring-2 focus:ring-cyan-400">
            {loading ? "Fetching…" : "Fetch News"}
          </button>
        </div>
      </form>

      <div className="mt-8" aria-live="polite">
        {error && (
          <div className="text-center">
            <p className="text-red-300 text-lg">{error}</p>
          </div>
        )}

        {loading && (
          <ul className="space-y-6" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <li key={i} className="bg-gray-700 p-6 rounded-xl animate-pulse">
                <div className="h-6 bg-gray-600 rounded w-3/4 mb-4" />
                <div className="h-4 bg-gray-600 rounded w-full mb-2" />
                <div className="h-4 bg-gray-600 rounded w-5/6" />
              </li>
            ))}
          </ul>
        )}

        {!loading && !error && articles.length === 0 && (
          <p className="text-center text-gray-200">No articles found for this search.</p>
        )}

        {!loading && personalised && articles.length > 0 && (
          <p className="mb-4 text-center text-sm text-cyan-200">Ranked by match to your interests.</p>
        )}

        {!loading && (
          <ul className="space-y-6">
            {articles.map((article) => (
              <li key={article.url}
                  className="bg-gray-700 rounded-xl shadow-xl overflow-hidden hover:scale-[1.01] transform transition duration-300 flex flex-col sm:flex-row">
                {article.urlToImage && (
                  <img src={article.urlToImage} alt="" loading="lazy"
                       onError={(e) => { e.currentTarget.style.display = "none"; }}
                       className="sm:w-48 h-40 sm:h-auto object-cover flex-shrink-0 bg-gray-600" />
                )}
                <div className="p-6">
                  <div className="flex flex-wrap items-center gap-2 mb-2 text-sm text-gray-300">
                    {article.source?.name && <span>{article.source.name}</span>}
                    {article.publishedAt && <span>· {timeAgo(article.publishedAt)}</span>}
                    {article.relevance >= RELEVANT && (
                      <span className="ml-auto px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 text-xs font-semibold">
                        Matches your interests
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold mb-2">{article.title}</h3>
                  <p className="mb-4 text-gray-200">{article.summary || article.description}</p>
                  <a href={article.url} target="_blank" rel="noopener noreferrer"
                     className="text-cyan-300 hover:underline font-semibold">
                    Read more
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default NewsFeed;
