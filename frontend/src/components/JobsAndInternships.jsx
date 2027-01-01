import React, { useState, useEffect, useMemo } from "react";
import {
  Briefcase,
  MapPin,
  Clock,
  ArrowRight,
  Sparkles,
  Search,
  CheckCircle2,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  SlidersHorizontal,
  X,
  Info,
  RefreshCw,
  AlertTriangle,
  Building2,
  IndianRupee,
  RotateCcw,
  Eye,
} from "lucide-react";
import { JobManager } from "./JobManager";
import { CURATED_LISTINGS, IS_DEMO_JOB_DATA } from "../data/curatedJobs";
import {
  SALARY_FILTER_OPTIONS,
  formatPostedDate,
  computeJobMatch,
  filterJobs,
  loadBookmarks,
  saveBookmarks,
} from "../utils/jobsHelper";

const DEFAULT_FILTERS = {
  searchTerm: "",
  type: "all",
  location: "all",
  workMode: "all",
  experienceLevel: "all",
  salary: "all",
  savedOnly: false,
};

const getWorkModeStyle = (mode) => {
  if (mode === "Remote") {
    return "bg-emerald-500/10 text-emerald-300 border-emerald-500/25";
  }
  if (mode === "Hybrid") {
    return "bg-violet-500/10 text-violet-300 border-violet-500/25";
  }
  return "bg-sky-500/10 text-sky-300 border-sky-500/25";
};

const getMatchBadgeStyle = (pct) => {
  if (pct >= 70) return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  if (pct >= 40) return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  return "bg-rose-500/15 text-rose-300 border-rose-500/30";
};

const getMatchBarColor = (pct) => {
  if (pct >= 70) return "bg-gradient-to-r from-emerald-500 to-teal-400";
  if (pct >= 40) return "bg-gradient-to-r from-amber-500 to-yellow-400";
  return "bg-gradient-to-r from-rose-500 to-pink-400";
};

