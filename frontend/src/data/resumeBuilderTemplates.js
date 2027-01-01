/**
 * ATS-friendly Resume Builder Templates
 * Note: No unsupported ATS pass-rate percentages are claimed here.
 * Templates use clean typography, standard headings, and machine-readable text.
 */

export const BUILDER_TEMPLATES = [
  {
    id: "modern",
    name: "Modern",
    badge: "Clean Accent",
    recommendedFor: "Product, Tech & Design-Minded Roles",
    description:
      "Balanced modern hierarchy with a subtle indigo accent header rule and crisp section dividers.",
    accentHex: "#4f46e5",
    accentRgb: [79, 70, 229],
    accentBgClass: "bg-indigo-600",
    headingColorClass: "text-indigo-700",
    borderColorClass: "border-indigo-500",
    fontStyle: "sans",
    sectionOrder: ["summary", "experience", "projects", "skills", "education", "certifications"],
  },
  {
    id: "minimal",
    name: "Minimal",
    badge: "Monochrome Safe",
    recommendedFor: "Any Role & Strict ATS Systems",
    description:
      "Distraction-free monochrome layout focused purely on readability, whitespace, and clear headings.",
    accentHex: "#1e293b",
    accentRgb: [30, 41, 59],
    accentBgClass: "bg-slate-800",
    headingColorClass: "text-slate-900",
    borderColorClass: "border-slate-300",
    fontStyle: "sans",
    sectionOrder: ["summary", "skills", "experience", "projects", "education", "certifications"],
  },
  {
    id: "professional",
    name: "Professional",
    badge: "Corporate Classic",
    recommendedFor: "Enterprise, Consulting & Management",
    description:
      "Traditional executive styling with centered header, dark navy rules, and structured career timeline.",
    accentHex: "#1e3a5f",
    accentRgb: [30, 58, 95],
    accentBgClass: "bg-[#1e3a5f]",
    headingColorClass: "text-[#1e3a5f]",
    borderColorClass: "border-[#1e3a5f]",
    fontStyle: "serif",
    centeredHeader: true,
    sectionOrder: ["summary", "experience", "education", "skills", "projects", "certifications"],
  },
  {
    id: "fresher",
    name: "Fresher",
    badge: "Education First",
    recommendedFor: "Students, Interns & Recent Graduates",
    description:
      "Prioritizes Education, Technical Skills, Academic Projects, and Certifications ahead of work history.",
    accentHex: "#0f766e",
    accentRgb: [15, 118, 110],
    accentBgClass: "bg-teal-700",
    headingColorClass: "text-teal-700",
    borderColorClass: "border-teal-600",
    fontStyle: "sans",
    sectionOrder: ["summary", "education", "skills", "projects", "certifications", "experience"],
  },
  {
    id: "developer",
    name: "Software Developer",
    badge: "Tech & Projects",
    recommendedFor: "Full-Stack, Backend, Frontend & AI Engineers",
    description:
      "Highlights technical stack, shipped engineering projects, and measurable system metrics right up front.",
    accentHex: "#6d28d9",
    accentRgb: [109, 40, 217],
    accentBgClass: "bg-violet-700",
    headingColorClass: "text-violet-700",
    borderColorClass: "border-violet-600",
    fontStyle: "mono-accent",
    sectionOrder: ["summary", "skills", "projects", "experience", "education", "certifications"],
  },
];

