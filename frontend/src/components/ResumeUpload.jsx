import React, { useState, useRef } from "react";
import { UploadCloud, FileText, CheckCircle2, AlertCircle, RefreshCw, X, Sparkles, Tag, Eye } from "lucide-react";

export const ResumeUpload = ({ currentUser, onResumeUploaded }) => {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [parsedResult, setParsedResult] = useState(null);
  const [showRawText, setShowRawText] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelection = (selectedFile) => {
    setError(null);

    if (!selectedFile) return;

    if (selectedFile.type !== "application/pdf" && !selectedFile.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file (.pdf).");
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setError("File exceeds 5MB. Please choose a smaller document.");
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

  const handleUpload = async () => {
    if (!file) return;

    const token = localStorage.getItem("resume_analyzer_token");
    if (!token && !currentUser) {
      setError("Please sign in or create an account first to upload resumes.");
      return;
    }

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append("resume", file);

    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      const response = await fetch(`${apiUrl}/resumes/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to process resume.");
      }

      setParsedResult(data);
      if (onResumeUploaded) {
        onResumeUploaded(data.resume);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const resetUpload = () => {
    setFile(null);
    setParsedResult(null);
    setError(null);
    setShowRawText(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="w-full max-w-xl mx-auto bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-6 shadow-2xl text-left">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-4 mb-5">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-violet-500/10 border border-violet-500/20 rounded-xl text-violet-400">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100 text-base">Resume Upload & Parsing</h3>
            <p className="text-xs text-slate-400">PDF text extraction & automated skill tokenization</p>
          </div>
        </div>

        {parsedResult && (
          <button
            onClick={resetUpload}
            className="flex items-center space-x-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Upload New</span>
          </button>
        )}
      </div>

      {error && (
        <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Dropzone */}
      {!parsedResult && (
        <div>
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
              file
                ? "border-indigo-500/80 bg-indigo-500/5"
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

            <div className="flex flex-col items-center justify-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-200">
                  {file ? file.name : "Drag & drop your resume PDF here"}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {file
                    ? `${(file.size / (1024 * 1024)).toFixed(2)} MB • Ready to parse`
                    : "Supports PDF documents up to 5MB"}
                </p>
              </div>
            </div>
          </div>

          {file && (
            <div className="mt-4 flex items-center gap-3">
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="flex-1 py-2.5 px-4 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {uploading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                    <span>Extracting Text & Skills...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-indigo-200" />
                    <span>Parse Resume with AI Engine</span>
                  </>
                )}
              </button>
              <button
                onClick={resetUpload}
                disabled={uploading}
                className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors cursor-pointer"
                title="Clear selection"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Parsed Result Display */}
      {parsedResult && (
        <div className="space-y-4">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" />
            <span className="text-sm font-medium">Resume parsed successfully!</span>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
              <span className="text-slate-400 block mb-1">Document Pages</span>
              <span className="font-mono font-medium text-slate-200">
                {parsedResult.meta?.pageCount || 1}
              </span>
            </div>
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
              <span className="text-slate-400 block mb-1">Total Words</span>
              <span className="font-mono font-medium text-slate-200">
                {parsedResult.meta?.wordCount || 0}
              </span>
            </div>
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
              <span className="text-slate-400 block mb-1">Skills Detected</span>
              <span className="font-mono font-medium text-indigo-400 font-bold">
                {parsedResult.resume?.skills?.length || 0}
              </span>
            </div>
          </div>

          {/* Extracted Skills Badges */}
          <div>
            <h4 className="text-xs font-semibold text-slate-300 mb-2.5 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-indigo-400" />
              <span>Extracted Technical Competencies:</span>
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {parsedResult.resume?.skills?.length > 0 ? (
                parsedResult.resume.skills.map((skill, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-indigo-500/10 text-indigo-300 border border-indigo-500/20"
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500 italic">No exact catalog matches found.</span>
              )}
            </div>
          </div>

          {/* Contact Details if Detected */}
          {parsedResult.meta?.contact?.email && (
            <div className="text-xs text-slate-400 bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/60 flex items-center justify-between">
              <span>Candidate Contact:</span>
              <span className="font-mono text-slate-200">{parsedResult.meta.contact.email}</span>
            </div>
          )}

          {/* Toggle Text Preview */}
          <button
            onClick={() => setShowRawText(!showRawText)}
            className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors pt-1 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{showRawText ? "Hide Extracted Text" : "View Extracted Text"}</span>
          </button>

          {showRawText && (
            <div className="p-3 bg-slate-950/90 rounded-xl border border-slate-800 max-h-48 overflow-y-auto font-mono text-[11px] text-slate-300 whitespace-pre-wrap">
              {parsedResult.resume?.extractedText || "No raw text available."}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

