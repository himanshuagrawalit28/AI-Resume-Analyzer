/**
 * Shared skill-match scoring and resume bullet helpers
 * used consistently across the Analysis Report View.
 */

export const calculateSkillMatchScore = (matchedSkills = [], missingSkills = []) => {
  const matchedCount = Array.isArray(matchedSkills) ? matchedSkills.length : 0;
  const missingCount = Array.isArray(missingSkills) ? missingSkills.length : 0;
  const total = matchedCount + missingCount;

  if (total === 0) return 0;
  return Math.round((matchedCount / total) * 100);
};

export const matchTagsAgainstResume = (jobTags = [], resumeSkills = [], resumeText = "") => {
  const skillSet = new Set(
    (resumeSkills || []).map((s) => String(s).toLowerCase().trim()).filter(Boolean)
  );
  const textLower = String(resumeText || "").toLowerCase();

  const matchedTags = [];
  const missingTags = [];

  (jobTags || []).forEach((tag) => {
    const tagLower = String(tag).toLowerCase().trim();
    if (!tagLower) return;
    const escaped = tagLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const wordRegex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");

    const isMatched =
      skillSet.has(tagLower) || (textLower && wordRegex.test(textLower));

    if (isMatched) {
      matchedTags.push(tag);
    } else {
      missingTags.push(tag);
    }
  });

  return {
    matchedTags,
    missingTags,
    matchPct: calculateSkillMatchScore(matchedTags, missingTags),
  };
};

/**
 * Evaluate specific ATS formatting & parsing checks from extracted resume text.
 */
export const evaluateAtsChecks = (resumeText = "", resumeMeta = null) => {
  const text = String(resumeText || "");
  const trimmed = text.trim();
  const wordCount = resumeMeta?.wordCount || (trimmed ? trimmed.split(/\s+/).length : 0);

  // 1. Section headings
  const headingMatches = [];
  if (/\b(experience|work history|employment|internship)\b/i.test(text)) headingMatches.push("Experience");
  if (/\b(education|degree|university|college|bachelor|master|b\.?tech|m\.?tech)\b/i.test(text)) headingMatches.push("Education");
  if (/\b(skills|technologies|tech stack|competencies)\b/i.test(text)) headingMatches.push("Skills");
  if (/\b(projects|summary|objective|profile)\b/i.test(text)) headingMatches.push("Summary/Projects");

  const headingsStatus =
    headingMatches.length >= 3 ? "pass" : headingMatches.length >= 2 ? "warn" : "fail";

  // 2. Contact information
  const hasEmail =
    Boolean(resumeMeta?.contact?.email) ||
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text);
  const hasPhone =
    Boolean(resumeMeta?.contact?.phone) ||
    /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\b\d{10}\b/.test(text);
  const contactStatus = hasEmail && hasPhone ? "pass" : hasEmail || hasPhone ? "warn" : "fail";

  // 3. Tables / multi-column artifacts check
  const pipeLines = text.split("\n").filter((line) => (line.match(/\|/g) || []).length >= 2).length;
  const tabHeavyLines = text.split("\n").filter((line) => (line.match(/\t/g) || []).length >= 3).length;
  const tableRisk = pipeLines >= 3 || tabHeavyLines >= 3;

  // 4. Text extractability & font encoding check
  const nonAsciiRatio = text.length > 0
    ? (text.replace(/[\x00-\x7F\u2013\u2014\u2018\u2019\u201C\u201D\u2022]/g, "").length / text.length)
    : 1;
  const fontStatus = !trimmed ? "fail" : nonAsciiRatio < 0.03 ? "pass" : "warn";

  // 5. Length & word density
  const lengthStatus =
    wordCount >= 200 && wordCount <= 1200
      ? "pass"
      : wordCount >= 100 && wordCount <= 1800
      ? "warn"
      : "fail";

  // 6. Quantified impact metrics
  const metricMatches = text.match(/(?:\$\s?\d[\d,.]*[kmb]?|\b\d+(?:\.\d+)?\s?(?:%|x|\+|k|m|b|ms|hrs?|hours?|days?|weeks?|users?|clients?|projects?)(?=$|[^a-z0-9]))/gi) || [];
  const metricsStatus = metricMatches.length >= 2 ? "pass" : metricMatches.length === 1 ? "warn" : "fail";

  return [
    {
      id: "headings",
      label: "Standard Headings",
      status: headingsStatus,
      detail:
        headingMatches.length > 0
          ? `Detected: ${headingMatches.join(", ")}`
          : "Missing clear Experience, Education, and Skills headers",
    },
    {
      id: "contact",
      label: "Contact Info",
      status: contactStatus,
      detail:
        hasEmail && hasPhone
          ? "Email and phone number cleanly parsed"
          : hasEmail
          ? "Email found; consider adding a phone number"
          : hasPhone
          ? "Phone found; add a clear email address"
          : "No readable email or phone detected in text",
    },
    {
      id: "tables",
      label: "Tables & Layout",
      status: tableRisk ? "warn" : "pass",
      detail: tableRisk
        ? "Possible table/column separators found — single-column layout parses safer"
        : "No complex table or multi-column artifacts detected",
    },
    {
      id: "fonts",
      label: "Fonts & Encoding",
      status: fontStatus,
      detail:
        fontStatus === "pass"
          ? "Clean, machine-readable characters extracted (ATS-safe fonts)"
          : fontStatus === "warn"
          ? "Some unusual glyphs found — avoid custom icon fonts or embedded text"
          : "Minimal text extracted — ensure PDF is text-based, not a scanned image",
    },
    {
      id: "length",
      label: "Word Count & Density",
      status: lengthStatus,
      detail:
        wordCount > 0
          ? `${wordCount} words (${lengthStatus === "pass" ? "ideal ATS range" : wordCount < 200 ? "a bit brief" : "consider trimming"})`
          : "No word count available",
    },
    {
      id: "metrics",
      label: "Quantified Results",
      status: metricsStatus,
      detail:
        metricsStatus === "pass"
          ? `${metricMatches.length} measurable impact metrics detected`
          : metricsStatus === "warn"
          ? "Only 1 metric found — add more %, $, or time-saved outcomes"
          : "Add numbers (e.g., 30% faster, 10k+ users) to strengthen bullets",
    },
  ];
};

