import React, { useState, useRef, useEffect } from "react";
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
  Eye,
  ExternalLink,
} from "lucide-react";

const formatFileSize = (bytes) => {
  if (!bytes || Number.isNaN(bytes)) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const estimatePdfPages = async (fileObj) => {
  try {
    const buffer = await fileObj.arrayBuffer();
    const text = new TextDecoder("latin1").decode(buffer);
    const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
    return matches && matches.length > 0 ? matches.length : 1;
  } catch {
    return null;
  }
};

const PROGRESS_STEPS = [
  { id: 1, label: "Parsing PDF" },
  { id: 2, label: "Matching Skills" },
  { id: 3, label: "Generating ATS Score" },
];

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
  // Resume selection & metadata state
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [pdfPageCount, setPdfPageCount] = useState(
    activeResume?.meta?.pageCount || activeResume?.pageCount || null
  );
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const fileInputRef = useRef(null);

  // Draft JD state (allows direct Run without clicking Save first)
  const [draftJob, setDraftJob] = useState({
    title: "",
    company: "",
    experienceLevel: "Mid",
    description: "",
  });
  const [clearDraftSignal, setClearDraftSignal] = useState(0);

  // AI ATS & Match analysis state
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0); // 0 idle, 1 parsing, 2 matching, 3 scoring
  const [error, setError] = useState(null);

  // Manage object URL for quick PDF preview
  useEffect(() => {
    if (!file) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // Keep page count synced if an already-uploaded activeResume changes
  useEffect(() => {
    if (!file && activeResume) {
      setPdfPageCount(activeResume.meta?.pageCount || activeResume.pageCount || null);
    }
  }, [file, activeResume]);

  // Close preview modal with Escape key
  useEffect(() => {
    if (!showPreviewModal) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowPreviewModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showPreviewModal]);

  const handleFileSelection = async (selectedFile) => {
    setUploadError(null);
    setError(null);
    if (!selectedFile) return;

    if (
      selectedFile.type !== "application/pdf" &&
      !selectedFile.name.toLowerCase().endsWith(".pdf")
    ) {
      setUploadError("Please select a valid PDF file (.pdf).");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setUploadError("File exceeds 5MB. Please choose a smaller document.");
      return;
    }

    setFile(selectedFile);
    const pages = await estimatePdfPages(selectedFile);
    setPdfPageCount(pages);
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
    setPdfPageCount(null);
    setShowPreviewModal(false);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (onResumeUploaded) onResumeUploaded(null);
  };

  const hasDraftJd = draftJob.description.trim().length > 0;
  const canRunAnalysis = (Boolean(file) || Boolean(activeResume)) && (Boolean(activeJob) || hasDraftJd);

  const handleRunAnalysis = async () => {
    if (!file && !activeResume) {
      setError("Please upload a PDF resume before running AI analysis.");
      return;
    }

    if (!activeJob && !hasDraftJd) {
      setError("Please paste a job description or select a saved target job.");
      return;
    }

    const token = localStorage.getItem("resume_analyzer_token");
    if (!token && !currentUser) {
      setError("Please sign in to run AI analysis.");
      return;
    }

    setAnalyzing(true);
    setAnalysisStep(1);
    setError(null);
    setUploadError(null);

    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      // Step 1: Parse / Upload PDF (if a new file is selected)
      let resumeToAnalyze = activeResume;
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

        resumeToAnalyze = {
          ...uploadData.resume,
          pageCount: uploadData.meta?.pageCount || pdfPageCount || 1,
          wordCount: uploadData.meta?.wordCount || null,
          contact: uploadData.meta?.contact || null,
          meta: uploadData.meta || null,
        };

        if (uploadData.meta?.pageCount) {
          setPdfPageCount(uploadData.meta.pageCount);
        }
        setFile(null);
        if (onResumeUploaded) {
          onResumeUploaded(resumeToAnalyze);
        }
      }

      // Step 2: Match Skills (auto-save pasted JD in the background first if provided)
      setAnalysisStep(2);
      let jobToAnalyze = activeJob;

      if (hasDraftJd) {
        const autoJobPayload = {
          title: draftJob.title.trim() || "Target Role",
          company: draftJob.company.trim(),
          experienceLevel: draftJob.experienceLevel || "Mid",
          description: draftJob.description.trim(),
        };

        try {
          const saveJobRes = await fetch(`${apiUrl}/jobs`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(autoJobPayload),
          });
          const saveJobData = await saveJobRes.json();
          if (saveJobRes.ok && saveJobData.job) {
            jobToAnalyze = saveJobData.job;
            if (onJobSelected) onJobSelected(saveJobData.job);
            setClearDraftSignal((c) => c + 1);
          } else {
            // Fall back to analyzing directly with draft text if saving fails
            jobToAnalyze = autoJobPayload;
          }
        } catch {
          jobToAnalyze = autoJobPayload;
        }
      }

      // Step 3: Generating ATS Score & Report
      const scoreTimer = setTimeout(() => {
        setAnalysisStep(3);
      }, 650);

      let res;
      let data;
      try {
        res = await fetch(`${apiUrl}/analysis/match`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            resumeId: resumeToAnalyze._id,
            jobId: jobToAnalyze._id,
            resumeText: resumeToAnalyze.extractedText,
            jobDescription: jobToAnalyze.description,
            jobTitle: jobToAnalyze.title,
          }),
        });
        data = await res.json();
      } finally {
        clearTimeout(scoreTimer);
      }

      if (!res.ok) {
        throw new Error(data.message || "Failed to analyze resume.");
      }

      setAnalysisStep(3);
      if (onAnalysisComplete) {
        onAnalysisComplete(data.analysis, resumeToAnalyze);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
      setAnalysisStep(0);
    }
  };

  const displayFileName = file
    ? file.name
    : activeResume?.fileName || null;
  const displayFileSize = file
    ? formatFileSize(file.size)
    : formatFileSize(activeResume?.fileSize);
  const displayPages = pdfPageCount || activeResume?.pageCount || activeResume?.meta?.pageCount || null;
  const hasResumeReady = Boolean(file || activeResume);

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
              Upload your PDF resume, paste or choose a target job, and run your Gemini AI ATS analysis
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
        <div className="flex items-center justify-between gap-2 mb-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-violet-400" />
            <span>Step 1 — Upload Resume (PDF)</span>
          </h4>
          {hasResumeReady && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 transition-colors cursor-pointer"
                title="Preview uploaded resume"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={resetFile}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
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
            hasResumeReady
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
                hasResumeReady
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-indigo-500/10 text-indigo-400"
              }`}
            >
              {hasResumeReady ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </div>
            <div className="text-center sm:text-left">
              <p className="text-sm font-medium text-slate-200">
                {displayFileName || "Drag & drop your resume PDF here, or click to browse"}
              </p>
              {hasResumeReady ? (
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1">
                  {displayFileSize && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-900/90 border border-slate-800 text-slate-300">
                      {displayFileSize}
                    </span>
                  )}
                  {displayPages && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-900/90 border border-slate-800 text-indigo-300">
                      {displayPages} {displayPages === 1 ? "page" : "pages"}
                    </span>
                  )}
                  <span className="text-xs text-slate-500">
                    Click to replace PDF
                  </span>
                </div>
              ) : (
                <p className="text-xs text-slate-500 mt-0.5">
                  Supports PDF documents up to 5MB
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Target Job Description (merged) */}
      <div className="mb-6 pb-6 border-b border-slate-800/80">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-blue-400" />
            <span>Step 2 — Target Job Description</span>
          </h4>
          {hasDraftJd ? (
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
              Ready: {draftJob.title.trim() || "Pasted Job Description"} (will auto-save)
            </span>
          ) : activeJob ? (
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
              Active: {activeJob.title}
            </span>
          ) : null}
        </div>

        <JobManager
          embedded
          activeJob={activeJob}
          onJobSelected={onJobSelected}
          onDraftChange={setDraftJob}
          clearDraftSignal={clearDraftSignal}
        />
      </div>

      {/* Run AI Resume Analysis Button + Compact Step-by-Step Progress Indicator */}
      <div>
        {analyzing ? (
          <div className="w-full p-4 rounded-xl bg-slate-950/80 border border-indigo-500/40 shadow-lg shadow-indigo-500/10">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              {PROGRESS_STEPS.map((step, idx) => {
                const isDone = analysisStep > step.id;
                const isActive = analysisStep === step.id;
                return (
                  <React.Fragment key={step.id}>
                    <div
                      className={`flex items-center gap-2 text-xs font-semibold transition-colors ${
                        isDone
                          ? "text-emerald-400"
                          : isActive
                          ? "text-indigo-300"
                          : "text-slate-500"
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
                      ) : isActive ? (
                        <RefreshCw className="w-4 h-4 flex-shrink-0 animate-spin text-indigo-400" />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-slate-700 flex items-center justify-center text-[10px] flex-shrink-0">
                          {step.id}
                        </span>
                      )}
                      <span className="whitespace-nowrap">{step.label}</span>
                    </div>
                    {idx < PROGRESS_STEPS.length - 1 && (
                      <div
                        className={`hidden sm:block flex-1 h-0.5 rounded-full transition-colors ${
                          isDone ? "bg-emerald-500/50" : "bg-slate-800"
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        ) : (
          <button
            onClick={handleRunAnalysis}
            disabled={!canRunAnalysis}
            className="w-full py-3.5 px-6 bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-pink-200" />
            <span>Run AI Resume Analysis</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}

        {!analyzing && (
          <p className="text-xs text-slate-500 text-center mt-2.5">
            {!hasResumeReady && !activeJob && !hasDraftJd
              ? "Upload a PDF resume in Step 1 and paste or select a target job in Step 2."
              : !hasResumeReady
              ? "Upload a PDF resume in Step 1 to enable analysis."
              : !activeJob && !hasDraftJd
              ? "Paste a job description or select a saved target job in Step 2."
              : "Click Run AI Resume Analysis to open your full ATS score, improvements & recommended jobs report."}
          </p>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Quick PDF / Extracted Text Preview Modal */}
      {showPreviewModal && (
        <div
          onClick={() => setShowPreviewModal(false)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[82vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                <span className="text-sm font-semibold text-slate-100 truncate">
                  {displayFileName || "Resume Preview"}
                </span>
                {displayFileSize && (
                  <span className="text-[11px] font-mono text-slate-400 flex-shrink-0">
                    ({displayFileSize}{displayPages ? ` • ${displayPages} ${displayPages === 1 ? "page" : "pages"}` : ""})
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {previewUrl && (
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Tab</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close Preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-950 overflow-hidden">
              {previewUrl ? (
                <iframe
                  src={previewUrl}
                  title="PDF Resume Preview"
                  className="w-full h-full border-0"
                />
              ) : (
                <div className="w-full h-full p-5 overflow-y-auto dark-scrollbar font-mono text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {activeResume?.extractedText ||
                    "PDF preview is only available for freshly selected files. Re-select the PDF to view the formatted document."}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
