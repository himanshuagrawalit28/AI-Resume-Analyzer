import React, { useState } from "react";
import {
  Briefcase,
  GraduationCap,
  MapPin,
  Clock,
  ArrowRight,
  Sparkles,
  Search,
  CheckCircle2,
} from "lucide-react";
import { JobManager } from "./JobManager";

const CURATED_LISTINGS = [
  {
    id: "job_1",
    title: "Full-Stack Software Engineer (React / Node)",
    company: "Google Cloud Ecosystem Partner",
    type: "Full-Time",
    location: "Remote / Hybrid",
    stipend: "$95,000 - $130,000",
    tags: ["React", "Node.js", "TypeScript", "MongoDB", "REST API"],
    description: `Join our engineering team to build scalable full-stack web applications.
Responsibilities:
- Build modern responsive frontends with React, Vite, and Tailwind CSS.
- Develop robust RESTful APIs in Node.js and Express.
- Work with MongoDB database schemas and cloud deployment pipelines.
Required Skills: React, Node.js, TypeScript, MongoDB, Docker, Git.`,
  },
  {
    id: "intern_1",
    title: "AI & Machine Learning Engineering Intern",
    company: "DeepMind Collaborative Labs",
    type: "Internship",
    location: "Remote",
    stipend: "$45 / hr",
    tags: ["Python", "Gemini", "LLM", "PyTorch", "FastAPI"],
    description: `Summer Internship focused on building generative AI applications using the Google Gemini API.
Responsibilities:
- Integrate multimodal Gemini models into production microservices.
- Develop retrieval-augmented generation (RAG) pipelines.
- Evaluate prompt performance and model latency.
Required Skills: Python, Gemini, Machine Learning, Git, REST API.`,
  },
  {
    id: "job_2",
    title: "Frontend Architect & Design Systems Lead",
    company: "Vercel Ecosystem Labs",
    type: "Full-Time",
    location: "Bengaluru / Remote",
    stipend: "$110,000 - $145,000",
    tags: ["React", "Next.js", "Tailwind CSS", "Jest", "TypeScript"],
    description: `Lead frontend architecture for high-traffic customer interfaces.
Responsibilities:
- Optimize web performance, Core Web Vitals, and accessibility.
- Maintain reusable component systems in React and Tailwind CSS.
Required Skills: React, Next.js, JavaScript, TypeScript, Tailwind CSS, Jest.`,
  },
  {
    id: "intern_2",
    title: "Cloud & DevOps Engineering Intern",
    company: "CloudScale Technologies",
    type: "Internship",
    location: "Remote",
    stipend: "$38 / hr",
    tags: ["Docker", "Kubernetes", "AWS", "CI/CD", "Linux"],
    description: `Gain hands-on experience orchestrating containers, automating CI/CD pipelines, and managing cloud infrastructure on AWS.
Required Skills: Docker, AWS, Linux, GitHub Actions, Git.`,
  },
];

export const JobsAndInternships = ({ onSelectTargetJob, activeJob }) => {
  const [filter, setFilter] = useState("all"); // "all", "Full-Time", "Internship"
  const [searchTerm, setSearchTerm] = useState("");

  const filteredListings = CURATED_LISTINGS.filter((item) => {
    const matchesType = filter === "all" || item.type === filter;
    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.tags.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesType && matchesSearch;
  });

  return (
    <div className="w-full space-y-8 text-left">
      {/* Header */}
      <div className="bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-6 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4 mb-5">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-base">
                Curated Jobs & Internships Directory
              </h3>
              <p className="text-xs text-slate-400">
                Select any role to instantly benchmark your resume against its real requirements
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setFilter("all")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === "all"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              All Roles
            </button>
            <button
              onClick={() => setFilter("Internship")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === "Internship"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Internships
            </button>
            <button
              onClick={() => setFilter("Full-Time")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === "Full-Time"
                  ? "bg-indigo-600 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              Full-Time
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative mb-6">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title, company, or tech stack (e.g. React, Python, Gemini)..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* Listings Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredListings.map((item) => {
            const isSelected = activeJob?.title === item.title;
            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition-all ${
                  isSelected
                    ? "bg-blue-500/10 border-blue-500/60 shadow-lg"
                    : "bg-slate-950/40 border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                      item.type === "Internship"
                        ? "bg-amber-500/10 text-amber-300 border border-amber-500/20"
                        : "bg-blue-500/10 text-blue-300 border border-blue-500/20"
                    }`}
                  >
                    {item.type}
                  </span>
                  <span className="text-xs font-semibold text-emerald-400 font-mono">
                    {item.stipend}
                  </span>
                </div>

                <h4 className="font-bold text-sm text-slate-100">{item.title}</h4>
                <p className="text-xs text-slate-400 mb-3">{item.company}</p>

                <div className="flex items-center gap-3 text-[11px] text-slate-400 mb-3">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-500" />
                    {item.location}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1 mb-4">
                  {item.tags.map((tag, tIdx) => (
                    <span
                      key={tIdx}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <button
                  onClick={() =>
                    onSelectTargetJob({
                      title: item.title,
                      company: item.company,
                      description: item.description,
                      requiredSkills: item.tags,
                    })
                  }
                  className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? "bg-blue-500 text-white"
                      : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                  }`}
                >
                  {isSelected ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Target Role Active</span>
                    </>
                  ) : (
                    <>
                      <span>Set as Target Job & Analyze</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Job Creator & Manager */}
      <JobManager activeJob={activeJob} onJobSelected={onSelectTargetJob} />
    </div>
  );
};

