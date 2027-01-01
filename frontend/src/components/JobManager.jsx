import React, { useState, useEffect } from "react";
import {
  Briefcase,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Tag,
  Sparkles,
  Layers,
  ChevronDown,
} from "lucide-react";

const SAMPLE_JOB_TEMPLATES = [
  {
    title: "Full Stack Software Engineer",
    company: "Apex Cloud Innovations",
    experienceLevel: "Mid",
    description: `We are looking for a Full Stack Engineer to build high-performance web applications.
Responsibilities:
- Build responsive UIs using React, Vite, and Tailwind CSS.
- Design resilient RESTful APIs with Node.js and Express.js.
- Manage database schemas and queries using MongoDB and Mongoose.
- Containerize services using Docker and deploy to AWS.
Required Skills: React, Node.js, TypeScript, MongoDB, Docker, REST API, Git.`,
  },
  {
    title: "Senior Frontend React Engineer",
    company: "NextGen Media Labs",
    experienceLevel: "Senior",
    description: `Join our design systems team to architect next-generation web applications.
Requirements:
- 4+ years of expertise in JavaScript, TypeScript, and modern React (Next.js).
- Deep experience in state management (Redux, Zustand) and styling with Tailwind CSS.
- Familiarity with CI/CD pipelines, Jest, and Cypress testing.
Required Skills: React, Next.js, TypeScript, JavaScript, Tailwind CSS, Jest, Git.`,
  },
  {
    title: "AI Solutions & Backend Engineer",
    company: "Cortex AI Systems",
    experienceLevel: "Senior",
    description: `Seeking an engineer passionate about Generative AI and scalable backend microservices.
Requirements:
- Hands-on experience integrating Google Gemini, OpenAI, or LangChain APIs.
- Strong proficiency in Python (FastAPI/Flask) or Node.js.
- Experience with PostgreSQL, Redis caching, and Docker.
Required Skills: Python, Node.js, Gemini, OpenAI, Docker, Redis, PostgreSQL, Git.`,
  },
];

const JD_MAX_CHARS = 5000;

