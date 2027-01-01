import React, { useState, useEffect, useMemo } from "react";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Download,
  Trash2,
  RefreshCw,
  Sparkles,
  Briefcase,
  Bookmark,
  Target,
  ArrowRight,
} from "lucide-react";
import { exportAnalysisToPdf } from "../utils/exportPdf";
import { exportAnalyticsDashboardToPdf } from "../utils/exportAnalyticsPdf";
import {
  computeCompositeScore,
  filterAnalysesByDate,
  computeDashboardAnalytics,
} from "../utils/analyticsHelper";
import { loadBookmarks } from "../utils/jobsHelper";

/**
 * Lightweight, responsive SVG line chart with interactive hover tooltips.
 */
const ScoreLineChart = ({ points, seriesKey, color, gradientId, label }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!points || points.length === 0) return null;

  const width = 560;
  const height = 190;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const getX = (idx) =>
    points.length === 1 ? padL + innerW / 2 : padL + (idx / (points.length - 1)) * innerW;
  const getY = (val) => padT + innerH - (Math.min(100, Math.max(0, val)) / 100) * innerH;

  const coords = points.map((pt, idx) => ({
    x: getX(idx),
    y: getY(pt[seriesKey]),
    pt,
  }));

  const linePath = coords
    .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + innerH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : "";

  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null;
  const ticks = [0, 25, 50, 75, 100];

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label={label}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines + Y-axis labels */}
        {ticks.map((t) => {
          const gy = getY(t);
          return (
            <g key={t}>
              <line
                x1={padL}
                x2={width - padR}
                y1={gy}
                y2={gy}
                stroke="#334155"
                strokeOpacity="0.35"
                strokeDasharray="3 3"
              />
              <text
                x={padL - 8}
                y={gy + 3}
                textAnchor="end"
                className="fill-slate-500 text-[9px] font-mono"
              >
                {t}
              </text>
            </g>
          );
        })}

        {/* Area fill */}
        {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

        {/* Line stroke */}
        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Data points */}
        {coords.map((c, idx) => (
          <g
            key={c.pt.id}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={c.x} cy={c.y} r="10" fill="transparent" />
            <circle
              cx={c.x}
              cy={c.y}
              r={hoveredIdx === idx ? "5.5" : "4"}
              fill={color}
              stroke="#0f172a"
              strokeWidth="2"
            />
          </g>
        ))}

        {/* X-axis date labels (sampled neatly so labels never overlap) */}
        {coords.map((c, idx) => {
          const step = Math.max(1, Math.ceil(coords.length / 6));
          if (idx !== 0 && idx !== coords.length - 1 && idx % step !== 0) return null;
          return (
            <text
              key={`lbl-${c.pt.id}`}
              x={c.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-slate-500 text-[9px]"
            >
              {c.pt.label}
            </text>
          );
        })}
      </svg>

      {/* Interactive Tooltip */}
      {activePoint && (
        <div
          className="absolute top-0 right-0 sm:right-2 pointer-events-none px-3 py-2 rounded-xl bg-slate-950/95 border border-slate-700 text-[11px] shadow-xl max-w-[210px] z-10"
        >
          <p className="font-bold text-slate-100 truncate">{activePoint.pt.jobTitle}</p>
          <p className="text-slate-400 text-[10px]">{activePoint.pt.fullDate}</p>
          <p className="font-mono font-bold mt-1" style={{ color }}>
            {label}: {activePoint.pt[seriesKey]}%
          </p>
        </div>
      )}
    </div>
  );
};

const DATE_FILTER_OPTIONS = [
  { id: "all", label: "All Time" },
  { id: "7d", label: "7 Days" },
  { id: "30d", label: "30 Days" },
  { id: "90d", label: "90 Days" },
  { id: "custom", label: "Custom" },
];

