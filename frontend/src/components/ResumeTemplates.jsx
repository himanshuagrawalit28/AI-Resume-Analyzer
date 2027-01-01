import React, { useState, useMemo, useEffect } from "react";
import {
  LayoutTemplate,
  Copy,
  Check,
  Download,
  Sparkles,
  User,
  Briefcase,
  GraduationCap,
  Code2,
  FolderGit2,
  Award,
  Plus,
  Trash2,
  Columns2,
  Rows3,
  Eye,
  Pencil,
  FileText,
  FileCode2,
  RefreshCw,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  BUILDER_TEMPLATES,
  DEFAULT_RESUME_DATA,
  buildResumeDataFromProfile,
} from "../data/resumeBuilderTemplates";
import {
  generateResumeMarkdown,
  exportResumeToPdf,
  exportResumeToDocx,
} from "../utils/resumeExport";
import { ResumeBuilderPreview } from "./ResumeBuilderPreview";

const EDITOR_TABS = [
  { id: "personal", label: "Personal", icon: User },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "skills", label: "Skills", icon: Code2 },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "certifications", label: "Certifications", icon: Award },
];

const TemplateMiniPreview = ({ template, layout }) => {
  return (
    <div className="w-full h-24 rounded-lg bg-white border border-slate-200 overflow-hidden shadow-sm mb-3 flex flex-col">
      {template.id !== "minimal" && (
        <div className={`h-1.5 w-full ${template.accentBgClass}`} />
      )}
      <div className="p-2 flex-1 flex flex-col gap-1.5">
        <div className={template.centeredHeader ? "flex flex-col items-center" : ""}>
          <div className="h-2 w-16 bg-slate-800 rounded-sm" />
          <div className={`h-1 w-10 mt-0.5 rounded-sm ${template.accentBgClass} opacity-70`} />
        </div>
        <div className={`border-b ${template.borderColorClass} opacity-50`} />
        {layout === "two-column" ? (
          <div className="grid grid-cols-12 gap-1.5 flex-1">
            <div className="col-span-4 space-y-1 border-r border-slate-200 pr-1">
              <div className="h-1 w-full bg-slate-300 rounded-sm" />
              <div className="h-1 w-4/5 bg-slate-200 rounded-sm" />
              <div className="h-1 w-full bg-slate-300 rounded-sm mt-1" />
              <div className="h-1 w-3/4 bg-slate-200 rounded-sm" />
            </div>
            <div className="col-span-8 space-y-1">
              <div className="h-1 w-full bg-slate-300 rounded-sm" />
              <div className="h-1 w-5/6 bg-slate-200 rounded-sm" />
              <div className="h-1 w-full bg-slate-300 rounded-sm mt-1" />
              <div className="h-1 w-4/5 bg-slate-200 rounded-sm" />
            </div>
          </div>
        ) : (
          <div className="space-y-1 flex-1">
            <div className="h-1 w-1/3 bg-slate-400 rounded-sm" />
            <div className="h-1 w-full bg-slate-200 rounded-sm" />
            <div className="h-1 w-11/12 bg-slate-200 rounded-sm" />
            <div className="h-1 w-1/4 bg-slate-400 rounded-sm mt-1" />
            <div className="h-1 w-4/5 bg-slate-200 rounded-sm" />
          </div>
        )}
      </div>
    </div>
  );
};

