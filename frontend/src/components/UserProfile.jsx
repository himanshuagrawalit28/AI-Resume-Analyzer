import React, { useState, useEffect, useMemo } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Link2,
  Code2,
  Globe,
  GraduationCap,
  Briefcase,
  FileText,
  Save,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  UploadCloud,
  FolderGit2,
  Award,
  IndianRupee,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import {
  validateProfileForm,
  calculateProfileCompletion,
} from "../utils/profileHelper";

const normalizeUserToForm = (user) => ({
  name: user?.name || "",
  email: user?.email || "",
  headline: user?.headline || "",
  phone: user?.phone || "",
  location: user?.location || "",
  linkedin: user?.linkedin || "",
  github: user?.github || "",
  portfolio: user?.portfolio || "",
  bio: user?.bio || "",
  skills: Array.isArray(user?.skills) ? user.skills : [],
  education: Array.isArray(user?.education) ? user.education : [],
  projects: Array.isArray(user?.projects) ? user.projects : [],
  experience: Array.isArray(user?.experience) ? user.experience : [],
  certifications: Array.isArray(user?.certifications) ? user.certifications : [],
  preferredLocations: Array.isArray(user?.preferredLocations) ? user.preferredLocations : [],
  preferredJobType: user?.preferredJobType || "Any",
  expectedSalary: user?.expectedSalary || "",
  resumeId: user?.resumeId || null,
});

