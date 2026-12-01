import React from "react";
import { Flame, Leaf, Search, Spark } from "./Icons";

export const REGIONS = [
  ["us", "United States"],
  ["gb", "United Kingdom"],
  ["in", "India"],
  ["ca", "Canada"],
  ["au", "Australia"],
  ["sg", "Singapore"],
];

const Header = ({ query, onQuery, country, onCountry, streak, known }) => (
  <header className="border-b border-line bg-white">
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center gap-4">
      <a href="/" className="flex items-center gap-2.5 text-ink no-underline">
        <span className="w-10 h-10 rounded-xl bg-brand flex items-center justify-center text-white">
          <Leaf size={22} />
        </span>
        <span className="font-display text-[26px] font-bold tracking-tight">Curator</span>
      </a>

      <div className="relative flex items-center flex-[1_1_240px] order-last sm:order-none">
        <label htmlFor="search" className="sr-only">Search stories</label>
        <Search className="absolute left-3.5 text-muted" />
        <input id="search" type="search" value={query} onChange={(e) => onQuery(e.target.value)}
               placeholder="Search stories, topics or sources"
               className="w-full h-11 pl-10 pr-4 rounded-xl border border-line bg-white text-[15px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand/40" />
      </div>

      <div className="flex items-center gap-2 ml-auto sm:ml-0">
        <label htmlFor="region" className="sr-only">Region</label>
        <select id="region" value={country} onChange={(e) => onCountry(e.target.value)}
                className="h-11 px-3 rounded-xl border border-line bg-white text-[15px] font-medium text-ink cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand/40">
          {REGIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <span className="hidden md:flex items-center gap-1.5 h-11 px-3.5 rounded-full bg-dash-soft text-dash-deep text-sm font-bold"
              title="Days in a row you finished your Daily 5">
          <Flame /> {streak}-day streak
        </span>
        <span className="hidden md:flex items-center gap-1.5 h-11 px-3.5 rounded-full bg-brand-soft text-brand-deep text-sm font-bold"
              title="How well Alfred, your AI assistant, knows your taste">
          <Spark /> Alfred knows you {known}%
        </span>
      </div>
    </div>
  </header>
);

export default Header;
