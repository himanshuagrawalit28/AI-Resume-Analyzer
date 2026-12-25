import React, { useState } from "react";
import {
  LayoutTemplate,
  Copy,
  Check,
  Download,
  FileCheck2,
  Sparkles,
  ShieldCheck,
  Eye,
} from "lucide-react";

const TEMPLATES = [
  {
    id: "swe",
    name: "Full-Stack Software Engineer (ATS Standard)",
    recommendedFor: "Frontend, Backend & Full-Stack Developers",
    score: "99% ATS Pass Rate",
    description: "Strict single-column layout optimized for Workday, Greenhouse, Lever, and Taleo.",
    content: `# FIRSTNAME LASTNAME
City, State • (555) 123-4567 • email@domain.com • linkedin.com/in/username • github.com/username

## SUMMARY
Software Engineer with 3+ years of experience engineering scalable web applications. Proficient in React, Node.js, and TypeScript. Demonstrated track record of optimizing page load times by 45% and implementing resilient microservices.

## TECHNICAL SKILLS
- Languages: JavaScript (ES6+), TypeScript, Python, SQL, HTML5, CSS3
- Frontend: React.js, Next.js, Redux, Tailwind CSS, Vite
- Backend & DB: Node.js, Express.js, MongoDB, PostgreSQL, Redis, RESTful APIs
- DevOps & Tools: Docker, AWS (S3, EC2), Git, GitHub Actions, Jest

## PROFESSIONAL EXPERIENCE
**Software Engineer** | Tech Corp | City, State (2024 - Present)
- Architected modular React components resulting in 35% faster rendering time across 50,000 daily active users.
- Designed 12+ REST API endpoints using Node.js and Express, processing over 1M requests/month with 99.9% uptime.
- Integrated MongoDB aggregations to reduce database query latency by 40%.

**Associate Developer** | Startup Labs | City, State (2022 - 2024)
- Collaborated in an agile team of 6 engineers to build MVP dashboard with TypeScript and Tailwind CSS.
- Automated testing using Jest, increasing test coverage from 40% to 85%.

## EDUCATION
**B.S. in Computer Science** | State University (Graduated May 2022)`,
  },
  {
    id: "ai_ml",
    name: "AI & Machine Learning Specialist",
    recommendedFor: "AI Engineers, Data Scientists & ML Researchers",
    score: "98% ATS Pass Rate",
    description: "Highlights model architectures, ML pipelines, Gemini/OpenAI API integrations, and metrics.",
    content: `# FIRSTNAME LASTNAME
City, State • email@domain.com • github.com/username • kaggle.com/username

## SUMMARY
AI/ML Engineer specializing in Large Language Models (LLMs), Generative AI applications, and computer vision. Experienced in deploying fine-tuned models and building low-latency inference pipelines.

## TECHNICAL SKILLS
- Frameworks & Models: Google Gemini API, PyTorch, TensorFlow, Hugging Face, Scikit-Learn
- Languages: Python, C++, SQL, Bash
- Data & Cloud: Pandas, NumPy, Vector Databases (Pinecone/Chroma), Docker, AWS

## EXPERIENCE
**AI Solutions Engineer** | Intelligence Lab (2024 - Present)
- Engineered multimodal AI agents with the Google Gemini API, cutting document processing time by 60%.
- Built vector search retrieval pipelines achieving 94% semantic accuracy on domain benchmarks.

## EDUCATION
**B.S. in Computer Engineering & Data Science** (2023)`,
  },
  {
    id: "intern",
    name: "Early Career & Internship Tech Resume",
    recommendedFor: "College Students, Recent Grads & Career Changers",
    score: "97% ATS Pass Rate",
    description: "Prioritizes high-impact academic projects, certifications, and technical proficiencies.",
    content: `# FIRSTNAME LASTNAME
City, State • (555) 987-6543 • student@university.edu • github.com/username

## EDUCATION
**B.S. in Computer Science** | University Name (Expected Graduation: 2026)
- Relevant Coursework: Data Structures & Algorithms, Database Systems, Web Development, Cloud Computing

## TECHNICAL SKILLS
- Languages: JavaScript, Python, Java, HTML/CSS
- Frameworks & Tools: React, Node.js, Express, MongoDB, Git, Vite

## KEY PROJECTS
**AI Resume Analyzer & Job Matcher** (React, Node.js, Gemini API) | github.com/user/project
- Developed full-stack web application to parse PDF resumes and evaluate ATS compatibility score.
- Integrated Google Gemini AI to highlight skill gaps and provide actionable keyword suggestions.

**Full-Stack E-Commerce Platform** (React, Express, MongoDB)
- Built authenticated shopping cart with JWT, Stripe API payment processing, and responsive Tailwind UI.`,
  },
];

export const ResumeTemplates = () => {
  const [activeTemplate, setActiveTemplate] = useState(TEMPLATES[0]);
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = (template) => {
    navigator.clipboard.writeText(template.content);
    setCopiedId(template.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="w-full space-y-8 text-left">
      {/* Overview Card */}
      <div className="bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-6 shadow-2xl">
        <div className="flex items-center space-x-3 border-b border-slate-800/80 pb-4 mb-6">
          <div className="p-2.5 bg-violet-500/10 border border-violet-500/20 rounded-xl text-violet-400">
            <LayoutTemplate className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100 text-base">
              ATS-Optimized Resume / CV Templates
            </h3>
            <p className="text-xs text-slate-400">
              Clean markdown formats designed to pass modern ATS scanners without layout corruption
            </p>
          </div>
        </div>

        {/* Template Selector Pills */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {TEMPLATES.map((tmpl) => {
            const isSelected = activeTemplate.id === tmpl.id;
            return (
              <div
                key={tmpl.id}
                onClick={() => setActiveTemplate(tmpl)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-violet-500/10 border-violet-500/60 shadow-lg"
                    : "bg-slate-950/40 border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                    {tmpl.score}
                  </span>
                  {isSelected && <Sparkles className="w-4 h-4 text-violet-400" />}
                </div>

                <h4 className="font-bold text-sm text-slate-200 mb-1">{tmpl.name}</h4>
                <p className="text-xs text-slate-400 mb-2">{tmpl.recommendedFor}</p>
                <p className="text-[11px] text-slate-500">{tmpl.description}</p>
              </div>
            );
          })}
        </div>

        {/* Selected Template Viewer */}
        <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <div>
              <h4 className="text-sm font-semibold text-slate-200">{activeTemplate.name}</h4>
              <p className="text-xs text-slate-400">Copy template text to customize in your favorite editor</p>
            </div>

            <button
              onClick={() => handleCopy(activeTemplate)}
              className="py-1.5 px-3 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copiedId === activeTemplate.id ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Markdown Template</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl font-mono text-xs text-slate-300 overflow-x-auto whitespace-pre-wrap max-h-96 leading-relaxed">
            {activeTemplate.content}
          </pre>
        </div>
      </div>
    </div>
  );
};

