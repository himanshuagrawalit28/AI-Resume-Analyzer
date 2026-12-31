import React, { useState, useRef } from "react";
import { JobManager } from "./JobManager";
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  UploadCloud,
  FileText,
  Briefcase,
  X,
  ArrowRight,
} from "lucide-react";

export const AnalysisDashboard = ({
  currentUser,
  activeResume,
  onResumeUploaded,
  activeJob,
  onJobSelected,
  onAnalysisComplete,
  hasLatestAnalysis = false,
  onViewLatestReport,
}) => {
  // Resume selection state
  const [file, setFile] = useState(null);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);

  // AI ATS & Match analysis state
  const [analyzing, setAnalyzing] = useState(false);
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

      if (onAnalysisComplete) {
        onAnalysisComplete(data.analysis, resumeToAnalyze);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="w-full bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-6 shadow-2xl text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4 mb-6">
        <div className="flex items-center space-x-3">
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

        {hasLatestAnalysis && onViewLatestReport && (
          <button
            onClick={onViewLatestReport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 text-xs font-semibold border border-slate-700/60 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>View Last Report</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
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
      <div>
        <button
          onClick={handleRunAnalysis}
          disabled={analyzing || (!file && !activeResume) || !activeJob}
          className="w-full py-3.5 px-6 bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          {analyzing ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Analyzing & Generating Full Report...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 text-pink-200" />
              <span>Run AI Resume Analysis</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>

        <p className="text-xs text-slate-500 text-center mt-2.5">
          {!file && !activeResume && !activeJob
            ? "Upload a PDF resume in Step 1 and select or save a target job in Step 2."
            : !file && !activeResume
            ? "Upload a PDF resume in Step 1 to enable analysis."
            : !activeJob
            ? "Select or save a target job description in Step 2 to enable analysis."
            : "Click Run AI Resume Analysis to open your full ATS score, improvements & recommended jobs report."}
        </p>
      </div>

      {error && (
        <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