export const ResumeTemplates = ({ currentUser = null, activeResume = null }) => {
  const [selectedTemplateId, setSelectedTemplateId] = useState(BUILDER_TEMPLATES[0].id);
  const [layout, setLayout] = useState("one-column"); // "one-column" | "two-column"
  const [editorTab, setEditorTab] = useState("personal");
  const [mobileView, setMobileView] = useState("edit"); // "edit" | "preview"
  const [showMarkdown, setShowMarkdown] = useState(false);

  const [resumeData, setResumeData] = useState(() =>
    buildResumeDataFromProfile(currentUser, activeResume)
  );
  const [newSkill, setNewSkill] = useState("");
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);
  const [exportStatus, setExportStatus] = useState(null);
  const [exportingDocx, setExportingDocx] = useState(false);

  // Sync profile fields automatically if user updates profile or uploads a resume
  useEffect(() => {
    if (currentUser || activeResume) {
      setResumeData((prev) => {
        const fromProfile = buildResumeDataFromProfile(currentUser, activeResume);
        return {
          ...prev,
          personal: {
            ...prev.personal,
            fullName: prev.personal.fullName === DEFAULT_RESUME_DATA.personal.fullName
              ? fromProfile.personal.fullName
              : prev.personal.fullName,
            email: prev.personal.email === DEFAULT_RESUME_DATA.personal.email
              ? fromProfile.personal.email
              : prev.personal.email,
            phone: prev.personal.phone || fromProfile.personal.phone,
            location: prev.personal.location || fromProfile.personal.location,
            headline: prev.personal.headline === DEFAULT_RESUME_DATA.personal.headline
              ? fromProfile.personal.headline
              : prev.personal.headline,
            linkedin: prev.personal.linkedin === DEFAULT_RESUME_DATA.personal.linkedin
              ? fromProfile.personal.linkedin
              : prev.personal.linkedin,
            github: prev.personal.github === DEFAULT_RESUME_DATA.personal.github
              ? fromProfile.personal.github
              : prev.personal.github,
            portfolio: prev.personal.portfolio === DEFAULT_RESUME_DATA.personal.portfolio
              ? fromProfile.personal.portfolio
              : prev.personal.portfolio,
            summary: prev.personal.summary === DEFAULT_RESUME_DATA.personal.summary
              ? fromProfile.personal.summary
              : prev.personal.summary,
          },
          skills: prev.skills.length > 0 ? prev.skills : fromProfile.skills,
        };
      });
    }
  }, [currentUser, activeResume]);

  const activeTemplate = useMemo(
    () => BUILDER_TEMPLATES.find((t) => t.id === selectedTemplateId) || BUILDER_TEMPLATES[0],
    [selectedTemplateId]
  );

  const markdownContent = useMemo(
    () => generateResumeMarkdown(resumeData, activeTemplate),
    [resumeData, activeTemplate]
  );

  const flashStatus = (msg) => {
    setExportStatus(msg);
    setTimeout(() => setExportStatus(null), 3000);
  };

  // --- Handlers ---
  const updatePersonal = (field, value) => {
    setResumeData((prev) => ({
      ...prev,
      personal: { ...prev.personal, [field]: value },
    }));
  };

  const handleLoadFromProfile = () => {
    setResumeData(buildResumeDataFromProfile(currentUser, activeResume));
    flashStatus("Loaded details from your saved profile!");
  };

  const handleResetSample = () => {
    setResumeData(structuredClone(DEFAULT_RESUME_DATA));
    flashStatus("Reset to sample resume content.");
  };

  // Skills
  const handleAddSkill = (e) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    const parts = newSkill
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setResumeData((prev) => ({
      ...prev,
      skills: Array.from(new Set([...prev.skills, ...parts])),
    }));
    setNewSkill("");
  };

  const handleRemoveSkill = (skillToRemove) => {
    setResumeData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skillToRemove),
    }));
  };

  // Experience
  const addExperience = () => {
    setResumeData((prev) => ({
      ...prev,
      experience: [
        ...prev.experience,
        {
          id: `exp_${Date.now()}`,
          role: "",
          company: "",
          location: "",
          startDate: "",
          endDate: "Present",
          highlights: [""],
        },
      ],
    }));
  };

  const updateExperience = (id, field, value) => {
    setResumeData((prev) => ({
      ...prev,
      experience: prev.experience.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeExperience = (id) => {
    setResumeData((prev) => ({
      ...prev,
      experience: prev.experience.filter((item) => item.id !== id),
    }));
  };

  // Education
  const addEducation = () => {
    setResumeData((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        {
          id: `edu_${Date.now()}`,
          degree: "",
          fieldOfStudy: "",
          institution: "",
          year: "",
          score: "",
        },
      ],
    }));
  };

  const updateEducation = (id, field, value) => {
    setResumeData((prev) => ({
      ...prev,
      education: prev.education.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeEducation = (id) => {
    setResumeData((prev) => ({
      ...prev,
      education: prev.education.filter((item) => item.id !== id),
    }));
  };

  // Projects
  const addProject = () => {
    setResumeData((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          id: `proj_${Date.now()}`,
          title: "",
          techStack: "",
          link: "",
          highlights: [""],
        },
      ],
    }));
  };

  const updateProject = (id, field, value) => {
    setResumeData((prev) => ({
      ...prev,
      projects: prev.projects.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeProject = (id) => {
    setResumeData((prev) => ({
      ...prev,
      projects: prev.projects.filter((item) => item.id !== id),
    }));
  };

  // Certifications
  const addCertification = () => {
    setResumeData((prev) => ({
      ...prev,
      certifications: [
        ...prev.certifications,
        {
          id: `cert_${Date.now()}`,
          name: "",
          issuer: "",
          year: "",
          link: "",
        },
      ],
    }));
  };

  const updateCertification = (id, field, value) => {
    setResumeData((prev) => ({
      ...prev,
      certifications: prev.certifications.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeCertification = (id) => {
    setResumeData((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((item) => item.id !== id),
    }));
  };

  // Exports
  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(markdownContent);
    setCopiedMarkdown(true);
    setTimeout(() => setCopiedMarkdown(false), 2200);
  };

  const handleExportPdf = () => {
    const name = exportResumeToPdf(resumeData, activeTemplate, layout);
    flashStatus(`Downloaded ${name}`);
  };

  const handleExportDocx = async () => {
    setExportingDocx(true);
    try {
      const name = await exportResumeToDocx(resumeData, activeTemplate, layout);
      flashStatus(`Downloaded ${name}`);
    } catch (err) {
      flashStatus(`DOCX export failed: ${err.message}`);
    } finally {
      setExportingDocx(false);
    }
  };

  return (
    <div className="w-full space-y-6 text-left">
      {/* Top Card: Template Selection & Controls */}
      <div className="bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-4 sm:p-6 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800/80 pb-4 mb-5">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-violet-500/10 border border-violet-500/20 rounded-xl text-violet-400 flex-shrink-0">
              <LayoutTemplate className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-base">
                ATS-Friendly Resume Builder & Templates
              </h3>
              <p className="text-xs text-slate-400">
                Choose a template, customize your sections with live preview, and export selectable PDF or DOCX files
              </p>
            </div>
          </div>

          {/* Global Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Layout Switcher */}
            <div className="inline-flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setLayout("one-column")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  layout === "one-column"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Rows3 className="w-3.5 h-3.5" />
                <span>1-Col</span>
              </button>
              <button
                type="button"
                onClick={() => setLayout("two-column")}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  layout === "two-column"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>2-Col</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-lg shadow-indigo-500/20 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportDocx}
              disabled={exportingDocx}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 cursor-pointer disabled:opacity-50"
            >
              {exportingDocx ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5 text-blue-400" />
              )}
              <span>Export DOCX</span>
            </button>
          </div>
        </div>

        {exportStatus && (
          <div className="mb-4 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{exportStatus}</span>
          </div>
        )}

        {/* 5 Professional Template Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {BUILDER_TEMPLATES.map((tmpl) => {
            const isSelected = selectedTemplateId === tmpl.id;
            return (
              <button
                type="button"
                key={tmpl.id}
                onClick={() => setSelectedTemplateId(tmpl.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  isSelected
                    ? "bg-violet-500/15 border-violet-500/70 shadow-lg ring-1 ring-violet-500/40"
                    : "bg-slate-950/40 border-slate-800 hover:border-slate-600"
                }`}
              >
                <TemplateMiniPreview template={tmpl} layout={layout} />
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="font-bold text-xs text-slate-100">{tmpl.name}</span>
                  {isSelected && <Sparkles className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />}
                </div>
                <span className="inline-block text-[9.5px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 mb-1.5">
                  {tmpl.badge}
                </span>
                <p className="text-[10.5px] text-slate-400 leading-snug">{tmpl.recommendedFor}</p>
              </button>
            );
          })}
        </div>

        {/* Utility row: Profile Sync + Reset + Raw Markdown toggle */}
        <div className="mt-4 pt-4 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {(currentUser || activeResume) && (
              <button
                type="button"
                onClick={handleLoadFromProfile}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 font-semibold cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
                <span>Sync from My Profile</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleResetSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Sample</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium cursor-pointer"
            >
              {copiedMarkdown ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied Markdown!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowMarkdown((s) => !s)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 font-medium cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" />
              <span>Raw Markdown</span>
              {showMarkdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Preserved Raw Markdown Template Viewer */}
        {showMarkdown && (
          <pre className="mt-4 p-4 bg-slate-950/90 border border-slate-800 rounded-xl font-mono text-xs text-slate-300 overflow-x-auto whitespace-pre-wrap max-h-64 dark-scrollbar leading-relaxed">
            {markdownContent}
          </pre>
        )}
      </div>

      {/* Mobile Edit / Preview Switcher */}
      <div className="flex xl:hidden bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs">
        <button
          type="button"
          onClick={() => setMobileView("edit")}
          className={`flex-1 py-2 rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            mobileView === "edit" ? "bg-indigo-600 text-white" : "text-slate-400"
          }`}
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>Edit Sections</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileView("preview")}
          className={`flex-1 py-2 rounded-lg font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
            mobileView === "preview" ? "bg-indigo-600 text-white" : "text-slate-400"
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Live Preview</span>
        </button>
      </div>

      {/* Split Workspace: Editor + Live Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Editor Column */}
        <div
          className={`xl:col-span-6 bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-4 sm:p-5 shadow-2xl ${
            mobileView === "preview" ? "hidden xl:block" : "block"
          }`}
        >
          {/* Section Tabs */}
          <div className="flex flex-wrap gap-1.5 pb-4 mb-4 border-b border-slate-800/80">
            {EDITOR_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = editorTab === tab.id;
              return (
                <button
                  type="button"
                  key={tab.id}
                  onClick={() => setEditorTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-violet-600 text-white"
                      : "bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Editor Fields */}
          <div className="space-y-4 max-h-[680px] overflow-y-auto dark-scrollbar pr-1">
            {editorTab === "personal" && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={resumeData.personal.fullName}
                      onChange={(e) => updatePersonal("fullName", e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Headline / Role</label>
                    <input
                      type="text"
                      value={resumeData.personal.headline}
                      onChange={(e) => updatePersonal("headline", e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
                    <input
                      type="email"
                      value={resumeData.personal.email}
                      onChange={(e) => updatePersonal("email", e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Phone</label>
                    <input
                      type="text"
                      value={resumeData.personal.phone}
                      onChange={(e) => updatePersonal("phone", e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Location</label>
                  <input
                    type="text"
                    value={resumeData.personal.location}
                    onChange={(e) => updatePersonal("location", e.target.value)}
                    placeholder="Bengaluru, India"
                    className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">LinkedIn</label>
                    <input
                      type="text"
                      value={resumeData.personal.linkedin}
                      onChange={(e) => updatePersonal("linkedin", e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">GitHub</label>
                    <input
                      type="text"
                      value={resumeData.personal.github}
                      onChange={(e) => updatePersonal("github", e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Portfolio</label>
                    <input
                      type="text"
                      value={resumeData.personal.portfolio}
                      onChange={(e) => updatePersonal("portfolio", e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Professional Summary
                  </label>
                  <textarea
                    rows={4}
                    value={resumeData.personal.summary}
                    onChange={(e) => updatePersonal("summary", e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 focus:outline-none focus:border-indigo-500 dark-scrollbar leading-relaxed"
                  />
                </div>
              </div>
            )}

            {editorTab === "experience" && (
              <div className="space-y-4">
                {resumeData.experience.map((exp, idx) => (
                  <div
                    key={exp.id}
                    className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-indigo-400">
                        Experience #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeExperience(exp.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                        title="Remove experience"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Job Title / Role"
                        value={exp.role}
                        onChange={(e) => updateExperience(exp.id, "role", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                      <input
                        type="text"
                        placeholder="Company"
                        value={exp.company}
                        onChange={(e) => updateExperience(exp.id, "company", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                      <input
                        type="text"
                        placeholder="Location"
                        value={exp.location}
                        onChange={(e) => updateExperience(exp.id, "location", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Start"
                          value={exp.startDate}
                          onChange={(e) => updateExperience(exp.id, "startDate", e.target.value)}
                          className="px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                        <input
                          type="text"
                          placeholder="End"
                          value={exp.endDate}
                          onChange={(e) => updateExperience(exp.id, "endDate", e.target.value)}
                          className="px-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-slate-500 mb-1">
                        Bullet Points (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={(exp.highlights || []).join("\n")}
                        onChange={(e) =>
                          updateExperience(exp.id, "highlights", e.target.value.split("\n"))
                        }
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500 dark-scrollbar"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addExperience}
                  className="w-full py-2 rounded-xl border border-dashed border-slate-700 hover:border-indigo-500 text-xs font-semibold text-slate-300 hover:text-indigo-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Experience</span>
                </button>
              </div>
            )}

            {editorTab === "education" && (
              <div className="space-y-4">
                {resumeData.education.map((edu, idx) => (
                  <div
                    key={edu.id}
                    className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-indigo-400">
                        Education #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeEducation(edu.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Degree (e.g. B.Tech)"
                        value={edu.degree}
                        onChange={(e) => updateEducation(edu.id, "degree", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                      <input
                        type="text"
                        placeholder="Field of Study"
                        value={edu.fieldOfStudy}
                        onChange={(e) => updateEducation(edu.id, "fieldOfStudy", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                      <input
                        type="text"
                        placeholder="University / College"
                        value={edu.institution}
                        onChange={(e) => updateEducation(edu.id, "institution", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500 sm:col-span-2"
                      />
                      <input
                        type="text"
                        placeholder="Year (e.g. 2025)"
                        value={edu.year}
                        onChange={(e) => updateEducation(edu.id, "year", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                      <input
                        type="text"
                        placeholder="CGPA / Percentage (optional)"
                        value={edu.score}
                        onChange={(e) => updateEducation(edu.id, "score", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addEducation}
                  className="w-full py-2 rounded-xl border border-dashed border-slate-700 hover:border-indigo-500 text-xs font-semibold text-slate-300 hover:text-indigo-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Education</span>
                </button>
              </div>
            )}

            {editorTab === "skills" && (
              <div className="space-y-4">
                <form onSubmit={handleAddSkill} className="flex gap-2">
                  <input
                    type="text"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    placeholder="Add skills (comma-separated, e.g. React, Python, Docker)"
                    className="flex-1 px-3 py-2 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>

                <div className="flex flex-wrap gap-2">
                  {resumeData.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 text-xs font-medium"
                    >
                      <span>{skill}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="text-indigo-400 hover:text-rose-400 cursor-pointer"
                        aria-label={`Remove ${skill}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  {resumeData.skills.length === 0 && (
                    <p className="text-xs text-slate-500 italic">No skills added yet.</p>
                  )}
                </div>
              </div>
            )}

            {editorTab === "projects" && (
              <div className="space-y-4">
                {resumeData.projects.map((proj, idx) => (
                  <div
                    key={proj.id}
                    className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-indigo-400">
                        Project #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeProject(proj.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Project Title"
                      value={proj.title}
                      onChange={(e) => updateProject(proj.id, "title", e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Tech Stack (e.g. React, Node.js)"
                        value={proj.techStack}
                        onChange={(e) => updateProject(proj.id, "techStack", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                      <input
                        type="text"
                        placeholder="GitHub / Live Link"
                        value={proj.link}
                        onChange={(e) => updateProject(proj.id, "link", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-slate-500 mb-1">
                        Key Achievements (one per line)
                      </label>
                      <textarea
                        rows={3}
                        value={(proj.highlights || []).join("\n")}
                        onChange={(e) =>
                          updateProject(proj.id, "highlights", e.target.value.split("\n"))
                        }
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500 dark-scrollbar"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addProject}
                  className="w-full py-2 rounded-xl border border-dashed border-slate-700 hover:border-indigo-500 text-xs font-semibold text-slate-300 hover:text-indigo-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Project</span>
                </button>
              </div>
            )}

            {editorTab === "certifications" && (
              <div className="space-y-4">
                {resumeData.certifications.map((cert, idx) => (
                  <div
                    key={cert.id}
                    className="p-3.5 rounded-xl bg-slate-950/50 border border-slate-800 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-indigo-400">
                        Certification #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCertification(cert.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Certification Name"
                      value={cert.name}
                      onChange={(e) => updateCertification(cert.id, "name", e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Issuing Organization"
                        value={cert.issuer}
                        onChange={(e) => updateCertification(cert.id, "issuer", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                      <input
                        type="text"
                        placeholder="Year"
                        value={cert.year}
                        onChange={(e) => updateCertification(cert.id, "year", e.target.value)}
                        className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addCertification}
                  className="w-full py-2 rounded-xl border border-dashed border-slate-700 hover:border-indigo-500 text-xs font-semibold text-slate-300 hover:text-indigo-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Certification</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Live Preview Column */}
        <div
          className={`xl:col-span-6 space-y-3 ${
            mobileView === "edit" ? "hidden xl:block" : "block"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Eye className="w-3.5 h-3.5 text-indigo-400" />
              <span>
                Live Preview — {activeTemplate.name} ({layout === "two-column" ? "2-Column" : "1-Column"})
              </span>
            </span>
            <span className="text-[11px] text-slate-500">ATS-friendly selectable text</span>
          </div>

          <ResumeBuilderPreview
            data={resumeData}
            template={activeTemplate}
            layout={layout}
          />
        </div>
      </div>
    </div>
  );
};