export const DEFAULT_RESUME_DATA = {
  personal: {
    fullName: "Aarav Sharma",
    headline: "Full-Stack Software Engineer",
    email: "aarav.sharma@example.com",
    phone: "+91 98765 43210",
    location: "Bengaluru, India",
    linkedin: "linkedin.com/in/aarav-sharma",
    github: "github.com/aarav-sharma",
    portfolio: "aaravsharma.dev",
    summary:
      "Full-Stack Software Engineer experienced in designing responsive React interfaces, scalable Node.js APIs, and MongoDB-backed systems. Focused on performance optimization, clean architecture, and reliable deployments.",
  },
  skills: [
    "JavaScript",
    "TypeScript",
    "React",
    "Node.js",
    "Express.js",
    "MongoDB",
    "Tailwind CSS",
    "REST API",
    "Docker",
    "Git",
  ],
  experience: [
    {
      id: "exp_1",
      role: "Software Engineer",
      company: "Example Tech Solutions",
      location: "Bengaluru, India",
      startDate: "2024",
      endDate: "Present",
      highlights: [
        "Built modular React dashboards serving 40,000+ monthly active users with 35% faster initial render times.",
        "Developed 10+ RESTful API endpoints using Node.js and Express with JWT authentication and request validation.",
        "Optimized MongoDB aggregation queries, cutting average p95 API latency from 420ms to 190ms.",
      ],
    },
  ],
  education: [
    {
      id: "edu_1",
      degree: "B.Tech",
      fieldOfStudy: "Computer Science & Engineering",
      institution: "Sample Institute of Technology",
      year: "2024",
      score: "8.6 CGPA",
    },
  ],
  projects: [
    {
      id: "proj_1",
      title: "AI Resume Analyzer & Job Matcher",
      techStack: "React, Node.js, Express, MongoDB, Gemini API",
      link: "github.com/aarav-sharma/ai-resume-analyzer",
      highlights: [
        "Implemented PDF resume parsing with automated skill detection and ATS formatting checks.",
        "Integrated Google Gemini API with caching and fallback logic to deliver match analysis in under 2 seconds.",
      ],
    },
  ],
  certifications: [
    {
      id: "cert_1",
      name: "AWS Certified Cloud Practitioner",
      issuer: "Amazon Web Services",
      year: "2025",
      link: "",
    },
  ],
};

/**
 * Populate builder fields from saved user profile and active uploaded resume (when available).
 */
export const buildResumeDataFromProfile = (currentUser = null, activeResume = null) => {
  if (!currentUser && !activeResume) {
    return structuredClone(DEFAULT_RESUME_DATA);
  }

  const base = structuredClone(DEFAULT_RESUME_DATA);

  if (currentUser) {
    base.personal = {
      fullName: currentUser.name || base.personal.fullName,
      headline: currentUser.headline || base.personal.headline,
      email: currentUser.email || base.personal.email,
      phone: currentUser.phone || "",
      location: currentUser.location || "",
      linkedin: currentUser.linkedin || "",
      github: currentUser.github || "",
      portfolio: currentUser.portfolio || "",
      summary: currentUser.bio || base.personal.summary,
    };

    if (Array.isArray(currentUser.education) && currentUser.education.length > 0) {
      base.education = currentUser.education.map((edu, idx) => ({
        id: `edu_profile_${idx}_${Date.now()}`,
        degree: edu.degree || "",
        fieldOfStudy: edu.fieldOfStudy || "",
        institution: edu.institution || "",
        year: edu.graduationYear ? String(edu.graduationYear) : edu.year || "",
        score: edu.score || "",
      }));
    }

    if (Array.isArray(currentUser.projects) && currentUser.projects.length > 0) {
      base.projects = currentUser.projects.map((proj, idx) => ({
        id: `proj_profile_${idx}_${Date.now()}`,
        title: proj.title || "",
        techStack: proj.techStack || "",
        link: proj.link || "",
        highlights: String(proj.description || "")
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
      }));
    }

    if (Array.isArray(currentUser.experience) && currentUser.experience.length > 0) {
      base.experience = currentUser.experience.map((exp, idx) => ({
        id: `exp_profile_${idx}_${Date.now()}`,
        role: exp.role || "",
        company: exp.company || "",
        location: exp.location || "",
        startDate: exp.startDate || "",
        endDate: exp.endDate || "",
        highlights: String(exp.description || "")
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
      }));
    }

    if (Array.isArray(currentUser.certifications) && currentUser.certifications.length > 0) {
      base.certifications = currentUser.certifications.map((cert, idx) => ({
        id: `cert_profile_${idx}_${Date.now()}`,
        name: cert.name || "",
        issuer: cert.issuer || "",
        year: cert.year || "",
        link: cert.link || "",
      }));
    }
  }

  const mergedSkills = Array.from(
    new Set([
      ...(Array.isArray(currentUser?.skills) ? currentUser.skills : []),
      ...(Array.isArray(activeResume?.skills) ? activeResume.skills : []),
    ].filter(Boolean))
  );

  if (mergedSkills.length > 0) {
    base.skills = mergedSkills;
  }

  return base;
};
