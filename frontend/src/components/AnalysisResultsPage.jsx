import React, { useMemo } from "react";
import {
  ArrowLeft,
  Award,
  Briefcase,
  CheckCircle2,
  AlertTriangle,
  Cpu,
  Download,
  FileCheck,
  FileText,
  Lightbulb,
  MapPin,
  Sparkles,
  TrendingUp,
  ArrowRight,
  Star,
  Target,
} from "lucide-react";
import { CURATED_LISTINGS } from "../data/curatedJobs";
import { exportAnalysisToPdf } from "../utils/exportPdf";

export const AnalysisResultsPage = ({
  analysis,
  activeResume,
  activeJob,
  onBackToAnalyzer,
  onSelectRecommendedJob,
  onBrowseAllJobs,
}) => {
  // Compute composite Overall ATS Score (55% ATS Parseability + 45% Role Skill Match)
  const overallScore = useMemo(() => {
    if (!analysis) return 0;
    const ats = Number(analysis.atsCompatibilityScore) || 80;
    const match = Number(analysis.matchScore) || 75;
    return Math.round(ats * 0.55 + match * 0.45);
  }, [analysis]);

  const getScoreGrade = (score) => {
    if (score >= 90)
      return {
        grade: "A+",
        label: "Top 5% ATS Ready",
        color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
        ring: "stroke-emerald-400",
      };
    if (score >= 80)
      return {
        grade: "A",
        label: "Strong Candidate Match",
        color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
        ring: "stroke-emerald-400",
      };
    if (score >= 70)
      return {
        grade: "B",
        label: "Competitive — Minor Gaps",
        color: "text-blue-400 bg-blue-500/10 border-blue-500/30",
        ring: "stroke-blue-400",
      };
    if (score >= 60)
      return {
        grade: "C",
        label: "Average — Needs Keywords",
        color: "text-amber-400 bg-amber-500/10 border-amber-500/30",
        ring: "stroke-amber-400",
      };
    return {
      grade: "D",
      label: "Requires Optimization",
      color: "text-rose-400 bg-rose-500/10 border-rose-500/30",
      ring: "stroke-rose-400",
    };
  };

  const getBarColor = (score) => {
    if (score >= 80) return "bg-gradient-to-r from-emerald-500 to-teal-400";
    if (score >= 60) return "bg-gradient-to-r from-amber-500 to-yellow-400";
    return "bg-gradient-to-r from-rose-500 to-pink-400";
  };

  const getScoreCardColor = (score) => {
    if (score >= 80) return "text-emerald-400 border-emerald-500/30 bg-emerald-500/10";
    if (score >= 60) return "text-amber-400 border-amber-500/30 bg-amber-500/10";
    return "text-rose-400 border-rose-500/30 bg-rose-500/10";
  };

  // Compute Recommended Jobs ranked dynamically against the candidate's resume skills + text
  const recommendedJobs = useMemo(() => {
    if (!analysis) return [];

    const resumeSkillsLower = new Set(
      [
        ...(activeResume?.skills || []),
        ...(analysis?.matchedSkills || []),
      ].map((s) => String(s).toLowerCase().trim())
    );
    const resumeTextLower = String(activeResume?.extractedText || "").toLowerCase();

    return CURATED_LISTINGS.map((job) => {
      const matched = [];
      const missing = [];

      job.tags.forEach((tag) => {
        const tagLower = tag.toLowerCase();
        const escaped = tagLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const wordRegex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i");
        const isMatched =
          resumeSkillsLower.has(tagLower) ||
          (resumeTextLower && wordRegex.test(resumeTextLower));

        if (isMatched) {
          matched.push(tag);
        } else {
          missing.push(tag);
        }
      });

      const matchPct =
        job.tags.length > 0 ? Math.round((matched.length / job.tags.length) * 100) : 50;

      const isCurrentTarget =
        activeJob?.title &&
        activeJob.title.toLowerCase() === job.title.toLowerCase();

      return {
        ...job,
        matchedTags: matched,
        missingTags: missing,
        matchPct,
        isCurrentTarget,
      };
    })
      .sort((a, b) => b.matchPct - a.matchPct)
      .slice(0, 4);
  }, [analysis, activeResume, activeJob]);

  const handleExportReport = () => {
    exportAnalysisToPdf({
      analysis,
      resumeFileName: activeResume?.fileName,
      companyName: activeJob?.company,
      recommendedJobs,
    });
  };

  if (!analysis) {
    return (
      <div className="w-full max-w-2xl mx-auto bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-10 text-center shadow-2xl">
        <FileText className="w-12 h-12 text-slate-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-100 mb-2">No Analysis Report Yet</h3>
        <p className="text-xs text-slate-400 mb-6">
          Upload your resume PDF and select a target job description to generate a detailed AI ATS report.
        </p>
        <button
          onClick={onBackToAnalyzer}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Go to Resume Analyzer</span>
        </button>
      </div>
    );
  }

  const gradeInfo = getScoreGrade(overallScore);
  const strengths = analysis.rawAiResponse?.strengths || [];
  const recommendations = analysis.recommendations || [];
  const matchedSkills = analysis.matchedSkills || [];
  const missingSkills = analysis.missingSkills || [];

  // SVG circular gauge math
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (overallScore / 100) * circumference;

  return (
    <div className="w-full space-y-6 text-left animate-in fade-in duration-300">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-4 shadow-xl">
        <button
          onClick={onBackToAnalyzer}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Analyzer</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          {activeResume?.fileName && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/70 border border-slate-800 text-slate-300">
              <FileText className="w-3.5 h-3.5 text-indigo-400" />
              <span className="truncate max-w-[180px]">{activeResume.fileName}</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/70 border border-slate-800 text-slate-300">
            <Target className="w-3.5 h-3.5 text-blue-400" />
            <span className="truncate max-w-[200px]">
              {analysis.jobTitle || activeJob?.title || "Target Role"}
            </span>
          </span>
          <button
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Report (PDF)</span>
          </button>
        </div>
      </div>

      {/* Hero: Overall ATS Score Gauge */}
      <div className="p-6 sm:p-8 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/50 border border-indigo-500/30 rounded-2xl shadow-2xl">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* Circular SVG Gauge */}
            <div className="relative w-32 h-32 flex-shrink-0 flex items-center justify-center">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  strokeWidth="10"
                  className="stroke-slate-800"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className={`${gradeInfo.ring} transition-all duration-700`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-black text-white">{overallScore}</span>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                  / 100
                </span>
              </div>
            </div>

            <div className="text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-2">
                <span className="text-xs uppercase font-bold tracking-wider text-indigo-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  Overall ATS Score
                </span>
                <span className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border ${gradeInfo.color}`}>
                  Grade {gradeInfo.grade}
                </span>
              </div>
              <h2 className="text-2xl font-extrabold text-slate-100">{gradeInfo.label}</h2>
              <p className="text-xs text-slate-400 mt-1.5 max-w-lg leading-relaxed">
                {analysis.rawAiResponse?.atsSummary ||
                  "Composite score combining Applicant Tracking System parseability (55%) and role-specific skill match ratio (45%)."}
              </p>
            </div>
          </div>

          {/* Quick KPI Breakdown */}
          <div className="w-full md:w-64 bg-slate-950/80 p-4 rounded-xl border border-slate-800/80 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Role Skill Match</span>
              <span className="font-mono font-bold text-indigo-300">{analysis.matchScore}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">ATS Compatibility</span>
              <span className="font-mono font-bold text-emerald-400">
                {analysis.atsCompatibilityScore}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Matched Skills</span>
              <span className="font-mono font-bold text-emerald-300">{matchedSkills.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Skill Gaps</span>
              <span className="font-mono font-bold text-rose-300">{missingSkills.length}</span>
            </div>
          </div>
        </div>

        {/* Model / Timestamp Footer Bar */}
        <div className="mt-6 pt-4 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-indigo-400" />
            <span>AI Engine:</span>
            <strong className="text-slate-200 font-mono">
              {analysis.rawAiResponse?.modelUsed || "gemini-3.5-flash"}
            </strong>
          </span>
          <span className="text-[11px] text-slate-500">
            Analyzed on {new Date(analysis.createdAt || Date.now()).toLocaleString()}
          </span>
        </div>
      </div>

      {/* Detailed Match & ATS Parseability Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`p-5 rounded-2xl border ${getScoreCardColor(analysis.matchScore)}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase font-bold tracking-wider opacity-85">
              Role Skill Match
            </span>
            <TrendingUp className="w-5 h-5 opacity-80" />
          </div>
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-4xl font-extrabold tracking-tight">{analysis.matchScore}%</span>
            <span className="text-xs opacity-75">qualification coverage</span>
          </div>
          <div className="w-full h-2 bg-slate-950/70 rounded-full overflow-hidden mb-3">
            <div
              className={`h-full rounded-full transition-all duration-700 ${getBarColor(analysis.matchScore)}`}
              style={{ width: `${Math.min(100, Math.max(0, analysis.matchScore))}%` }}
            />
          </div>
          <p className="text-xs opacity-90 leading-relaxed">
            Measures how strongly your resume demonstrates the required skills and experience for{" "}
            <strong>{analysis.jobTitle || activeJob?.title || "the target role"}</strong>.
          </p>
        </div>

        <div className={`p-5 rounded-2xl border ${getScoreCardColor(analysis.atsCompatibilityScore)}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs uppercase font-bold tracking-wider opacity-85">
              ATS Scanner Parseability
            </span>
            <FileCheck className="w-5 h-5 opacity-80" />
          </div>
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-4xl font-extrabold tracking-tight">
              {analysis.atsCompatibilityScore}%
            </span>
            <span className="text-xs opacity-75">scanner compliance</span>
          </div>
          <div className="w-full h-2 bg-slate-950/70 rounded-full overflow-hidden mb-3">
            <div
              className={`h-full rounded-full transition-all duration-700 ${getBarColor(
                analysis.atsCompatibilityScore
              )}`}
              style={{ width: `${Math.min(100, Math.max(0, analysis.atsCompatibilityScore))}%` }}
            />
          </div>
          <p className="text-xs opacity-90 leading-relaxed">
            {analysis.rawAiResponse?.atsSummary ||
              "Resume structure, standard headers, and keyword placement evaluated for automated screening tools."}
          </p>
        </div>
      </div>

      {/* Skills Match Matrix: Matched vs Missing */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Matched Skills ({matchedSkills.length})</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {matchedSkills.length > 0 ? (
              matchedSkills.map((skill, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                >
                  {skill}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-500 italic">
                No direct skill overlap detected with the target job description.
              </span>
            )}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <h3 className="text-xs font-bold text-rose-400 uppercase tracking-wider mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>Missing Skills & Gaps ({missingSkills.length})</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {missingSkills.length > 0 ? (
              missingSkills.map((skill, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-500/10 text-rose-300 border border-rose-500/20"
                >
                  {skill}
                </span>
              ))
            ) : (
              <span className="text-xs text-emerald-400 font-medium">
                Excellent coverage — all core required skills were detected!
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Key Strengths & AI Improvement Suggestions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Key Strengths */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <h3 className="text-sm font-bold text-slate-100 mb-4 flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-400" />
            <span>Key Resume Strengths</span>
          </h3>
          {strengths.length > 0 ? (
            <ul className="space-y-3">
              {strengths.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs text-slate-300 leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">
              Your resume shows baseline alignment with {analysis.jobTitle || "this role"}. Add more measurable project results to highlight your impact further.
            </p>
          )}
        </div>

        {/* AI Improvement Suggestions */}
        <div className="bg-slate-900/80 border border-indigo-500/30 rounded-2xl p-6 shadow-xl">
          <h3 className="text-sm font-bold text-slate-100 mb-4 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-indigo-400" />
            <span>AI Improvement Suggestions</span>
          </h3>
          {recommendations.length > 0 ? (
            <ol className="space-y-3">
              {recommendations.map((rec, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/20 text-xs text-slate-200 leading-relaxed"
                >
                  <span className="w-5 h-5 rounded-full bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 flex items-center justify-center text-[11px] font-bold flex-shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{rec}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-xs text-slate-400">
              No major optimization gaps detected. Tailor your professional summary closely to each application.
            </p>
          )}
        </div>
      </div>

      {/* Recommended Jobs Based on Resume */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4 mb-5">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-100 text-base">
                Recommended Jobs for Your Resume
              </h3>
              <p className="text-xs text-slate-400">
                Ranked dynamically based on your detected resume skills & experience
              </p>
            </div>
          </div>

          <button
            onClick={onBrowseAllJobs}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>Browse All Jobs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendedJobs.map((job) => (
            <div
              key={job.id}
              className="p-4 rounded-xl bg-slate-950/50 border border-slate-800 hover:border-indigo-500/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                      job.type === "Internship"
                        ? "bg-amber-500/10 text-amber-300 border border-amber-500/20"
                        : "bg-blue-500/10 text-blue-300 border border-blue-500/20"
                    }`}
                  >
                    {job.type}
                  </span>

                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                      job.matchPct >= 70
                        ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                        : job.matchPct >= 40
                        ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                        : "bg-slate-800 text-slate-300 border-slate-700"
                    }`}
                  >
                    {job.matchPct}% Skill Match
                  </span>
                </div>

                <h4 className="font-bold text-sm text-slate-100">{job.title}</h4>
                <p className="text-xs text-slate-400 mb-2">{job.company}</p>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 mb-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-500" />
                    {job.location}
                  </span>
                  <span className="font-mono font-semibold text-emerald-400">{job.stipend}</span>
                </div>

                {/* Match Progress Bar */}
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mb-3">
                  <div
                    className={`h-full rounded-full ${getBarColor(job.matchPct)}`}
                    style={{ width: `${Math.max(8, job.matchPct)}%` }}
                  />
                </div>

                {/* Matched / Missing Skill Tags */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {job.matchedTags.map((tag, idx) => (
                    <span
                      key={`m-${idx}`}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                    >
                      ✓ {tag}
                    </span>
                  ))}
                  {job.missingTags.slice(0, 4).map((tag, idx) => (
                    <span
                      key={`g-${idx}`}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 text-slate-400 border border-slate-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <button
                onClick={() =>
                  onSelectRecommendedJob({
                    title: job.title,
                    company: job.company,
                    description: job.description,
                    requiredSkills: job.tags,
                  })
                }
                className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {job.isCurrentTarget ? "Re-Analyze This Role" : "Target & Analyze This Job"}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