export const JobManager = ({
  activeJob,
  onJobSelected,
  embedded = false,
  onDraftChange,
  clearDraftSignal = 0,
  disabled = false,
}) => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [formData, setFormData] = useState({
    title: "",
    company: "",
    experienceLevel: "Mid",
    description: "",
  });

  const fetchJobs = async () => {
    const token = localStorage.getItem("resume_analyzer_token");
    if (!token) return;

    setLoading(true);
    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      const res = await fetch(`${apiUrl}/jobs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setJobs(data.jobs || []);
        if (data.jobs?.length > 0 && !activeJob && onJobSelected) {
          onJobSelected(data.jobs[0]);
        }
      }
    } catch (err) {
      console.error("Failed to load jobs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  useEffect(() => {
    if (clearDraftSignal > 0) {
      const emptyDraft = {
        title: "",
        company: "",
        experienceLevel: "Mid",
        description: "",
      };
      setFormData(emptyDraft);
      if (onDraftChange) onDraftChange(emptyDraft);
    }
  }, [clearDraftSignal]);

  const handleChange = (e) => {
    const next = { ...formData, [e.target.name]: e.target.value };
    setFormData(next);
    setError(null);
    if (onDraftChange) onDraftChange(next);
  };

  const handleApplyTemplate = (template) => {
    if (disabled) return;
    const next = {
      title: template.title,
      company: template.company,
      experienceLevel: template.experienceLevel,
      description: template.description,
    };
    setFormData(next);
    setError(null);
    if (onDraftChange) onDraftChange(next);
  };

  const handleClearDraft = () => {
    if (disabled) return;
    const emptyDraft = {
      title: "",
      company: "",
      experienceLevel: "Mid",
      description: "",
    };
    setFormData(emptyDraft);
    setError(null);
    setSuccessMsg(null);
    if (onDraftChange) onDraftChange(emptyDraft);
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("resume_analyzer_token");
    if (!token) {
      setError("Please sign in first.");
      return;
    }

    setCreating(true);
    setError(null);
    setSuccessMsg(null);

    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      const res = await fetch(`${apiUrl}/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to create job description.");
      }

      setSuccessMsg("Job description created and skills extracted!");
      setJobs([data.job, ...jobs]);
      if (onJobSelected) {
        onJobSelected(data.job);
      }

      // Reset form
      const emptyDraft = {
        title: "",
        company: "",
        experienceLevel: "Mid",
        description: "",
      };
      setFormData(emptyDraft);
      if (onDraftChange) onDraftChange(emptyDraft);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteJob = async (jobId, e) => {
    e.stopPropagation();
    const token = localStorage.getItem("resume_analyzer_token");
    if (!token) return;

    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      const res = await fetch(`${apiUrl}/jobs/${jobId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const remaining = jobs.filter((j) => j._id !== jobId);
        setJobs(remaining);
        if (activeJob?._id === jobId) {
          onJobSelected(remaining[0] || null);
        }
      }
    } catch (err) {
      console.error("Failed to delete job:", err);
    }
  };

  return (
    <div
      className={
        embedded
          ? "w-full text-left"
          : "w-full max-w-xl mx-auto bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-6 shadow-2xl text-left"
      }
    >
      {!embedded && (
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-4 mb-5">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-base">Target Job Description</h3>
              <p className="text-xs text-slate-400">Manage target roles & required skill criteria</p>
            </div>
          </div>

          {activeJob && (
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/20">
              Target Active
            </span>
          )}
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Quick Template Selector */}
      <div className="mb-5 bg-slate-950/40 p-3 rounded-xl border border-slate-800/60">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-xs text-slate-400 font-medium flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Pre-fill with Sample Job Description:</span>
          </span>
          {embedded && (formData.title || formData.company || formData.description) && (
            <button
              type="button"
              onClick={handleClearDraft}
              disabled={disabled}
              className="text-[11px] font-medium text-slate-400 hover:text-rose-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              Clear Form
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_JOB_TEMPLATES.map((tmpl, idx) => (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => handleApplyTemplate(tmpl)}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/60 transition-colors cursor-pointer disabled:opacity-50"
            >
              {tmpl.title}
            </button>
          ))}
        </div>
      </div>

      {/* Job Creation Form */}
      <form onSubmit={handleCreateJob} className="space-y-4 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Job Title *</label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              disabled={disabled}
              placeholder="e.g. Senior Full Stack Engineer"
              required
              className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Company / Team</label>
            <input
              type="text"
              name="company"
              value={formData.company}
              onChange={handleChange}
              disabled={disabled}
              placeholder="e.g. Tech Corp"
              className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">Experience Level</label>
          <select
            name="experienceLevel"
            value={formData.experienceLevel}
            onChange={handleChange}
            disabled={disabled}
            className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
          >
            <option value="Entry">Entry Level</option>
            <option value="Mid">Mid Level</option>
            <option value="Senior">Senior Level</option>
            <option value="Lead">Lead / Principal</option>
            <option value="Not Specified">Not Specified</option>
          </select>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <label className="block text-xs font-medium text-slate-300">
              Job Description & Required Requirements *
            </label>
            <span
              className={`text-[11px] font-mono tabular-nums ${
                formData.description.length >= 4500
                  ? "text-rose-400"
                  : formData.description.trim().length > 0 && formData.description.trim().length < 30
                  ? "text-amber-400"
                  : formData.description.trim().length >= 30
                  ? "text-emerald-400"
                  : "text-slate-500"
              }`}
            >
              {formData.description.length.toLocaleString()} / {JD_MAX_CHARS.toLocaleString()} chars
            </span>
          </div>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            disabled={disabled}
            rows={4}
            maxLength={JD_MAX_CHARS}
            placeholder="Paste complete job description, required technical skills, and responsibilities here..."
            required
            className={`w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 leading-relaxed font-sans disabled:opacity-50 ${
              embedded ? "dark-scrollbar" : ""
            }`}
          />
          {embedded && formData.description.trim().length > 0 && formData.description.trim().length < 30 && (
            <p className="text-[11px] text-amber-400 mt-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3 flex-shrink-0" />
              <span>Add at least 30 characters so the AI can accurately extract required skills.</span>
            </p>
          )}
        </div>

        {embedded ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-slate-500">
              No need to save first — pasted JDs are auto-saved when you click <strong className="text-slate-300">Run AI Resume Analysis</strong>.
            </span>
            <button
              type="submit"
              disabled={creating || disabled}
              className="py-2 px-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700/70 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{creating ? "Saving..." : "Save JD Only"}</span>
            </button>
          </div>
        ) : (
          <button
            type="submit"
            disabled={creating || disabled}
            className="w-full py-2.5 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? "Extracting Criteria..." : "Save Target Job & Extract Skills"}</span>
          </button>
        )}
      </form>

      {/* Active & Saved Jobs List */}
      {jobs.length > 0 ? (
        <div className="border-t border-slate-800/80 pt-4">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Saved Job Descriptions ({jobs.length})
          </h4>
          <div className={`space-y-2.5 max-h-60 overflow-y-auto pr-1 ${embedded ? "dark-scrollbar" : ""}`}>
            {jobs.map((job) => {
              const isSelected = activeJob?._id === job._id;
              return (
                <div
                  key={job._id}
                  onClick={() => onJobSelected && onJobSelected(job)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-blue-500/10 border-blue-500/50 shadow-md"
                      : "bg-slate-950/40 border-slate-800 hover:border-slate-700"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-200">{job.title}</span>
                        {job.company && (
                          <span className="text-xs text-slate-400">@ {job.company}</span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Level: {job.experienceLevel || "Not Specified"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isSelected ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-blue-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Selected
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onJobSelected && onJobSelected(job)}
                          className="text-[11px] text-slate-400 hover:text-slate-200"
                        >
                          Select
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => handleDeleteJob(job._id, e)}
                        className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                        title="Delete Job"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {job.requiredSkills?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {job.requiredSkills.slice(0, 8).map((skill, sIdx) => (
                        <span
                          key={sIdx}
                          className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                      {job.requiredSkills.length > 8 && (
                        <span className="text-[10px] px-1.5 py-0.5 text-slate-500">
                          +{job.requiredSkills.length - 8} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        embedded && !loading && (
          <div className="border-t border-slate-800/80 pt-4 text-center">
            <p className="text-xs text-slate-500 py-3 px-4 rounded-xl bg-slate-950/40 border border-dashed border-slate-800">
              No saved job descriptions yet — paste a job description above or click a sample template to get started.
            </p>
          </div>
        )
      )}
    </div>
  );
};