export const JobsAndInternships = ({
  onSelectTargetJob,
  activeJob,
  activeResume = null,
  latestAnalysis = null,
}) => {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [bookmarkedIds, setBookmarkedIds] = useState(loadBookmarks);
  const [selectedJobDetails, setSelectedJobDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [showFilters, setShowFilters] = useState(true);
  const [sortBy, setSortBy] = useState("match"); // "match" | "newest"

  // Persist bookmarks whenever changed
  useEffect(() => {
    saveBookmarks(bookmarkedIds);
  }, [bookmarkedIds]);

  // Brief load check so loading state is clean and refreshes work reliably
  const refreshListings = () => {
    setLoading(true);
    setLoadError(null);
    const timer = setTimeout(() => {
      try {
        if (!Array.isArray(CURATED_LISTINGS)) {
          throw new Error("Unable to load job catalog.");
        }
        setLoading(false);
      } catch (err) {
        setLoadError(err.message || "Failed to load jobs & internships.");
        setLoading(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  };

  useEffect(() => {
    return refreshListings();
  }, []);

  // Close detailed job modal with Escape
  useEffect(() => {
    if (!selectedJobDetails) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedJobDetails(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedJobDetails]);

  const toggleBookmark = (jobId, e) => {
    if (e) e.stopPropagation();
    setBookmarkedIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
  };

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const locationOptions = useMemo(
    () => Array.from(new Set(CURATED_LISTINGS.map((j) => j.city))).sort(),
    []
  );

  // Enrich each job with live resume match metrics
  const enrichedJobs = useMemo(() => {
    return CURATED_LISTINGS.map((job) => ({
      ...job,
      match: computeJobMatch(job, activeResume, latestAnalysis),
    }));
  }, [activeResume, latestAnalysis]);

  const hasResumeData = enrichedJobs.some((j) => j.match.hasResumeData);

  const filteredListings = useMemo(() => {
    const matched = filterJobs(enrichedJobs, filters, bookmarkedIds);
    return [...matched].sort((a, b) => {
      if (sortBy === "match" && hasResumeData) {
        return (b.match.matchPct ?? -1) - (a.match.matchPct ?? -1);
      }
      return new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime();
    });
  }, [enrichedJobs, filters, bookmarkedIds, sortBy, hasResumeData]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.searchTerm.trim()) count += 1;
    if (filters.type !== "all") count += 1;
    if (filters.location !== "all") count += 1;
    if (filters.workMode !== "all") count += 1;
    if (filters.experienceLevel !== "all") count += 1;
    if (filters.salary !== "all") count += 1;
    return count;
  }, [filters]);

  const handleAnalyzeRole = (job) => {
    setSelectedJobDetails(null);
    onSelectTargetJob({
      title: job.title,
      company: job.company,
      description: [
        job.description,
        job.responsibilities?.length ? `\nResponsibilities:\n- ${job.responsibilities.join("\n- ")}` : "",
        job.requirements?.length ? `\nRequirements:\n- ${job.requirements.join("\n- ")}` : "",
        job.tags?.length ? `\nRequired Skills: ${job.tags.join(", ")}.` : "",
      ].join(""),
      requiredSkills: job.tags,
    });
  };

  return (
    <div className="w-full space-y-6 sm:space-y-8 text-left">
      {/* Main Jobs & Internships Card */}
      <div className="bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-4 sm:p-6 shadow-2xl">
        {/* Transparent Demo Data Notice */}
        {IS_DEMO_JOB_DATA && (
          <div className="mb-5 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="text-amber-300 font-semibold">
                Demo Role Catalog (Live Job API Not Configured):
              </strong>{" "}
              <span className="text-slate-300">
                Listings below are clearly labeled <strong>sample role profiles</strong> with
                indicative <strong>INR</strong> salary/stipend ranges — not live vacancies. Every{" "}
                <strong>Apply Now</strong> button opens the company&apos;s genuine official careers
                portal so you can search verified openings.
              </span>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4 mb-5">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400 flex-shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-base">
                Jobs & Internships Directory
              </h3>
              <p className="text-xs text-slate-400">
                Search sample Indian tech roles in INR, bookmark favorites, and match against your resume
              </p>
            </div>
          </div>

          {/* All Roles / Saved Jobs Toggle + Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => updateFilter("savedOnly", false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  !filters.savedOnly
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                All Roles ({CURATED_LISTINGS.length})
              </button>
              <button
                type="button"
                onClick={() => updateFilter("savedOnly", true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  filters.savedOnly
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Saved ({bookmarkedIds.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={refreshListings}
              disabled={loading}
              className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              title="Refresh listings"
              aria-label="Refresh listings"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-indigo-400" : ""}`} />
            </button>
          </div>
        </div>

        {/* Resume Match Context Strip */}
        {!hasResumeData && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-xs text-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400 flex-shrink-0" />
              <span>
                Upload & analyze your resume on the <strong>Resume Analysis</strong> tab to unlock
                personalized skill match percentages on every role.
              </span>
            </span>
          </div>
        )}

        {/* Search & Filter Toggle Row */}
        <div className="flex flex-col sm:flex-row gap-2.5 mb-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.searchTerm}
              onChange={(e) => updateFilter("searchTerm", e.target.value)}
              placeholder="Search by job title, company, or technology (e.g. React, Python, Razorpay)..."
              aria-label="Search jobs by title, company, or technology"
              className="w-full pl-10 pr-9 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-xs sm:text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            {filters.searchTerm && (
              <button
                type="button"
                onClick={() => updateFilter("searchTerm", "")}
                className="p-1 text-slate-500 hover:text-slate-200 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-950/70 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 transition-colors cursor-pointer flex-shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Multi-Filter Grid */}
        {showFilters && (
          <div className="mb-5 p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">
                  Job Type
                </label>
                <select
                  value={filters.type}
                  onChange={(e) => updateFilter("type", e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Types</option>
                  <option value="Full-Time">Full-Time</option>
                  <option value="Internship">Internship</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">
                  Location
                </label>
                <select
                  value={filters.location}
                  onChange={(e) => updateFilter("location", e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Locations</option>
                  {locationOptions.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">
                  Work Mode
                </label>
                <select
                  value={filters.workMode}
                  onChange={(e) => updateFilter("workMode", e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Modes</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">
                  Experience
                </label>
                <select
                  value={filters.experienceLevel}
                  onChange={(e) => updateFilter("experienceLevel", e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Levels</option>
                  <option value="Internship">Internship</option>
                  <option value="Entry">Entry Level</option>
                  <option value="Mid">Mid Level</option>
                  <option value="Senior">Senior Level</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-500 mb-1">
                  Salary (INR)
                </label>
                <select
                  value={filters.salary}
                  onChange={(e) => updateFilter("salary", e.target.value)}
                  className="w-full px-2.5 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  {SALARY_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <div className="flex items-center gap-2 text-slate-400">
                <span>
                  Showing <strong className="text-slate-200">{filteredListings.length}</strong> of{" "}
                  {filters.savedOnly ? bookmarkedIds.length : CURATED_LISTINGS.length} roles
                </span>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Filters</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 text-[11px]">Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-2 py-1 bg-slate-950 border border-slate-800 rounded-lg text-[11px] text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="match">Best Match %</option>
                  <option value="newest">Newest Posted</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Error State */}
        {loadError && !loading && (
          <div
            role="alert"
            className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center space-y-3"
          >
            <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
            <div>
              <h4 className="text-sm font-bold text-rose-200">Unable to load job listings</h4>
              <p className="text-xs text-rose-300/80 mt-1">{loadError}</p>
            </div>
            <button
              type="button"
              onClick={refreshListings}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Loading Skeleton State */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Loading jobs">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 animate-pulse space-y-3"
              >
                <div className="flex justify-between">
                  <div className="h-5 w-24 bg-slate-800 rounded-full" />
                  <div className="h-5 w-20 bg-slate-800 rounded-full" />
                </div>
                <div className="h-4 w-3/4 bg-slate-800 rounded" />
                <div className="h-3 w-1/3 bg-slate-800 rounded" />
                <div className="h-1.5 w-full bg-slate-800 rounded-full" />
                <div className="flex gap-2 pt-2">
                  <div className="h-8 flex-1 bg-slate-800 rounded-lg" />
                  <div className="h-8 flex-1 bg-slate-800 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && !loadError && filteredListings.length === 0 && (
          <div className="py-12 px-4 rounded-2xl bg-slate-950/40 border border-dashed border-slate-800 text-center space-y-3">
            {filters.savedOnly ? (
              <>
                <Bookmark className="w-10 h-10 text-slate-600 mx-auto" />
                <h4 className="text-sm font-bold text-slate-200">No saved jobs yet</h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Click the bookmark icon on any role card to save it here for quick comparison and application later.
                </p>
                <button
                  type="button"
                  onClick={() => updateFilter("savedOnly", false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <span>Browse All Roles</span>
                </button>
              </>
            ) : (
              <>
                <Search className="w-10 h-10 text-slate-600 mx-auto" />
                <h4 className="text-sm font-bold text-slate-200">No matching roles found</h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Try widening your salary range, changing location/work mode, or clearing your search keywords.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset All Filters</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* Listings Grid */}
        {!loading && !loadError && filteredListings.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredListings.map((item) => {
              const isSelected = activeJob?.title === item.title;
              const isSaved = bookmarkedIds.includes(item.id);
              const { matchedTags, matchPct, hasResumeData: jobHasMatch } = item.match;

              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedJobDetails(item)}
                  className={`p-4 rounded-xl border transition-all flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? "bg-blue-500/10 border-blue-500/60 shadow-lg"
                      : "bg-slate-950/40 border-slate-800 hover:border-indigo-500/40"
                  }`}
                >
                  <div>
                    {/* Top Row: Badges + Bookmark */}
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                            item.type === "Internship"
                              ? "bg-amber-500/10 text-amber-300 border-amber-500/20"
                              : "bg-blue-500/10 text-blue-300 border-blue-500/20"
                          }`}
                        >
                          {item.type}
                        </span>
                        <span
                          className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${getWorkModeStyle(
                            item.workMode
                          )}`}
                        >
                          {item.workMode}
                        </span>
                        {item.isDemo && (
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                            Sample
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => toggleBookmark(item.id, e)}
                        aria-label={isSaved ? `Remove ${item.title} from saved jobs` : `Bookmark ${item.title}`}
                        title={isSaved ? "Saved — click to remove" : "Bookmark this role"}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer flex-shrink-0 ${
                          isSaved
                            ? "bg-amber-500/15 border-amber-500/40 text-amber-400"
                            : "bg-slate-900 border-slate-800 text-slate-400 hover:text-amber-300 hover:border-slate-700"
                        }`}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-4 h-4" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Title & Company */}
                    <h4 className="font-bold text-sm text-slate-100 leading-snug">{item.title}</h4>
                    <p className="text-xs text-slate-400 mt-0.5 mb-2.5 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>{item.company}</span>
                      <span className="text-slate-600">•</span>
                      <span>{item.experienceLevel}</span>
                    </p>

                    {/* Salary (INR), Location & Posted Date */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-400 mb-3">
                      <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-400">
                        <IndianRupee className="w-3 h-3" />
                        <span>{item.stipend.replace("₹", "")}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-500" />
                        {item.location}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Clock className="w-3 h-3" />
                        {formatPostedDate(item.postedDate)}
                      </span>
                    </div>

                    {/* Resume Match Percentage Bar */}
                    {jobHasMatch && (
                      <div className="mb-3 p-2.5 rounded-lg bg-slate-900/70 border border-slate-800/80">
                        <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
                          <span className="text-slate-400 font-medium">Resume Skill Match</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getMatchBadgeStyle(
                              matchPct
                            )}`}
                          >
                            {matchPct}% ({matchedTags.length}/{item.tags.length})
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${getMatchBarColor(
                              matchPct
                            )}`}
                            style={{ width: `${Math.max(6, matchPct)}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Tech Stack Tags */}
                    <div className="flex flex-wrap gap-1 mb-4">
                      {item.tags.map((tag, tIdx) => {
                        const isMatched = jobHasMatch && matchedTags.includes(tag);
                        return (
                          <span
                            key={tIdx}
                            className={`text-[10px] px-2 py-0.5 rounded-md border ${
                              isMatched
                                ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                                : "bg-slate-900 border-slate-800 text-slate-300"
                            }`}
                          >
                            {isMatched ? `✓ ${tag}` : tag}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div
                    className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800/70"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedJobDetails(item)}
                      className="py-2 px-2.5 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAnalyzeRole(item)}
                      className={`py-2 px-2.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-blue-500 text-white"
                          : "bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Match</span>
                        </>
                      )}
                    </button>

                    <a
                      href={item.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-2.5 rounded-lg text-[11px] font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white flex items-center justify-center gap-1 transition-all"
                      title={`Opens official ${item.company} careers portal`}
                    >
                      <span>Apply Now</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detailed Job Description Modal */}
      {selectedJobDetails && (
        <div
          onClick={() => setSelectedJobDetails(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[88vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-left"
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                      selectedJobDetails.type === "Internship"
                        ? "bg-amber-500/10 text-amber-300 border-amber-500/20"
                        : "bg-blue-500/10 text-blue-300 border-blue-500/20"
                    }`}
                  >
                    {selectedJobDetails.type}
                  </span>
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${getWorkModeStyle(
                      selectedJobDetails.workMode
                    )}`}
                  >
                    {selectedJobDetails.workMode}
                  </span>
                  {selectedJobDetails.isDemo && (
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      Sample Profile • Demo
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-bold text-slate-100 leading-snug">
                  {selectedJobDetails.title}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {selectedJobDetails.company} • {selectedJobDetails.experienceLevel} Level
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedJobDetails(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer flex-shrink-0"
                aria-label="Close job details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-5 overflow-y-auto dark-scrollbar space-y-5 flex-1 text-xs">
              {/* Meta Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] uppercase text-slate-500 block mb-0.5">
                    Indicative Pay (INR)
                  </span>
                  <span className="font-mono font-bold text-emerald-400">
                    {selectedJobDetails.stipend}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] uppercase text-slate-500 block mb-0.5">
                    Location
                  </span>
                  <span className="font-medium text-slate-200">{selectedJobDetails.location}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
                  <span className="text-[10px] uppercase text-slate-500 block mb-0.5">
                    Posted
                  </span>
                  <span className="font-medium text-slate-200">
                    {formatPostedDate(selectedJobDetails.postedDate)}
                  </span>
                </div>
              </div>

              {/* Match Summary in Modal */}
              {selectedJobDetails.match?.hasResumeData && (
                <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-200 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-400" />
                      Your Resume Match
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getMatchBadgeStyle(
                        selectedJobDetails.match.matchPct
                      )}`}
                    >
                      {selectedJobDetails.match.matchPct}% Match
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedJobDetails.match.matchedTags.map((s) => (
                      <span
                        key={`m-${s}`}
                        className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-medium"
                      >
                        ✓ {s}
                      </span>
                    ))}
                    {selectedJobDetails.match.missingTags.map((s) => (
                      <span
                        key={`g-${s}`}
                        className="px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px] font-medium"
                      >
                        Missing: {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-bold text-slate-200 uppercase tracking-wider text-[11px] mb-1.5">
                  Role Overview
                </h4>
                <p className="text-slate-300 leading-relaxed">{selectedJobDetails.description}</p>
              </div>

              {selectedJobDetails.responsibilities?.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-200 uppercase tracking-wider text-[11px] mb-2">
                    Key Responsibilities
                  </h4>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-300 leading-relaxed">
                    {selectedJobDetails.responsibilities.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedJobDetails.requirements?.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-200 uppercase tracking-wider text-[11px] mb-2">
                    Typical Requirements
                  </h4>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-300 leading-relaxed">
                    {selectedJobDetails.requirements.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedJobDetails.benefits?.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-200 uppercase tracking-wider text-[11px] mb-2">
                    Notes & Benefits
                  </h4>
                  <ul className="space-y-1.5 list-disc list-inside text-slate-400 leading-relaxed">
                    {selectedJobDetails.benefits.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-slate-400">
                <strong className="text-amber-300">Note:</strong> Clicking{" "}
                <strong>Apply Now</strong> takes you directly to the official{" "}
                <strong>{selectedJobDetails.company}</strong> careers portal (
                <span className="font-mono text-slate-300 break-all">
                  {selectedJobDetails.applyUrl}
                </span>
                ) to view genuine, live vacancies.
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={(e) => toggleBookmark(selectedJobDetails.id, e)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  bookmarkedIds.includes(selectedJobDetails.id)
                    ? "bg-amber-500/15 border-amber-500/40 text-amber-300"
                    : "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200"
                }`}
              >
                {bookmarkedIds.includes(selectedJobDetails.id) ? (
                  <>
                    <BookmarkCheck className="w-4 h-4" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" />
                    <span>Save Job</span>
                  </>
                )}
              </button>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => handleAnalyzeRole(selectedJobDetails)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Set Target & Analyze</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <a
                  href={selectedJobDetails.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white inline-flex items-center justify-center gap-1.5 transition-all"
                >
                  <span>Apply Now</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Custom Job Creator & Manager (preserved) */}
      <JobManager activeJob={activeJob} onJobSelected={onSelectTargetJob} />
    </div>
  );
};
