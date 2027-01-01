import React from "react";
import { Mail, Phone, MapPin, Link2 } from "lucide-react";

const SECTION_TITLES = {
  summary: "Summary",
  experience: "Experience",
  education: "Education",
  skills: "Technical Skills",
  projects: "Projects",
  certifications: "Certifications",
};

export const ResumeBuilderPreview = ({ data, template, layout = "one-column" }) => {
  const { personal, skills, experience, education, projects, certifications } = data;
  const isSerif = template?.fontStyle === "serif";
  const isMonoAccent = template?.fontStyle === "mono-accent";
  const centered = Boolean(template?.centeredHeader);

  const headingCls = `text-[11px] font-bold uppercase tracking-widest pb-1 mb-2 border-b ${template?.headingColorClass || "text-slate-900"} ${template?.borderColorClass || "border-slate-300"}`;

  const contactItems = [
    personal.location && { icon: MapPin, text: personal.location },
    personal.phone && { icon: Phone, text: personal.phone },
    personal.email && { icon: Mail, text: personal.email },
    personal.linkedin && { icon: Link2, text: personal.linkedin },
    personal.github && { icon: Link2, text: personal.github },
    personal.portfolio && { icon: Link2, text: personal.portfolio },
  ].filter(Boolean);

  const renderSection = (key) => {
    if (key === "summary" && personal.summary?.trim()) {
      return (
        <section key={key} className="mb-4">
          <h3 className={headingCls}>{SECTION_TITLES.summary}</h3>
          <p className="text-[11px] text-slate-700 leading-relaxed whitespace-pre-line">
            {personal.summary}
          </p>
        </section>
      );
    }

    if (key === "skills" && skills?.length > 0) {
      return (
        <section key={key} className="mb-4">
          <h3 className={headingCls}>{SECTION_TITLES.skills}</h3>
          <div className="flex flex-wrap gap-1.5">
            {skills.map((skill, idx) => (
              <span
                key={idx}
                className={`text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200 ${
                  isMonoAccent ? "font-mono" : "font-medium"
                }`}
              >
                {skill}
              </span>
            ))}
          </div>
        </section>
      );
    }

    if (key === "experience" && experience?.length > 0) {
      return (
        <section key={key} className="mb-4">
          <h3 className={headingCls}>{SECTION_TITLES.experience}</h3>
          <div className="space-y-3">
            {experience.map((exp) => (
              <div key={exp.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <span className="text-[11.5px] font-bold text-slate-900">
                    {exp.role || "Role Title"}
                  </span>
                  {(exp.startDate || exp.endDate) && (
                    <span className="text-[10px] text-slate-500 font-medium">
                      {[exp.startDate, exp.endDate].filter(Boolean).join(" – ")}
                    </span>
                  )}
                </div>
                <p className="text-[10.5px] italic text-slate-600 mb-1">
                  {[exp.company, exp.location].filter(Boolean).join(" | ")}
                </p>
                <ul className="list-disc list-inside space-y-0.5 text-[10.5px] text-slate-700 leading-snug">
                  {(exp.highlights || [])
                    .filter((h) => h && h.trim())
                    .map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === "projects" && projects?.length > 0) {
      return (
        <section key={key} className="mb-4">
          <h3 className={headingCls}>{SECTION_TITLES.projects}</h3>
          <div className="space-y-3">
            {projects.map((proj) => (
              <div key={proj.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <span className="text-[11.5px] font-bold text-slate-900">
                    {proj.title || "Project Title"}
                  </span>
                  {proj.link && (
                    <span className="text-[9.5px] text-slate-500 truncate max-w-[170px]">
                      {proj.link}
                    </span>
                  )}
                </div>
                {proj.techStack && (
                  <p
                    className={`text-[10px] mb-1 ${
                      isMonoAccent ? "font-mono text-violet-700" : "italic text-slate-600"
                    }`}
                  >
                    {proj.techStack}
                  </p>
                )}
                <ul className="list-disc list-inside space-y-0.5 text-[10.5px] text-slate-700 leading-snug">
                  {(proj.highlights || [])
                    .filter((h) => h && h.trim())
                    .map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === "education" && education?.length > 0) {
      return (
        <section key={key} className="mb-4">
          <h3 className={headingCls}>{SECTION_TITLES.education}</h3>
          <div className="space-y-2">
            {education.map((edu) => (
              <div key={edu.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-1">
                  <span className="text-[11px] font-bold text-slate-900">
                    {[edu.degree, edu.fieldOfStudy].filter(Boolean).join(" in ") || "Degree"}
                  </span>
                  {edu.year && <span className="text-[10px] text-slate-500">{edu.year}</span>}
                </div>
                <p className="text-[10.5px] text-slate-600">
                  {[edu.institution, edu.score].filter(Boolean).join(" • ")}
                </p>
              </div>
            ))}
          </div>
        </section>
      );
    }

    if (key === "certifications" && certifications?.length > 0) {
      return (
        <section key={key} className="mb-2">
          <h3 className={headingCls}>{SECTION_TITLES.certifications}</h3>
          <ul className="list-disc list-inside space-y-1 text-[10.5px] text-slate-700">
            {certifications.map((cert) => (
              <li key={cert.id}>
                <span className="font-semibold text-slate-900">{cert.name || "Certification"}</span>
                {cert.issuer ? ` — ${cert.issuer}` : ""}
                {cert.year ? ` (${cert.year})` : ""}
              </li>
            ))}
          </ul>
        </section>
      );
    }

    return null;
  };

  const sectionOrder = template?.sectionOrder || [
    "summary",
    "experience",
    "education",
    "skills",
    "projects",
    "certifications",
  ];

  return (
    <div
      className={`resume-preview-paper bg-white text-slate-900 rounded-xl shadow-xl border border-slate-200 overflow-hidden text-left ${
        isSerif ? "font-serif" : "font-sans"
      }`}
    >
      {/* Top Accent Strip for Modern / Fresher / Developer */}
      {template?.id !== "minimal" && (
        <div className={`h-2 w-full ${template?.accentBgClass || "bg-indigo-600"}`} />
      )}

      <div className="p-5 sm:p-6">
        {/* Resume Header */}
        <div
          className={`pb-3 mb-4 border-b-2 ${template?.borderColorClass || "border-slate-300"} ${
            centered ? "text-center" : "text-left"
          }`}
        >
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 leading-tight">
            {personal.fullName || "YOUR NAME"}
          </h2>
          {personal.headline && (
            <p className={`text-xs font-semibold mt-0.5 ${template?.headingColorClass || "text-slate-700"}`}>
              {personal.headline}
            </p>
          )}
          {contactItems.length > 0 && (
            <div
              className={`flex flex-wrap gap-x-3 gap-y-1 mt-2 text-[10px] text-slate-600 ${
                centered ? "justify-center" : "justify-start"
              }`}
            >
              {contactItems.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <span key={idx} className="inline-flex items-center gap-1">
                    <Icon className="w-2.5 h-2.5 opacity-70" />
                    <span>{item.text}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Body: 1-Column or 2-Column */}
        {layout === "two-column" ? (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
            <div className="sm:col-span-4 sm:border-r sm:border-slate-200 sm:pr-4">
              {["skills", "education", "certifications"].map(renderSection)}
            </div>
            <div className="sm:col-span-8">
              {["summary", "experience", "projects"].map(renderSection)}
            </div>
          </div>
        ) : (
          <div>{sectionOrder.map(renderSection)}</div>
        )}
      </div>
    </div>
  );
};
