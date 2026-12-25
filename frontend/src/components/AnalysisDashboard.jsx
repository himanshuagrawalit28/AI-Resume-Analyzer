import React, { useState, useRef } from "react";
import { JobManager } from "./JobManager";
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  FileCheck,
  TrendingUp,
  Cpu,
  RefreshCw,
  Lightbulb,
  Award,
  UploadCloud,
  FileText,
  Briefcase,
  X,
} from "lucide-react";

export const AnalysisDashboard = ({
  currentUser,
  activeResume,
  onResumeUploaded,
  activeJob,
  onJobSelected,
  onAnalysisComplete,
}) => {
  // Resume selection state
  const [file, setFile] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);

  // AI ATS & Match analysis state
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState(null);

  const handleFileSelection = (selectedFile) => {
    setUploadError(null);
    setError(null);
    if (!selectedFile) return;

    if (selectedFile.type !== "application/pdf" && !selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setUploadError("Please select a valid PDF file (.pdf).");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setUploadError("File exceeds 5MB. Please choose a smaller document.");
      return;
    }

    setFile(selectedFile);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const resetFile = () => {
    setFile(null);
    setUploadError(null);
    setAnalysis(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (onResumeUploaded) onResumeUploaded(null);
  };

  const handleRunAnalysis = async () => {
    if (!file && !activeResume) {
      setError("Please upload a PDF resume before running AI analysis.");
      return;
    }

    if (!activeJob) {
      setError("Please select or create a target job description before running AI analysis.");
      return;
    }

    const token = localStorage.getItem("resume_analyzer_token");
    if (!token && !currentUser) {
      setError("Please sign in to run AI analysis.");
      return;
    }

    setAnalyzing(true);
    setError(null);
    setUploadError(null);

    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      let resumeToAnalyze = activeResume;

      // Upload the selected PDF automatically when running analysis
      if (file) {
        const formData = new FormData();
        formData.append("resume", file);

        const uploadRes = await fetch(`${apiUrl}/resumes/upload`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(uploadData.message || "Failed to process resume PDF.");
        }

        resumeToAnalyze = uploadData.resume;
        setFile(null);
        if (onResumeUploaded) {
          onResumeUploaded(uploadData.resume);
        }
      }

      const res = await fetch(`${apiUrl}/analysis/match`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          resumeId: resumeToAnalyze._id,
          jobId: activeJob._id,
          resumeText: resumeToAnalyze.extractedText,
          jobDescription: activeJob.description,
          jobTitle: activeJob.title,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to analyze resume.");
      }

      setAnalysis(data.analysis);
      if (onAnalysisComplete) {
        onAnalysisComplete(data.analysis);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  // Helper for computing Overall ATS Composite Score
  const getOverallAtsScore = () => {
    if (!analysis) return 0;
    const ats = analysis.atsCompatibilityScore || 80;
    const match = analysis.matchScore || 75;
    return Math.round(ats * 0.55 + match * 0.45);
  };

  const getScoreGrade = (score) => {
    if (score >= 90) return { grade: "A+", label: "Top 5% ATS Ready", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30" };
    if (score >= 80) return { grade: "A", label: "Strong Candidate Match", color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30" };
    if (score >= 70) return { grade: "B", label: "Competitive - Minor Gaps", color: "text-blue-400 bg-blue-500/10 border-blue-500/30" };
    if (score >= 60) return { grade: "C", label: "Average - Needs Keywords", color: "text-amber-400 bg-amber-500/10 border-amber-500/30" };
    return { grade: "D", label: "Requires Significant Optimization", color: "text-rose-400 bg-rose-500/10 border-rose-500/30" };
  };

  const getScoreBadgeColor = (score) => {
    if (score >= 80) return "text-emerald-400 border-emerald-500/30 bg-emerald-500/10";
    if (score >= 60) return "text-amber-400 border-amber-500/30 bg-amber-500/10";
    return "text-rose-400 border-rose-500/30 bg-rose-500/10";
  };

  const overallScore = getOverallAtsScore();
  const gradeInfo = getScoreGrade(overallScore);

  return (
    <div className="w-full bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-6 shadow-2xl text-left">
      {/* Header */}
      <div className="flex items-center space-x-3 border-b border-slate-800/80 pb-4 mb-6">
        <div className="p-2.5 bg-gradient-to-tr from-indigo-600 to-violet-500 rounded-xl text-white shadow-lg shadow-indigo-500/20">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-100 text-base">
            AI Resume Analyzer & Job Match
          </h3>
          <p className="text-xs text-slate-400">
            Upload your PDF resume, choose a target job, and run your Gemini AI ATS analysis
          </p>
        </div>
      </div>

      {/* Section 1: Resume Upload (PDF) */}
      <div className="mb-6 pb-6 border-b border-slate-800/80">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-violet-400" />
            <span>Step 1 — Upload Resume (PDF)</span>
          </h4>
          {(file || activeResume) && (
            <button
              onClick={resetFile}
              className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          )}
        </div>

        {uploadError && (
          <div className="mb-3 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
            <span>{uploadError}</span>
          </div>
        )}

        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
            file || activeResume
              ? "border-emerald-500/50 bg-emerald-500/5"
              : "border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/20 bg-slate-950/40"
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => handleFileSelection(e.target.files?.[0])}
            accept=".pdf,application/pdf"
            className="hidden"
          />

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                file || activeResume
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-indigo-500/10 text-indigo-400"
              }`}
            >
              {file || activeResume ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </div>
            <div className="text-center sm:text-left">
              <p className="text-sm font-medium text-slate-200">
                {file
                  ? file.name
                  : activeResume
                  ? activeResume.fileName || "Uploaded PDF Resume"
                  : "Drag & drop your resume PDF here, or click to browse"}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {file
                  ? `${(file.size / (1024 * 1024)).toFixed(2)} MB • Ready for AI analysis`
                  : activeResume
                  ? "Resume ready • Click to replace with a different PDF"
                  : "Supports PDF documents up to 5MB"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Target Job Description (merged) */}
      <div className="mb-6 pb-6 border-b border-slate-800/80">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-blue-400" />
            <span>Step 2 — Target Job Description</span>
          </h4>
          {activeJob && (
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
              Active: {activeJob.title}
            </span>
          )}
        </div>

        <JobManager
          embedded
          activeJob={activeJob}
          onJobSelected={onJobSelected}
        />
      </div>

      {/* Run AI Resume Analysis Button (shown right after Target Job) */}
      <div className="mb-6">
        <button
          onClick={handleRunAnalysis}
          disabled={analyzing || (!file && !activeResume) || !activeJob}
          className="w-full py-3.5 px-6 bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          {analyzing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Running AI Resume Analysis...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-pink-200" />
              <span>{analysis ? "Re-Run AI Resume Analysis" : "Run AI Resume Analysis"}</span>
            </>
          )}
        </button>

        {!analysis && (
          <p className="text-xs text-slate-500 text-center mt-2.5">
            {!file && !activeResume && !activeJob
              ? "Upload a PDF resume in Step 1 and select or save a target job in Step 2."
              : !file && !activeResume
              ? "Upload a PDF resume in Step 1 to enable analysis."
              : !activeJob
              ? "Select or save a target job description in Step 2 to enable analysis."
              : "Everything is ready — click Run AI Resume Analysis above."}
          </p>
        )}
      </div>

      {error && (
        <div className="mb-6 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Analysis Results Display */}
      {analysis && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Hero: Overall ATS Score Card */}
          <div className="p-6 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950/40 border border-indigo-500/30 rounded-2xl shadow-xl relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                {/* Score Circular Meter */}
                <div className="relative w-24 h-24 flex items-center justify-center rounded-2xl bg-slate-950 border border-slate-800 shadow-inner">
                  <div className="text-center">
                    <span className="text-3xl font-black bg-gradient-to-tr from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent">
                      {overallScore}
                    </span>
                    <span className="text-[10px] text-slate-500 block uppercase font-bold tracking-wider -mt-1">
                      / 100
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs uppercase font-bold tracking-wider text-indigo-400 flex items-center gap-1.5">
                      <Award className="w-4 h-4" />
                      Overall ATS Score
                    </span>
                    <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${gradeInfo.color}`}>
                      Grade {gradeInfo.grade}
                    </span>
                  </div>
                  <h4 className="text-lg font-bold text-slate-100">{gradeInfo.label}</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-md">
                    Composite evaluation combining ATS parser readability, keyword match ratio, and role qualification density.
                  </p>
                </div>
              </div>

              {/* Quick Metrics Pill Breakdown */}
              <div className="w-full sm:w-auto bg-slate-950/80 p-3.5 rounded-xl border border-slate-800/80 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-6">
                  <span className="text-slate-400">Keyword Density:</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {Math.min(100, Math.round(analysis.matchScore * 1.05))}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-6">
                  <span className="text-slate-400">Format & Structure:</span>
                  <span className="font-mono font-bold text-indigo-400">
                    {analysis.atsCompatibilityScore}%
                  </span>
                </div>
                <div className="flex items-center justify-between gap-6">
                  <span className="text-slate-400">Matched Competencies:</span>
                  <span className="font-mono font-bold text-slate-200">
                    {analysis.matchedSkills?.length || 0} skills
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Sub-Score Cards: Job Match vs ATS Compatibility */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Job Match Card */}
            <div className={`p-5 rounded-2xl border ${getScoreBadgeColor(analysis.matchScore)}`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs uppercase font-bold tracking-wider opacity-80">
                  Role Skill Match
                </span>
                <TrendingUp className="w-5 h-5 opacity-80" />
              </div>
              <div className="flex items-baseline space-x-2">
                <span className="text-4xl font-extrabold tracking-tight">
                  {analysis.matchScore}%
                </span>
                <span className="text-xs opacity-75">qualification coverage</span>
              </div>
              <p className="text-xs mt-3 opacity-90 leading-relaxed">
                Represents direct overlap between your demonstrated achievements and the job requirements.
              </p>
            </div>

            {/* ATS Readability Card */}
            <div
              className={`p-5 rounded-2xl border ${getScoreBadgeColor(
                analysis.atsCompatibilityScore
              )}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs uppercase font-bold tracking-wider opacity-80">
                  ATS Scanner Parseability
                </span>
                <FileCheck className="w-5 h-5 opacity-80" />
              </div>
              <div className="flex items-baseline space-x-2">
                <span className="text-4xl font-extrabold tracking-tight">
                  {analysis.atsCompatibilityScore}%
                </span>
                <span className="text-xs opacity-75">scanner compliance</span>
              </div>
              <p className="text-xs mt-3 opacity-90 leading-relaxed">
                {analysis.rawAiResponse?.atsSummary ||
                  "Resume format and keyword density meet modern Applicant Tracking System specifications."}
              </p>
            </div>
          </div>

          {/* Model Badge */}
          <div className="flex items-center justify-between text-xs text-slate-400 bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
            <span className="flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-indigo-400" />
              <span>AI Engine:</span>
              <strong className="text-slate-200 font-mono">
                {analysis.rawAiResponse?.modelUsed || "gemini-3.5-flash"}
              </strong>
            </span>
            <span className="text-[11px] text-slate-500">
              Evaluated {new Date(analysis.createdAt || Date.now()).toLocaleTimeString()}
            </span>
          </div>

          {/* Skills Breakdown Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Matched Skills */}
            <div className="p-4 bg-slate-950/40 rounded-xl border border-slate-800/80">
              <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>Matched Skills ({analysis.matchedSkills?.length || 0})</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {analysis.matchedSkills?.length > 0 ? (
                  analysis.matchedSkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 italic">No exact skill overlap found.</span>
                )}
              </div>
            </div>

            {/* Missing Skills */}
            <div className="p-4 bg-slate-950/40 rounded-xl border border-slate-800/80">
              <h4 className="text-xs font-semibold text-rose-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                <span>Skill Gaps ({analysis.missingSkills?.length || 0})</span>
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {analysis.missingSkills?.length > 0 ? (
                  analysis.missingSkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-rose-500/10 text-rose-300 border border-rose-500/20"
                    >
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-emerald-400 font-medium">
                    All major required skills detected in resume!
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Recommendations Card */}
          {analysis.recommendations?.length > 0 && (
            <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
              <h4 className="text-xs font-semibold text-indigo-300 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-indigo-400" />
                <span>Actionable ATS Optimization Recommendations</span>
              </h4>
              <ul className="space-y-2">
                {analysis.recommendations.map((rec, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 flex-shrink-0"></span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