export const AnalyticsDashboard = ({ onNavigateToAnalyzer }) => {
  const [analyses, setAnalyses] = useState([]);
  const [savedJobsCount, setSavedJobsCount] = useState(0);
  const [bookmarkedJobsCount, setBookmarkedJobsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & view state
  const [dateRange, setDateRange] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [activityView, setActivityView] = useState("weekly"); // "weekly" | "monthly"

  const fetchAnalyticsData = async () => {
    const token = localStorage.getItem("resume_analyzer_token");
    if (!token) {
      setLoading(false);
      setError("Please sign in to view your analytics.");
      return;
    }

    setLoading(true);
    setError(null);
    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      const [analysesRes, jobsRes] = await Promise.all([
        fetch(`${apiUrl}/analysis`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${apiUrl}/jobs`, {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null),
      ]);

      const analysesData = await analysesRes.json();
      if (!analysesRes.ok) {
        throw new Error(analysesData.message || "Failed to load analysis history.");
      }

      setAnalyses(Array.isArray(analysesData.analyses) ? analysesData.analyses : []);

      if (jobsRes && jobsRes.ok) {
        const jobsData = await jobsRes.json();
        setSavedJobsCount(Array.isArray(jobsData.jobs) ? jobsData.jobs.length : 0);
      } else {
        setSavedJobsCount(0);
      }

      setBookmarkedJobsCount(loadBookmarks().length);
    } catch (err) {
      setError(err.message || "Unable to load analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const handleDeleteAnalysis = async (id) => {
    const token = localStorage.getItem("resume_analyzer_token");
    if (!token) return;
    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      const res = await fetch(`${apiUrl}/analysis/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        setAnalyses((prev) => prev.filter((item) => item._id !== id));
      }
    } catch (err) {
      console.error("Failed to delete analysis record:", err);
    }
  };

  const filteredAnalyses = useMemo(
    () => filterAnalysesByDate(analyses, { range: dateRange, startDate, endDate }),
    [analyses, dateRange, startDate, endDate]
  );

  const analytics = useMemo(
    () =>
      computeDashboardAnalytics(
        filteredAnalyses,
        analyses,
        savedJobsCount,
        bookmarkedJobsCount
      ),
    [filteredAnalyses, analyses, savedJobsCount, bookmarkedJobsCount]
  );

  const dateRangeLabel = useMemo(() => {
    if (dateRange === "7d") return "Last 7 Days";
    if (dateRange === "30d") return "Last 30 Days";
    if (dateRange === "90d") return "Last 90 Days";
    if (dateRange === "custom") {
      return `${startDate || "Start"} to ${endDate || "Today"}`;
    }
    return "All Time";
  }, [dateRange, startDate, endDate]);

  const activeBuckets =
    activityView === "weekly"
      ? analytics.weeklyMonthly.weeklyBuckets
      : analytics.weeklyMonthly.monthlyBuckets;
  const maxBucketCount = Math.max(1, ...activeBuckets.map((b) => b.count));

  const renderDeltaBadge = (delta) => {
    if (delta > 0) {
      return (
        <span className="inline-flex items-center gap-1 text-emerald-400 font-mono font-bold">
          <TrendingUp className="w-3.5 h-3.5" />+{delta} pts
        </span>
      );
    }
    if (delta < 0) {
      return (
        <span className="inline-flex items-center gap-1 text-rose-400 font-mono font-bold">
          <TrendingDown className="w-3.5 h-3.5" />
          {delta} pts
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-slate-400 font-mono font-bold">
        <Minus className="w-3.5 h-3.5" />0 pts
      </span>
    );
  };

  return (
    <div className="w-full space-y-6 text-left">
      <div className="bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-4 sm:p-6 shadow-2xl">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800/80 pb-4 mb-5 gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 flex-shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-base">
                Analytics & Performance History
              </h3>
              <p className="text-xs text-slate-400">
                Real-time insights calculated strictly from your saved resume analyses
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportAnalyticsDashboardToPdf({ analytics, dateRangeLabel })
              }
              disabled={loading || analytics.totalAnalyses === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white transition-all disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Analytics PDF</span>
            </button>

            <button
              type="button"
              onClick={fetchAnalyticsData}
              disabled={loading}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? "animate-spin text-indigo-400" : ""}`}
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="py-14 text-center text-slate-400">
            <RefreshCw className="w-7 h-7 animate-spin text-indigo-500 mx-auto mb-2.5" />
            <p className="text-xs">Loading your historical ATS analytics...</p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div
            role="alert"
            className="p-6 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-center space-y-3"
          >
            <AlertTriangle className="w-8 h-8 text-rose-400 mx-auto" />
            <p className="text-sm font-semibold text-rose-200">{error}</p>
            <button
              type="button"
              onClick={fetchAnalyticsData}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Empty State (No analyses completed yet) */}
        {!loading && !error && analyses.length === 0 && (
          <div className="py-14 px-4 rounded-2xl bg-slate-950/40 border border-dashed border-slate-800 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto text-indigo-400">
              <BarChart3 className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-100 mb-1">
                No resume analyses recorded yet
              </h4>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                Complete your first AI resume analysis to unlock real ATS score trends, role
                matching history, improvement deltas, and skill gap statistics.
              </p>
            </div>

            {/* Real Job Tracking preview even before first analysis */}
            <div className="inline-flex flex-wrap items-center justify-center gap-3 text-[11px] text-slate-400 bg-slate-900/70 px-4 py-2 rounded-xl border border-slate-800">
              <span>
                Saved Target Jobs: <strong className="text-slate-200">{savedJobsCount}</strong>
              </span>
              <span>•</span>
              <span>
                Bookmarked Roles: <strong className="text-slate-200">{bookmarkedJobsCount}</strong>
              </span>
            </div>

            {onNavigateToAnalyzer && (
              <div>
                <button
                  type="button"
                  onClick={onNavigateToAnalyzer}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-lg shadow-indigo-500/20 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Run Your First Resume Analysis</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Real Historical Dashboard */}
        {!loading && !error && analyses.length > 0 && (
          <div className="space-y-6">
            {/* Date Filter Controls */}
            <div className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <Calendar className="w-4 h-4 text-indigo-400 mr-1" />
                {DATE_FILTER_OPTIONS.map((opt) => (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() => setDateRange(opt.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      dateRange === opt.id
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {dateRange === "custom" && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    aria-label="Start date"
                    className="px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <span className="text-slate-500">to</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    aria-label="End date"
                    className="px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}
            </div>

            {/* Empty Date Range State */}
            {filteredAnalyses.length === 0 ? (
              <div className="py-10 px-4 rounded-2xl bg-slate-950/40 border border-dashed border-slate-800 text-center space-y-3">
                <Calendar className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-sm font-semibold text-slate-200">
                  No analyses found for {dateRangeLabel}
                </p>
                <p className="text-xs text-slate-400">
                  You have {analyses.length} total saved scan{analyses.length === 1 ? "" : "s"} outside this range.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setDateRange("all");
                    setStartDate("");
                    setEndDate("");
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Show All Time
                </button>
              </div>
            ) : (
              <>
                {/* KPI Cards Row */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                    <span className="text-[11px] text-slate-400 uppercase font-semibold block mb-1">
                      Resumes Scanned
                    </span>
                    <span className="text-2xl font-extrabold text-slate-100">
                      {analytics.totalAnalyses}
                    </span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      {dateRangeLabel}
                    </span>
                  </div>

                  <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                    <span className="text-[11px] text-slate-400 uppercase font-semibold block mb-1">
                      Avg Overall ATS
                    </span>
                    <span className="text-2xl font-extrabold text-emerald-400">
                      {analytics.avgOverallScore}%
                    </span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Best: {analytics.bestOverallScore}%
                    </span>
                  </div>

                  <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                    <span className="text-[11px] text-slate-400 uppercase font-semibold block mb-1">
                      Avg Role Match
                    </span>
                    <span className="text-2xl font-extrabold text-indigo-400">
                      {analytics.avgMatchScore}%
                    </span>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      Parseability: {analytics.avgAtsScore}%
                    </span>
                  </div>

                  <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                    <span className="text-[11px] text-slate-400 uppercase font-semibold block mb-1">
                      Resume Progress
                    </span>
                    {analytics.improvement?.hasComparison ? (
                      <>
                        <div className="text-xl mt-0.5">
                          {renderDeltaBadge(analytics.improvement.overallDelta)}
                        </div>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          {analytics.improvement.firstOverall}% → {analytics.improvement.latestOverall}%
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-xl font-bold text-slate-300">Baseline</span>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          Run 2+ scans to track delta
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* History Line Charts: ATS Score & Role Matching Score */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                        ATS Score History
                      </h4>
                      <span className="text-[10px] text-slate-500">
                        {analytics.historyPoints.length} scan{analytics.historyPoints.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    <ScoreLineChart
                      points={analytics.historyPoints}
                      seriesKey="atsScore"
                      color="#34d399"
                      gradientId="atsGrad"
                      label="ATS Score"
                    />
                  </div>

                  <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                        Role Matching Score History
                      </h4>
                      <span className="text-[10px] text-slate-500">
                        {analytics.historyPoints.length} scan{analytics.historyPoints.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    <ScoreLineChart
                      points={analytics.historyPoints}
                      seriesKey="matchScore"
                      color="#818cf8"
                      gradientId="matchGrad"
                      label="Role Match"
                    />
                  </div>
                </div>

                {/* Weekly / Monthly Stats + Resume Improvement + Job Tracking */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Weekly & Monthly Analysis Volume */}
                  <div className="lg:col-span-5 p-4 bg-slate-950/50 rounded-xl border border-slate-800 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                        Analysis Activity
                      </h4>
                      <div className="inline-flex bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setActivityView("weekly")}
                          className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                            activityView === "weekly" ? "bg-indigo-600 text-white" : "text-slate-400"
                          }`}
                        >
                          Weekly
                        </button>
                        <button
                          type="button"
                          onClick={() => setActivityView("monthly")}
                          className={`px-2 py-1 rounded-md font-semibold cursor-pointer ${
                            activityView === "monthly" ? "bg-indigo-600 text-white" : "text-slate-400"
                          }`}
                        >
                          Monthly
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800">
                        <span className="text-[10px] text-slate-500 block">Last 7 Days</span>
                        <span className="text-lg font-extrabold text-slate-100">
                          {analytics.weeklyMonthly.last7Count}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800">
                        <span className="text-[10px] text-slate-500 block">Last 30 Days</span>
                        <span className="text-lg font-extrabold text-slate-100">
                          {analytics.weeklyMonthly.last30Count}
                        </span>
                      </div>
                    </div>

                    {/* Responsive Bar Chart */}
                    <div className="flex items-end gap-2 h-28 pt-2 px-1">
                      {activeBuckets.map((bucket) => {
                        const heightPct = (bucket.count / maxBucketCount) * 100;
                        return (
                          <div
                            key={bucket.label}
                            className="flex-1 flex flex-col items-center justify-end h-full gap-1"
                          >
                            <span className="text-[10px] font-mono text-slate-400">
                              {bucket.count}
                            </span>
                            <div className="w-full flex-1 flex items-end">
                              <div
                                className="w-full rounded-t-md bg-gradient-to-t from-indigo-600 to-violet-400 transition-all duration-500"
                                style={{ height: bucket.count > 0 ? `${Math.max(12, heightPct)}%` : "3px" }}
                              />
                            </div>
                            <span className="text-[9.5px] text-slate-500 truncate max-w-full">
                              {bucket.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Resume Improvement Breakdown */}
                  <div className="lg:col-span-4 p-4 bg-slate-950/50 rounded-xl border border-slate-800 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-400" />
                      <span>Improvement Progress</span>
                    </h4>
                    {analytics.improvement?.hasComparison ? (
                      <div className="space-y-2.5 text-xs">
                        <p className="text-[11px] text-slate-400">
                          Comparing your first ({analytics.improvement.firstDate}) vs latest (
                          {analytics.improvement.latestDate}) analysis:
                        </p>
                        <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                          <span className="text-slate-300">Overall Score</span>
                          {renderDeltaBadge(analytics.improvement.overallDelta)}
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                          <span className="text-slate-300">ATS Parseability</span>
                          {renderDeltaBadge(analytics.improvement.atsDelta)}
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                          <span className="text-slate-300">Role Match Fit</span>
                          {renderDeltaBadge(analytics.improvement.matchDelta)}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-slate-900/50 border border-dashed border-slate-800 text-xs text-slate-400">
                        You have 1 analysis so far (Overall Score:{" "}
                        <strong className="text-slate-200">
                          {analytics.improvement?.firstOverall}%
                        </strong>
                        ). Run another analysis after updating your resume to track exact score
                        improvements.
                      </div>
                    )}
                  </div>

                  {/* Real Job Tracking Statistics */}
                  <div className="lg:col-span-3 p-4 bg-slate-950/50 rounded-xl border border-slate-800 space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-blue-400" />
                      <span>Job Tracking</span>
                    </h4>
                    <div className="space-y-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                          <Target className="w-3.5 h-3.5 text-indigo-400" />
                          Roles Analyzed
                        </span>
                        <span className="font-mono font-bold text-slate-100">
                          {analytics.jobTracking.uniqueRolesAnalyzed}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                          <Briefcase className="w-3.5 h-3.5 text-blue-400" />
                          Saved JDs (DB)
                        </span>
                        <span className="font-mono font-bold text-slate-100">
                          {analytics.jobTracking.savedTargetJobs}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                          <Bookmark className="w-3.5 h-3.5 text-amber-400" />
                          Bookmarked
                        </span>
                        <span className="font-mono font-bold text-slate-100">
                          {analytics.jobTracking.bookmarkedRoles}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Skill Frequency Distribution */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-950/40 rounded-xl border border-slate-800">
                    <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Most Frequently Matched Skills</span>
                    </h4>
                    {analytics.topMatchedSkills.length > 0 ? (
                      <div className="space-y-2.5">
                        {analytics.topMatchedSkills.map((item, idx) => (
                          <div key={idx}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-medium text-slate-300">{item.name}</span>
                              <span className="text-slate-500 font-mono">
                                {item.count} scan{item.count === 1 ? "" : "s"}
                              </span>
                            </div>
                            <div className="w-full bg-slate-800 rounded-full h-1.5">
                              <div
                                className="bg-emerald-400 h-1.5 rounded-full"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (item.count / Math.max(1, analytics.totalAnalyses)) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">
                        No matched skills recorded in this date range.
                      </p>
                    )}
                  </div>

                  <div className="p-4 bg-slate-950/40 rounded-xl border border-slate-800">
                    <h4 className="text-xs font-semibold text-rose-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" />
                      <span>Most Frequently Missing Skills</span>
                    </h4>
                    {analytics.topMissingSkills.length > 0 ? (
                      <div className="space-y-2.5">
                        {analytics.topMissingSkills.map((item, idx) => (
                          <div key={idx}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-medium text-slate-300">{item.name}</span>
                              <span className="text-slate-500 font-mono">
                                {item.count} role{item.count === 1 ? "" : "s"}
                              </span>
                            </div>
                            <div className="w-full bg-slate-800 rounded-full h-1.5">
                              <div
                                className="bg-rose-400 h-1.5 rounded-full"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    (item.count / Math.max(1, analytics.totalAnalyses)) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 italic">
                        No missing skills recorded in this date range.
                      </p>
                    )}
                  </div>
                </div>

                {/* Recent Audit Log Table */}
                <div className="border-t border-slate-800/80 pt-4">
                  <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
                    Analysis History ({analytics.recentAnalyses.length})
                  </h4>

                  <div className="space-y-2 max-h-80 overflow-y-auto dark-scrollbar pr-1">
                    {analytics.recentAnalyses.map((rec) => {
                      const compScore = computeCompositeScore(rec);
                      return (
                        <div
                          key={rec._id}
                          className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-200 truncate">
                              {rec.jobTitle || "Target Job Role"}
                            </div>
                            <span className="text-[11px] text-slate-500">
                              {new Date(rec.createdAt || Date.now()).toLocaleDateString()} at{" "}
                              {new Date(rec.createdAt || Date.now()).toLocaleTimeString()}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 font-bold font-mono">
                              ATS: {compScore}%
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 font-mono">
                              Match: {rec.matchScore}%
                            </span>

                            <button
                              type="button"
                              onClick={() => exportAnalysisToPdf({ analysis: rec })}
                              className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors cursor-pointer"
                              title="Download Individual Report (PDF)"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteAnalysis(rec._id)}
                              className="p-1.5 bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-500 rounded-lg transition-colors cursor-pointer"
                              title="Delete Record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
