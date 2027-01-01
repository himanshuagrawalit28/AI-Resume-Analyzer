import { matchTagsAgainstResume } from "./skillMatch.js";

const BOOKMARKS_STORAGE_KEY = "resume_analyzer_saved_jobs";

export const SALARY_FILTER_OPTIONS = [
  { value: "all", label: "All Salaries (INR)" },
  { value: "ft_under_15l", label: "Full-Time: Under ₹15L / yr" },
  { value: "ft_15l_25l", label: "Full-Time: ₹15L – ₹25L / yr" },
  { value: "ft_25l_plus", label: "Full-Time: ₹25L+ / yr" },
  { value: "int_under_50k", label: "Intern: Under ₹50k / mo" },
  { value: "int_50k_plus", label: "Intern: ₹50k+ / mo" },
];

export const formatPostedDate = (isoDate, nowDate = new Date()) => {
  if (!isoDate) return "Recently";
  const posted = new Date(isoDate);
  if (Number.isNaN(posted.getTime())) return "Recently";

  const diffMs = nowDate.getTime() - posted.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return "Posted today";
  if (diffDays === 1) return "Posted 1 day ago";
  if (diffDays <= 14) return `Posted ${diffDays} days ago`;

  return posted.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const matchesSalaryFilter = (job, salaryFilter) => {
  if (!salaryFilter || salaryFilter === "all") return true;

  const min = Number(job.salaryMin) || 0;
  const max = Number(job.salaryMax) || min;

  switch (salaryFilter) {
    case "ft_under_15l":
      return job.type === "Full-Time" && min < 1500000;
    case "ft_15l_25l":
      return job.type === "Full-Time" && max >= 1500000 && min <= 2500000;
    case "ft_25l_plus":
      return job.type === "Full-Time" && max >= 2500000;
    case "int_under_50k":
      return job.type === "Internship" && min < 50000;
    case "int_50k_plus":
      return job.type === "Internship" && max >= 50000;
    default:
      return true;
  }
};

export const computeJobMatch = (job, activeResume = null, latestAnalysis = null) => {
  const resumeSkills = [
    ...(activeResume?.skills || []),
    ...(latestAnalysis?.matchedSkills || []),
  ];
  const resumeText = activeResume?.extractedText || "";
  const hasResumeData = resumeSkills.length > 0 || resumeText.trim().length > 0;

  if (!hasResumeData) {
    return {
      matchedTags: [],
      missingTags: job.tags || [],
      matchPct: null,
      hasResumeData: false,
    };
  }

  const { matchedTags, missingTags, matchPct } = matchTagsAgainstResume(
    job.tags || [],
    resumeSkills,
    resumeText
  );

  return {
    matchedTags,
    missingTags,
    matchPct,
    hasResumeData: true,
  };
};

export const filterJobs = (jobs = [], filters = {}, bookmarkedIds = []) => {
  const {
    searchTerm = "",
    type = "all",
    location = "all",
    workMode = "all",
    experienceLevel = "all",
    salary = "all",
    savedOnly = false,
  } = filters;

  const query = searchTerm.trim().toLowerCase();
  const bookmarkSet = new Set(bookmarkedIds);

  return jobs.filter((job) => {
    if (savedOnly && !bookmarkSet.has(job.id)) return false;
    if (type !== "all" && job.type !== type) return false;
    if (location !== "all" && job.city !== location) return false;
    if (workMode !== "all" && job.workMode !== workMode) return false;
    if (experienceLevel !== "all" && job.experienceLevel !== experienceLevel) return false;
    if (!matchesSalaryFilter(job, salary)) return false;

    if (query) {
      const haystack = [
        job.title,
        job.company,
        job.location,
        job.workMode,
        job.description,
        ...(job.tags || []),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
};

export const loadBookmarks = () => {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const saveBookmarks = (ids) => {
  try {
    localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
};