/**
 * Generate a ready-to-paste, tailored resume bullet point for a skill gap.
 */
export const generateBulletForSkill = (skill, jobTitle = "Target Role") => {
  const s = String(skill || "this technology").trim();
  const sl = s.toLowerCase();

  if (sl.includes("docker") || sl.includes("kubernetes") || sl.includes("k8s")) {
    return `Containerized core services with ${s}, reducing environment setup time by 45% and improving deployment reliability across staging and production.`;
  }
  if (sl.includes("aws") || sl.includes("azure") || sl.includes("gcp") || sl.includes("cloud")) {
    return `Deployed and monitored scalable application workloads on ${s}, maintaining 99.9% uptime while cutting monthly infrastructure costs by 20%.`;
  }
  if (sl.includes("typescript")) {
    return `Migrated critical frontend and API modules to ${s}, eliminating runtime type defects and reducing bug regressions by 30%.`;
  }
  if (sl.includes("react") || sl.includes("next.js") || sl.includes("tailwind") || sl.includes("vue")) {
    return `Built responsive, reusable UI components with ${s}, improving page load speed by 28% and enhancing cross-device usability.`;
  }
  if (sl.includes("node") || sl.includes("express") || sl.includes("fastapi") || sl.includes("api") || sl.includes("rest")) {
    return `Designed and shipped secure ${s} endpoints with input validation and caching, lowering average response latency by 35%.`;
  }
  if (sl.includes("mongo") || sl.includes("postgres") || sl.includes("sql") || sl.includes("redis") || sl.includes("database")) {
    return `Optimized ${s} schemas, indexes, and query execution plans, improving read throughput by 40% under peak traffic.`;
  }
  if (sl.includes("python") || sl.includes("pytorch") || sl.includes("machine learning") || sl.includes("llm") || sl.includes("gemini") || sl.includes("openai")) {
    return `Engineered automated AI/data workflows using ${s}, accelerating processing accuracy and reducing manual effort by 50%.`;
  }
  if (sl.includes("ci/cd") || sl.includes("github actions") || sl.includes("jenkins")) {
    return `Automated build, test, and release pipelines using ${s}, cutting deployment lead time from hours to under 10 minutes.`;
  }
  if (sl.includes("jest") || sl.includes("cypress") || sl.includes("test")) {
    return `Implemented automated unit and integration tests using ${s}, raising test coverage to 85%+ and catching regressions prior to release.`;
  }

  return `Applied ${s} in production ${jobTitle.toLowerCase()} workflows to streamline delivery, improve code maintainability, and achieve measurable team impact (+25% efficiency).`;
};

/**
 * Generate a ready-to-paste resume bullet point derived from an AI suggestion.
 */
export const generateBulletForSuggestion = (suggestion = "", missingSkills = [], jobTitle = "Target Role") => {
  const text = String(suggestion || "");
  const matchedGap = (missingSkills || []).find((skill) =>
    text.toLowerCase().includes(String(skill).toLowerCase())
  );

  if (matchedGap) {
    return generateBulletForSkill(matchedGap, jobTitle);
  }
  if (/quantif|metric|number|percent|impact/i.test(text)) {
    return `Led end-to-end delivery of core ${jobTitle.toLowerCase()} features, improving performance by 32% and reducing manual processing time by 6 hours/week.`;
  }
  if (/title|summary|align|headline/i.test(text)) {
    return `${jobTitle} with hands-on experience building scalable full-stack solutions, optimizing system reliability, and translating requirements into measurable business outcomes.`;
  }
  if (/keyword|skill|incorporat/i.test(text) && missingSkills?.length) {
    return `Delivered production features leveraging ${missingSkills.slice(0, 3).join(", ")}, improving team velocity and deployment consistency by 25%.`;
  }

  return `Spearheaded improvements aligned with ${jobTitle.toLowerCase()} goals, increasing reliability by 30% and reducing turnaround time through standardized engineering practices.`;
};
