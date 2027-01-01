/**
 * Pure analytics aggregation utilities computed strictly from real user records.
 * Zero fabricated or hardcoded statistics.
 */

export const computeCompositeScore = (record) => {
  const ats = Number(record?.atsCompatibilityScore) || 0;
  const match = Number(record?.matchScore) || 0;
  return Math.round(ats * 0.55 + match * 0.45);
};

export const filterAnalysesByDate = (
  analyses = [],
  { range = "all", startDate = "", endDate = "" } = {},
  now = new Date()
) => {
  if (!Array.isArray(analyses) || analyses.length === 0) return [];

  if (range === "all") return [...analyses];

  let minTime = null;
  let maxTime = null;

  if (range === "7d") {
    minTime = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  } else if (range === "30d") {
    minTime = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  } else if (range === "90d") {
    minTime = now.getTime() - 90 * 24 * 60 * 60 * 1000;
  } else if (range === "custom") {
    if (startDate) {
      const s = new Date(`${startDate}T00:00:00`);
      if (!Number.isNaN(s.getTime())) minTime = s.getTime();
    }
    if (endDate) {
      const e = new Date(`${endDate}T23:59:59.999`);
      if (!Number.isNaN(e.getTime())) maxTime = e.getTime();
    }
  }

  return analyses.filter((item) => {
    const t = new Date(item.createdAt || 0).getTime();
    if (Number.isNaN(t)) return false;
    if (minTime !== null && t < minTime) return false;
    if (maxTime !== null && t > maxTime) return false;
    return true;
  });
};

export const computeDashboardAnalytics = (
  filteredAnalyses = [],
  allAnalyses = [],
  savedJobsCount = 0,
  bookmarkedJobsCount = 0,
  now = new Date()
) => {
  const totalAnalyses = filteredAnalyses.length;

  // Sort chronologically (oldest -> newest) for charts & progress comparison
  const chronological = [...filteredAnalyses].sort(
    (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
  );

  // Recent newest first for table
  const recentAnalyses = [...chronological].reverse();

  // Averages
  const avgMatchScore =
    totalAnalyses > 0
      ? Math.round(
          filteredAnalyses.reduce((sum, r) => sum + (Number(r.matchScore) || 0), 0) / totalAnalyses
        )
      : 0;

  const avgAtsScore =
    totalAnalyses > 0
      ? Math.round(
          filteredAnalyses.reduce((sum, r) => sum + (Number(r.atsCompatibilityScore) || 0), 0) /
            totalAnalyses
        )
      : 0;

  const avgOverallScore =
    totalAnalyses > 0 ? Math.round(avgAtsScore * 0.55 + avgMatchScore * 0.45) : 0;

  const bestOverallScore =
    totalAnalyses > 0
      ? Math.max(...filteredAnalyses.map((r) => computeCompositeScore(r)))
      : 0;

  // Skill frequency counts (top 6 each)
  const matchedCounts = {};
  const missingCounts = {};
  const uniqueRoles = new Set();

  filteredAnalyses.forEach((r) => {
    if (r.jobTitle) uniqueRoles.add(String(r.jobTitle).trim().toLowerCase());
    (r.matchedSkills || []).forEach((s) => {
      const clean = String(s).trim();
      if (clean) matchedCounts[clean] = (matchedCounts[clean] || 0) + 1;
    });
    (r.missingSkills || []).forEach((s) => {
      const clean = String(s).trim();
      if (clean) missingCounts[clean] = (missingCounts[clean] || 0) + 1;
    });
  });

  const topMatchedSkills = Object.entries(matchedCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  const topMissingSkills = Object.entries(missingCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  // Time-series history points (oldest -> newest)
  const historyPoints = chronological.map((r, idx) => {
    const dt = new Date(r.createdAt || Date.now());
    return {
      id: r._id || `pt_${idx}`,
      label: dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      fullDate: dt.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      jobTitle: r.jobTitle || "Target Role",
      atsScore: Number(r.atsCompatibilityScore) || 0,
      matchScore: Number(r.matchScore) || 0,
      overallScore: computeCompositeScore(r),
    };
  });

  // Resume improvement progress (first scan vs latest scan in filtered view)
  let improvement = null;
  if (historyPoints.length >= 2) {
    const first = historyPoints[0];
    const latest = historyPoints[historyPoints.length - 1];
    improvement = {
      hasComparison: true,
      firstDate: first.label,
      latestDate: latest.label,
      overallDelta: latest.overallScore - first.overallScore,
      atsDelta: latest.atsScore - first.atsScore,
      matchDelta: latest.matchScore - first.matchScore,
      firstOverall: first.overallScore,
      latestOverall: latest.overallScore,
    };
  } else if (historyPoints.length === 1) {
    improvement = {
      hasComparison: false,
      firstOverall: historyPoints[0].overallScore,
      latestOverall: historyPoints[0].overallScore,
    };
  }

  // Weekly & Monthly statistics (always computed from real allAnalyses timestamps)
  const dayMs = 24 * 60 * 60 * 1000;
  const nowMs = now.getTime();
  const last7Count = allAnalyses.filter((a) => {
    const t = new Date(a.createdAt || 0).getTime();
    return !Number.isNaN(t) && nowMs - t <= 7 * dayMs;
  }).length;
  const prev7Count = allAnalyses.filter((a) => {
    const t = new Date(a.createdAt || 0).getTime();
    const diff = nowMs - t;
    return !Number.isNaN(t) && diff > 7 * dayMs && diff <= 14 * dayMs;
  }).length;
  const last30Count = allAnalyses.filter((a) => {
    const t = new Date(a.createdAt || 0).getTime();
    return !Number.isNaN(t) && nowMs - t <= 30 * dayMs;
  }).length;

  // Weekly buckets (last 4 weeks)
  const weeklyBuckets = [3, 2, 1, 0].map((weeksAgo) => {
    const startMs = nowMs - (weeksAgo + 1) * 7 * dayMs;
    const endMs = nowMs - weeksAgo * 7 * dayMs;
    const count = allAnalyses.filter((a) => {
      const t = new Date(a.createdAt || 0).getTime();
      return !Number.isNaN(t) && t > startMs && t <= endMs;
    }).length;
    return {
      label: weeksAgo === 0 ? "This Week" : `${weeksAgo}w ago`,
      count,
    };
  });

  // Monthly buckets (last 6 calendar months)
  const monthlyBuckets = [];
  for (let m = 5; m >= 0; m -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    const count = allAnalyses.filter((a) => {
      const dt = new Date(a.createdAt || 0);
      return !Number.isNaN(dt.getTime()) && dt.getFullYear() === year && dt.getMonth() === month;
    }).length;
    monthlyBuckets.push({
      label: d.toLocaleDateString("en-IN", { month: "short" }),
      count,
    });
  }

  return {
    totalAnalyses,
    avgMatchScore,
    avgAtsScore,
    avgOverallScore,
    bestOverallScore,
    topMatchedSkills,
    topMissingSkills,
    historyPoints,
    recentAnalyses,
    improvement,
    weeklyMonthly: {
      last7Count,
      prev7Count,
      weekDelta: last7Count - prev7Count,
      last30Count,
      weeklyBuckets,
      monthlyBuckets,
    },
    jobTracking: {
      savedTargetJobs: savedJobsCount,
      uniqueRolesAnalyzed: uniqueRoles.size,
      bookmarkedRoles: bookmarkedJobsCount,
    },
  };
};