export const UserProfile = ({
  currentUser,
  activeResume = null,
  onMasterResumeUploaded,
  onProfileUpdated,
}) => {
  const [formData, setFormData] = useState(() => normalizeUserToForm(currentUser));
  const [newSkill, setNewSkill] = useState("");
  const [newPrefLocation, setNewPrefLocation] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [error, setError] = useState(null);

  // Master resume upload state
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadedResumeInfo, setUploadedResumeInfo] = useState(activeResume);

  // Fetch latest persisted profile from backend on mount (strictly authenticated /me)
  useEffect(() => {
    const token = localStorage.getItem("resume_analyzer_token");
    if (!token) return;
    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    fetch(`${apiUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setFormData(normalizeUserToForm(data.user));
          localStorage.setItem("resume_analyzer_user", JSON.stringify(data.user));
          if (onProfileUpdated) onProfileUpdated(data.user);
        }
      })
      .catch(() => {
        // Keep current local user data
      });
  }, []);

  useEffect(() => {
    if (activeResume) setUploadedResumeInfo(activeResume);
  }, [activeResume]);

  const hasMasterResume = Boolean(
    uploadedResumeInfo?.fileName || activeResume?.fileName || formData.resumeId
  );

  const completion = useMemo(
    () => calculateProfileCompletion(formData, hasMasterResume),
    [formData, hasMasterResume]
  );

  const markDirty = () => {
    setSaveSuccess(false);
    setError(null);
    setValidationErrors([]);
  };

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    markDirty();
  };

  // Array section helpers (add / edit / delete)
  const addItem = (key, template) => {
    setFormData((prev) => ({ ...prev, [key]: [...prev[key], template] }));
    markDirty();
  };

  const updateItem = (key, index, field, value) => {
    setFormData((prev) => {
      const updated = [...prev[key]];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, [key]: updated };
    });
    markDirty();
  };

  const removeItem = (key, index) => {
    setFormData((prev) => ({
      ...prev,
      [key]: prev[key].filter((_, i) => i !== index),
    }));
    markDirty();
  };

  // Skills
  const handleAddSkill = (e) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    const parts = newSkill
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setFormData((prev) => ({
      ...prev,
      skills: Array.from(new Set([...prev.skills, ...parts])),
    }));
    setNewSkill("");
    markDirty();
  };

  const handleRemoveSkill = (skillToRemove) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
    markDirty();
  };

  // Preferred locations
  const handleAddPrefLocation = (e) => {
    e.preventDefault();
    if (!newPrefLocation.trim()) return;
    const parts = newPrefLocation
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setFormData((prev) => ({
      ...prev,
      preferredLocations: Array.from(new Set([...prev.preferredLocations, ...parts])),
    }));
    setNewPrefLocation("");
    markDirty();
  };

  const handleRemovePrefLocation = (loc) => {
    setFormData((prev) => ({
      ...prev,
      preferredLocations: prev.preferredLocations.filter((l) => l !== loc),
    }));
    markDirty();
  };

  // Master Resume Upload / Replace
  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid PDF file (.pdf).");
      return;
    }

    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
      setError("Resume PDF must be non-empty and under 5 MB.");
      return;
    }

    setUploadingResume(true);
    setError(null);

    const token = localStorage.getItem("resume_analyzer_token");
    const uploadBody = new FormData();
    uploadBody.append("resume", file);

    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      const res = await fetch(`${apiUrl}/resumes/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: uploadBody,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to upload resume.");

      const enrichedResume = {
        ...data.resume,
        pageCount: data.meta?.pageCount || 1,
        wordCount: data.meta?.wordCount || null,
        meta: data.meta || null,
      };

      setUploadedResumeInfo(enrichedResume);
      if (onMasterResumeUploaded) {
        onMasterResumeUploaded(enrichedResume);
      }

      // Attach resumeId & merge detected skills into profile
      setFormData((prev) => ({
        ...prev,
        resumeId: data.resume?._id || prev.resumeId,
        skills:
          data.resume?.skills?.length > 0
            ? Array.from(new Set([...prev.skills, ...data.resume.skills]))
            : prev.skills,
      }));
      setSaveSuccess(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingResume(false);
      e.target.value = "";
    }
  };

  // Save entire profile to existing database endpoint
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    const errs = validateProfileForm(formData);
    if (errs.length > 0) {
      setValidationErrors(errs);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSaving(true);
    setError(null);
    setValidationErrors([]);
    setSaveSuccess(false);

    const token = localStorage.getItem("resume_analyzer_token");
    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      const payload = {
        ...formData,
        education: formData.education.map((edu) => ({
          ...edu,
          graduationYear: edu.graduationYear ? Number(edu.graduationYear) : undefined,
        })),
      };

      const res = await fetch(`${apiUrl}/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to save profile.");

      localStorage.setItem("resume_analyzer_user", JSON.stringify(data.user));
      setFormData(normalizeUserToForm(data.user));
      if (onProfileUpdated) onProfileUpdated(data.user);

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6 text-left">
      <div className="bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-4 sm:p-6 shadow-2xl">
        {/* Top Profile Header + Save CTA */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-5 mb-5">
          <div className="flex items-center space-x-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center font-extrabold text-white text-xl shadow-lg shadow-indigo-500/20 uppercase flex-shrink-0">
              {formData.name ? formData.name.charAt(0) : "U"}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-slate-100 truncate">
                  {formData.name || "My Profile"}
                </h2>
                <span className="inline-flex items-center gap-1 text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                  <ShieldCheck className="w-3 h-3" />
                  Private
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 truncate">
                {formData.headline || "Saved data automatically syncs to Resume Builder & Resume Analysis"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="py-2.5 px-5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer flex-shrink-0"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? "Saving..." : "Save Profile"}</span>
          </button>
        </div>

        {/* Profile Completion Bar */}
        <div className="mb-6 p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-200">
              Profile Completion ({completion.completed}/{completion.total} sections)
            </span>
            <span
              className={`font-mono font-bold ${
                completion.percentage >= 80
                  ? "text-emerald-400"
                  : completion.percentage >= 50
                  ? "text-amber-400"
                  : "text-indigo-400"
              }`}
            >
              {completion.percentage}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 transition-all duration-500 rounded-full"
              style={{ width: `${completion.percentage}%` }}
            />
          </div>
          {completion.missing.length > 0 && (
            <p className="text-[11px] text-slate-400">
              Still to complete:{" "}
              <span className="text-slate-300">{completion.missing.join(", ")}</span>
            </p>
          )}
        </div>

        {/* Status Alerts */}
        {saveSuccess && (
          <div className="mb-5 p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-400" />
            <span>Profile saved securely! It is now ready to reuse in Resume Builder & Analysis.</span>
          </div>
        )}

        {validationErrors.length > 0 && (
          <div
            role="alert"
            className="mb-5 p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-200 space-y-1"
          >
            <div className="font-bold flex items-center gap-1.5 text-amber-300">
              <AlertCircle className="w-4 h-4" />
              <span>Please fix the following before saving:</span>
            </div>
            <ul className="list-disc list-inside pl-1 space-y-0.5">
              {validationErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 p-3.5 bg-rose-500/10 border border-rose-500/25 rounded-xl text-xs text-rose-300 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Master Resume Upload / Replace */}
          <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="p-2.5 bg-violet-500/10 border border-violet-500/20 rounded-xl text-violet-400 flex-shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-slate-200 truncate">
                  {uploadedResumeInfo?.fileName || "Master Resume (PDF)"}
                </h4>
                <p className="text-xs text-slate-400">
                  {uploadedResumeInfo?.skills?.length
                    ? `${uploadedResumeInfo.skills.length} skills extracted • Shared with Resume Analysis & Builder`
                    : hasMasterResume
                    ? "Master resume linked to your account • Upload a new PDF to replace"
                    : "Upload your primary resume PDF (max 5 MB) to reuse across all tools"}
                </p>
              </div>
            </div>

            <label className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 border border-slate-700 flex-shrink-0">
              {uploadingResume ? (
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
              ) : (
                <UploadCloud className="w-4 h-4 text-indigo-400" />
              )}
              <span>{uploadingResume ? "Uploading..." : hasMasterResume ? "Replace PDF" : "Upload PDF"}</span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleResumeUpload}
                className="hidden"
              />
            </label>
          </div>

          {/* 1. Personal Information */}
          <section className="space-y-3 border-t border-slate-800/80 pt-5">
            <h3 className="text-xs font-semibold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-4 h-4 text-indigo-400" />
              <span>1. Personal Information</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Professional Headline</label>
                <input
                  type="text"
                  name="headline"
                  value={formData.headline}
                  onChange={handleChange}
                  placeholder="e.g. Full Stack Engineer | React & Node.js"
                  className="w-full px-3.5 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Email (Account)</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    value={formData.email}
                    disabled
                    className="w-full pl-9 pr-3 py-2 bg-slate-950/30 border border-slate-800/70 rounded-xl text-sm text-slate-400 cursor-not-allowed"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Phone Number</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+91 98765 43210"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">Current Location</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="e.g. Bengaluru, India"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Professional Summary */}
          <section className="space-y-3 border-t border-slate-800/80 pt-5">
            <h3 className="text-xs font-semibold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>2. Professional Summary</span>
            </h3>
            <textarea
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              rows={3}
              placeholder="Write a concise 2–3 sentence summary of your skills, impact, and target roles..."
              className="w-full px-3.5 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 dark-scrollbar"
            />
          </section>

          {/* 3. Education */}
          <section className="space-y-3 border-t border-slate-800/80 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-emerald-400" />
                <span>3. Education ({formData.education.length})</span>
              </h3>
              <button
                type="button"
                onClick={() =>
                  addItem("education", {
                    institution: "",
                    degree: "",
                    fieldOfStudy: "",
                    graduationYear: new Date().getFullYear(),
                    score: "",
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {formData.education.map((edu, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2.5"
              >
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-400">Education #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeItem("education", idx)}
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                    aria-label="Delete education"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Institution / University"
                    value={edu.institution || ""}
                    onChange={(e) => updateItem("education", idx, "institution", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 sm:col-span-2 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Degree (e.g. B.Tech)"
                    value={edu.degree || ""}
                    onChange={(e) => updateItem("education", idx, "degree", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Field of Study (e.g. Computer Science)"
                    value={edu.fieldOfStudy || ""}
                    onChange={(e) => updateItem("education", idx, "fieldOfStudy", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="number"
                    placeholder="Graduation Year"
                    value={edu.graduationYear ?? ""}
                    onChange={(e) => updateItem("education", idx, "graduationYear", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="CGPA / % (optional)"
                    value={edu.score || ""}
                    onChange={(e) => updateItem("education", idx, "score", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            ))}
          </section>

          {/* 4. Technical Skills */}
          <section className="space-y-3 border-t border-slate-800/80 pt-5">
            <h3 className="text-xs font-semibold text-violet-300 uppercase tracking-wider flex items-center gap-1.5">
              <Code2 className="w-4 h-4 text-violet-400" />
              <span>4. Technical Skills ({formData.skills.length})</span>
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddSkill(e)}
                placeholder="Add skills (comma-separated, e.g. React, Node.js, Docker)"
                className="flex-1 px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 text-xs font-medium"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="hover:text-rose-400 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </section>

          {/* 5. Projects */}
          <section className="space-y-3 border-t border-slate-800/80 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-blue-300 uppercase tracking-wider flex items-center gap-1.5">
                <FolderGit2 className="w-4 h-4 text-blue-400" />
                <span>5. Projects ({formData.projects.length})</span>
              </h3>
              <button
                type="button"
                onClick={() =>
                  addItem("projects", { title: "", techStack: "", link: "", description: "" })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {formData.projects.map((proj, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2.5"
              >
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-400">Project #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeItem("projects", idx)}
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Project Title"
                  value={proj.title || ""}
                  onChange={(e) => updateItem("projects", idx, "title", e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Tech Stack (e.g. React, MongoDB)"
                    value={proj.techStack || ""}
                    onChange={(e) => updateItem("projects", idx, "techStack", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="GitHub / Live URL"
                    value={proj.link || ""}
                    onChange={(e) => updateItem("projects", idx, "link", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Project description & measurable impact (one bullet per line)..."
                  value={proj.description || ""}
                  onChange={(e) => updateItem("projects", idx, "description", e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500 dark-scrollbar"
                />
              </div>
            ))}
          </section>

          {/* 6. Work Experience & Internships */}
          <section className="space-y-3 border-t border-slate-800/80 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                <Briefcase className="w-4 h-4 text-amber-400" />
                <span>6. Work Experience & Internships ({formData.experience.length})</span>
              </h3>
              <button
                type="button"
                onClick={() =>
                  addItem("experience", {
                    role: "",
                    company: "",
                    location: "",
                    startDate: "",
                    endDate: "Present",
                    isInternship: false,
                    description: "",
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {formData.experience.map((exp, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2.5"
              >
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <label className="inline-flex items-center gap-2 text-[11px] font-bold text-slate-400 cursor-pointer">
                    <span>Entry #{idx + 1}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(exp.isInternship)}
                      onChange={(e) =>
                        updateItem("experience", idx, "isInternship", e.target.checked)
                      }
                      className="rounded border-slate-600"
                    />
                    <span className="font-normal text-amber-300">Internship</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => removeItem("experience", idx)}
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Role / Title"
                    value={exp.role || ""}
                    onChange={(e) => updateItem("experience", idx, "role", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Company"
                    value={exp.company || ""}
                    onChange={(e) => updateItem("experience", idx, "company", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Location"
                    value={exp.location || ""}
                    onChange={(e) => updateItem("experience", idx, "location", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Start"
                      value={exp.startDate || ""}
                      onChange={(e) => updateItem("experience", idx, "startDate", e.target.value)}
                      className="px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                    <input
                      type="text"
                      placeholder="End"
                      value={exp.endDate || ""}
                      onChange={(e) => updateItem("experience", idx, "endDate", e.target.value)}
                      className="px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
                <textarea
                  rows={2}
                  placeholder="Key achievements & responsibilities (one bullet per line)..."
                  value={exp.description || ""}
                  onChange={(e) => updateItem("experience", idx, "description", e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500 dark-scrollbar"
                />
              </div>
            ))}
          </section>

          {/* 7. Certifications */}
          <section className="space-y-3 border-t border-slate-800/80 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                <Award className="w-4 h-4 text-indigo-400" />
                <span>7. Certifications ({formData.certifications.length})</span>
              </h3>
              <button
                type="button"
                onClick={() =>
                  addItem("certifications", { name: "", issuer: "", year: "", link: "" })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
            {formData.certifications.map((cert, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2.5"
              >
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-400">
                    Certification #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem("certifications", idx)}
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Certification Name"
                    value={cert.name || ""}
                    onChange={(e) => updateItem("certifications", idx, "name", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 sm:col-span-2 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Issuer (e.g. AWS, Google)"
                    value={cert.issuer || ""}
                    onChange={(e) => updateItem("certifications", idx, "issuer", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Year (e.g. 2026)"
                    value={cert.year || ""}
                    onChange={(e) => updateItem("certifications", idx, "year", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Credential URL (optional)"
                    value={cert.link || ""}
                    onChange={(e) => updateItem("certifications", idx, "link", e.target.value)}
                    className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 sm:col-span-2 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            ))}
          </section>

          {/* 8. GitHub, LinkedIn & Portfolio Links */}
          <section className="space-y-3 border-t border-slate-800/80 pt-5">
            <h3 className="text-xs font-semibold text-blue-300 uppercase tracking-wider flex items-center gap-1.5">
              <Link2 className="w-4 h-4 text-blue-400" />
              <span>8. GitHub, LinkedIn & Portfolio Links</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">GitHub</label>
                <div className="relative">
                  <Code2 className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    name="github"
                    value={formData.github}
                    onChange={handleChange}
                    placeholder="github.com/username"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">LinkedIn</label>
                <div className="relative">
                  <Link2 className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    name="linkedin"
                    value={formData.linkedin}
                    onChange={handleChange}
                    placeholder="linkedin.com/in/username"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Portfolio Website</label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    name="portfolio"
                    value={formData.portfolio}
                    onChange={handleChange}
                    placeholder="yourdomain.com"
                    className="w-full pl-9 pr-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 9. Preferred Job Locations */}
          <section className="space-y-3 border-t border-slate-800/80 pt-5">
            <h3 className="text-xs font-semibold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>9. Preferred Job Locations</span>
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newPrefLocation}
                onChange={(e) => setNewPrefLocation(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddPrefLocation(e)}
                placeholder="e.g. Bengaluru, Hyderabad, Remote"
                className="flex-1 px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddPrefLocation}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {formData.preferredLocations.map((loc) => (
                <span
                  key={loc}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 text-xs font-medium"
                >
                  <span>{loc}</span>
                  <button
                    type="button"
                    onClick={() => handleRemovePrefLocation(loc)}
                    className="hover:text-rose-400 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </section>

          {/* 10. Preferred Job Type & Expected Salary */}
          <section className="space-y-3 border-t border-slate-800/80 pt-5">
            <h3 className="text-xs font-semibold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
              <IndianRupee className="w-4 h-4 text-indigo-400" />
              <span>10. Preferred Job Type & Expected Salary</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Preferred Job Type
                </label>
                <select
                  name="preferredJobType"
                  value={formData.preferredJobType}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="Any">Any</option>
                  <option value="Full-Time">Full-Time</option>
                  <option value="Internship">Internship</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Expected Salary / Stipend (INR)
                </label>
                <input
                  type="text"
                  name="expectedSalary"
                  value={formData.expectedSalary}
                  onChange={handleChange}
                  placeholder="e.g. ₹12L – ₹18L / yr or ₹40k / mo"
                  className="w-full px-3.5 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </section>

          {/* Bottom Save CTA */}
          <div className="border-t border-slate-800/80 pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span>Your profile is private and accessible only to your authenticated account.</span>
            </p>
            <button
              type="submit"
              disabled={saving}
              className="py-2.5 px-6 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? "Saving Profile..." : "Save All Changes"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
