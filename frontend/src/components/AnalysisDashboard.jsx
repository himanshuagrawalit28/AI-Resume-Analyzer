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
  Repeat2,
  ShieldCheck,
  Clock,
} from "lucide-react";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const MIN_JD_CHARS = 30;

const formatFileSize = (bytes) => {
  if (!bytes || Number.isNaN(bytes)) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

/**
 * Validates PDF format, non-empty size, magic header, structure integrity, and encryption.
 * Returns { valid: boolean, error?: string, pageCount?: number }.
 */
const validatePdfFile = async (fileObj) => {
  if (!fileObj) {
    return { valid: false, error: "Please select a PDF file to upload." };
  }

  const nameLower = (fileObj.name || "").toLowerCase();
  const isPdfMime = fileObj.type === "application/pdf";
  const isPdfExt = nameLower.endsWith(".pdf");

  if (!isPdfMime && !isPdfExt) {
    return {
      valid: false,
      error: "Invalid file format. Please upload a valid PDF (.pdf) document.",
    };
  }

  if (fileObj.size === 0) {
    return {
      valid: false,
      error: "This file is empty (0 bytes) and appears to be corrupted. Please choose another PDF.",
    };
  }

  if (fileObj.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File size (${formatFileSize(fileObj.size)}) exceeds the 5 MB limit. Please compress or upload a smaller PDF.`,
    };
  }

  try {
    const buffer = await fileObj.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const headerSlice = new TextDecoder("latin1").decode(bytes.slice(0, 1024));

    // Per PDF spec, valid PDFs contain "%PDF-" header within the first 1024 bytes
    if (!headerSlice.includes("%PDF-")) {
      return {
        valid: false,
        error:
          "This file appears corrupted or is not a genuine PDF (missing PDF header). Try re-exporting your resume as a PDF.",
      };
    }

    const fullText = new TextDecoder("latin1").decode(bytes);
    const tailSlice = new TextDecoder("latin1").decode(bytes.slice(Math.max(0, bytes.length - 2048)));

    const hasStructure =
      tailSlice.includes("%%EOF") ||
      fullText.includes("endobj") ||
      fullText.includes("xref");

    if (!hasStructure) {
      return {
        valid: false,
        error:
          "This PDF appears truncated or corrupted (incomplete file structure). Please re-save and upload again.",
      };
    }

    if (/\/Encrypt\b/.test(fullText)) {
      return {
        valid: false,
        error:
          "This PDF is password-protected or encrypted. Please upload an unlocked PDF so our ATS engine can read it.",
      };
    }

    const pageMatches = fullText.match(/\/Type\s*\/Page\b(?!s)/g);
    const pageCount = pageMatches && pageMatches.length > 0 ? pageMatches.length : 1;

    return { valid: true, pageCount };
  } catch {
    return {
      valid: false,
      error: "Unable to read this PDF file. It may be corrupted or inaccessible.",
    };
  }
};

const PROGRESS_STEPS = [
  { id: 1, label: "Uploading" },
  { id: 2, label: "Parsing Resume" },
  { id: 3, label: "Extracting Skills" },
  { id: 4, label: "Matching Job" },
  { id: 5, label: "Generating Report" },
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
  const [isDragging, setIsDragging] = useState(false);
  const [validatingFile, setValidatingFile] = useState(false);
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

  // AI ATS & Match analysis state + synchronous duplicate-submit guard
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0); // 0 idle, 1..5 stages
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState(null);
  const isSubmittingRef = useRef(false);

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

  // Live elapsed timer during analysis
  useEffect(() => {
    if (!analyzing) {
      setElapsedSec(0);
      return;
    }
    const start = Date.now();
    const interval = setInterval(() => {
      setElapsedSec(((Date.now() - start) / 1000).toFixed(1));
    }, 100);
    return () => clearInterval(interval);
  }, [analyzing]);

  const handleFileSelection = async (selectedFile) => {
    if (analyzing || isSubmittingRef.current) return;
    setUploadError(null);
    setError(null);
    if (!selectedFile) return;

    setValidatingFile(true);
    const validation = await validatePdfFile(selectedFile);
    setValidatingFile(false);

    if (!validation.valid) {
      setUploadError(validation.error);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setFile(selectedFile);
    setPdfPageCount(validation.pageCount);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (analyzing || isSubmittingRef.current) return;
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    if (!analyzing) setIsDragging(true);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!analyzing && !isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragging(false);
    }
  };

  const triggerFilePicker = () => {
    if (analyzing || isSubmittingRef.current) return;
    fileInputRef.current?.click();
  };

  const resetFile = () => {
    if (analyzing || isSubmittingRef.current) return;
    setFile(null);
    setPdfPageCount(null);
    setShowPreviewModal(false);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (onResumeUploaded) onResumeUploaded(null);
  };

  const draftDescription = draftJob.description.trim();
  const hasDraftJd = draftDescription.length > 0;
  const isDraftTooShort = hasDraftJd && draftDescription.length < MIN_JD_CHARS;
  const hasResumeReady = Boolean(file || activeResume);
  const canRunAnalysis =
    !analyzing &&
    !validatingFile &&
    hasResumeReady &&
    (hasDraftJd ? !isDraftTooShort : Boolean(activeJob));

  const handleRunAnalysis = async () => {
    // Hard guard against duplicate submissions
    if (analyzing || isSubmittingRef.current) return;

    if (!file && !activeResume) {
      setError("Please upload a valid PDF resume in Step 1 before running analysis.");
      return;
    }

    if (hasDraftJd && isDraftTooShort) {
      setError(
        `Please enter at least ${MIN_JD_CHARS} characters in the Job Description (or load a sample JD).`
      );
      return;
    }

    if (!activeJob && !hasDraftJd) {
      setError("Please paste a job description, select a sample JD, or choose a saved target job.");
      return;
    }

    const token = localStorage.getItem("resume_analyzer_token");
    if (!token && !currentUser) {
      setError("Please sign in to run AI analysis.");
      return;
    }

    isSubmittingRef.current = true;
    setAnalyzing(true);
    setAnalysisStep(1); // Uploading
    setError(null);
    setUploadError(null);

    const apiUrl = import.meta.env.VITE_API_URL || "/api";
    let stageTimer1;
    let stageTimer2;

    try {
      // Stage 1 -> 2: Uploading & Parsing PDF (if new file selected)
      let resumeToAnalyze = activeResume;
      if (file) {
        const formData = new FormData();
        formData.append("resume", file);

        stageTimer1 = setTimeout(() => {
          setAnalysisStep((prev) => (prev < 2 ? 2 : prev)); // Parsing Resume
        }, 250);

        const uploadRes = await fetch(`${apiUrl}/resumes/upload`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        clearTimeout(stageTimer1);
        const uploadData = await uploadRes.json();
        if (!uploadRes.ok) {
          throw new Error(uploadData.message || "Failed to parse resume PDF. It may be corrupted or unreadable.");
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

      // Stage 3: Extracting Skills
      setAnalysisStep(3);

      // Prepare target job payload & auto-save pasted JD in parallel (non-blocking for speed!)
      let jobToAnalyze = activeJob;
      if (hasDraftJd) {
        const autoJobPayload = {
          title: draftJob.title.trim() || "Target Role",
          company: draftJob.company.trim(),
          experienceLevel: draftJob.experienceLevel || "Mid",
          description: draftDescription,
        };
        jobToAnalyze = autoJobPayload;

        // Fire background save without blocking analysis request
        fetch(`${apiUrl}/jobs`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(autoJobPayload),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((saved) => {
            if (saved?.job && onJobSelected) {
              onJobSelected(saved.job);
              setClearDraftSignal((c) => c + 1);
            }
          })
          .catch(() => {
            // Silently ignore background save errors; analysis still runs with full text
          });
      }

      // Stage 4 -> 5: Matching Job -> Generating Report
      setAnalysisStep(4);
      stageTimer2 = setTimeout(() => {
        setAnalysisStep((prev) => (prev < 5 ? 5 : prev)); // Generating Report
      }, 900);

      const res = await fetch(`${apiUrl}/analysis/match`, {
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

      clearTimeout(stageTimer2);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to analyze resume.");
      }

      setAnalysisStep(5);
      if (onAnalysisComplete) {
        onAnalysisComplete(data.analysis, resumeToAnalyze);
      }
    } catch (err) {
      setError(err.message || "Something went wrong during analysis. Please try again.");
    } finally {
      clearTimeout(stageTimer1);
      clearTimeout(stageTimer2);
      isSubmittingRef.current = false;
      setAnalyzing(false);
      setAnalysisStep(0);
    }
  };

  const displayFileName = file ? file.name : activeResume?.fileName || null;
  const displayFileSize = file ? formatFileSize(file.size) : formatFileSize(activeResume?.fileSize);
  const displayPages =
    pdfPageCount || activeResume?.pageCount || activeResume?.meta?.pageCount || null;
  const progressPercent = analysisStep > 0 ? (analysisStep / PROGRESS_STEPS.length) * 100 : 0;

  return (
    <div className="w-full bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-4 sm:p-6 shadow-2xl text-left">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4 mb-5 sm:mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-gradient-to-tr from-indigo-600 to-violet-500 rounded-xl text-white shadow-lg shadow-indigo-500/20 flex-shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-100 text-base">
              AI Resume Analyzer & Job Match
            </h3>
            <p className="text-xs text-slate-400">
              Upload your PDF resume, paste or choose a target job, and get your ATS score in seconds
            </p>
          </div>
        </div>

        {hasLatestAnalysis && onViewLatestReport && (
          <button
            type="button"
            disabled={analyzing}
            onClick={onViewLatestReport}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-300 text-xs font-semibold border border-slate-700/60 transition-colors cursor-pointer self-start sm:self-auto disabled:opacity-50"
          >
            <span>View Last Report</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Section 1: Resume Upload (PDF) */}
      <div className="mb-6 pb-6 border-b border-slate-800/80">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-violet-400" />
            <span>Step 1 — Upload Resume (PDF)</span>
          </h4>
          {hasResumeReady && (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                disabled={analyzing}
                onClick={() => setShowPreviewModal(true)}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 transition-colors cursor-pointer disabled:opacity-50"
                title="Preview uploaded resume"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
              <button
                type="button"
                disabled={analyzing}
                onClick={triggerFilePicker}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/60 transition-colors cursor-pointer disabled:opacity-50"
                title="Replace PDF file"
              >
                <Repeat2 className="w-3.5 h-3.5" />
                <span>Replace</span>
              </button>
              <button
                type="button"
                disabled={analyzing}
                onClick={resetFile}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
                title="Remove PDF file"
              >
                <X className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          )}
        </div>

        {uploadError && (
          <div
            role="alert"
            className="mb-3 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400 mt-0.5" />
            <span>{uploadError}</span>
          </div>
        )}

        <div
          onDrop={handleDrop}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={triggerFilePicker}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              triggerFilePicker();
            }
          }}
          className={`border-2 border-dashed rounded-2xl p-5 sm:p-6 text-center transition-all ${
            analyzing
              ? "opacity-60 cursor-not-allowed border-slate-800 bg-slate-950/30"
              : isDragging
              ? "border-violet-400 bg-violet-500/10 scale-[1.01] cursor-copy"
              : hasResumeReady
              ? "border-emerald-500/50 bg-emerald-500/5 cursor-pointer hover:border-emerald-400/70"
              : "border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/20 bg-slate-950/40 cursor-pointer"
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            disabled={analyzing}
            onChange={(e) => handleFileSelection(e.target.files?.[0])}
            accept=".pdf,application/pdf"
            className="hidden"
          />

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 transition-colors ${
                validatingFile
                  ? "bg-indigo-500/15 text-indigo-400"
                  : isDragging
                  ? "bg-violet-500/20 text-violet-300"
                  : hasResumeReady
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-indigo-500/10 text-indigo-400"
              }`}
            >
              {validatingFile ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : hasResumeReady ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <FileText className="w-5 h-5" />
              )}
            </div>

            <div className="text-center sm:text-left min-w-0">
              <p className="text-sm font-medium text-slate-200 break-words">
                {validatingFile
                  ? "Checking PDF integrity..."
                  : isDragging
                  ? "Drop your PDF resume here"
                  : displayFileName || "Drag & drop your resume PDF here, or click to browse"}
              </p>

              {hasResumeReady && !validatingFile ? (
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">
                    <ShieldCheck className="w-3 h-3" />
                    Valid PDF
                  </span>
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
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1.5 text-[11px] text-slate-500">
                  <span className="px-2 py-0.5 rounded-md bg-slate-900/60 border border-slate-800">
                    PDF only
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-900/60 border border-slate-800">
                    Max 5 MB
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-900/60 border border-slate-800">
                    Corruption check enabled
                  </span>
                </div>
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
              Ready: {draftJob.title.trim() || "Pasted Job Description"} (auto-saves)
            </span>
          ) : activeJob ? (
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
              Active: {activeJob.title}
            </span>
          ) : (
            <span className="text-[11px] text-slate-500">
              Paste a JD or pick a sample below
            </span>
          )}
        </div>

        <JobManager
          embedded
          disabled={analyzing}
          activeJob={activeJob}
          onJobSelected={onJobSelected}
          onDraftChange={setDraftJob}
          clearDraftSignal={clearDraftSignal}
        />
      </div>

      {/* Run AI Resume Analysis Button + 5-Stage Progress Indicator */}
      <div>
        {analyzing ? (
          <div className="w-full p-4 rounded-xl bg-slate-950/80 border border-indigo-500/40 shadow-lg shadow-indigo-500/10 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-indigo-300 flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                <span>
                  {PROGRESS_STEPS[Math.max(0, analysisStep - 1)]?.label || "Analyzing"}...
                </span>
              </span>
              <span className="font-mono text-[11px] text-slate-400 inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3" />
                {elapsedSec}s
              </span>
            </div>

            {/* Smooth Progress Bar */}
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-pink-500 transition-all duration-300"
                style={{ width: `${Math.max(12, progressPercent)}%` }}
              />
            </div>

            {/* 5-Stage Responsive Stepper */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {PROGRESS_STEPS.map((step) => {
                const isDone = analysisStep > step.id;
                const isActive = analysisStep === step.id;
                return (
                  <div
                    key={step.id}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                      isDone
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : isActive
                        ? "bg-indigo-500/15 border-indigo-500/40 text-indigo-200"
                        : "bg-slate-900/60 border-slate-800 text-slate-500"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0 text-emerald-400" />
                    ) : isActive ? (
                      <RefreshCw className="w-3.5 h-3.5 flex-shrink-0 animate-spin text-indigo-400" />
                    ) : (
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-600 flex items-center justify-center text-[9px] flex-shrink-0">
                        {step.id}
                      </span>
                    )}
                    <span className="truncate">{step.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleRunAnalysis}
            disabled={!canRunAnalysis}
            className="w-full py-3.5 px-6 bg-gradient-to-r from-indigo-600 via-violet-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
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
              ? "Upload a valid PDF resume in Step 1 to unlock analysis."
              : hasDraftJd && isDraftTooShort
              ? `Add ${MIN_JD_CHARS - draftDescription.length} more characters to the job description for accurate skill matching.`
              : !activeJob && !hasDraftJd
              ? "Paste a job description, click a sample JD, or select a saved target job in Step 2."
              : "Ready — click Run AI Resume Analysis to generate your full ATS report in seconds."}
          </p>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-400 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Quick PDF / Extracted Text Preview Modal */}
      {showPreviewModal && (
        <div
          onClick={() => setShowPreviewModal(false)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[85vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                <span className="text-sm font-semibold text-slate-100 truncate">
                  {displayFileName || "Resume Preview"}
                </span>
                {displayFileSize && (
                  <span className="hidden sm:inline text-[11px] font-mono text-slate-400 flex-shrink-0">
                    ({displayFileSize}
                    {displayPages ? ` • ${displayPages} ${displayPages === 1 ? "page" : "pages"}` : ""})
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
                    <span className="hidden sm:inline">Open Tab</span>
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
                <div className="w-full h-full p-4 sm:p-5 overflow-y-auto dark-scrollbar font-mono text-xs text-slate-300 whitespace-pre-wrap leading-relaxed">
                  {activeResume?.extractedText ||
                    "PDF preview is only available for freshly selected files. Click Replace to select the PDF again."}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
