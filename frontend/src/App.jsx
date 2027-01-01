import React, { useState, useEffect } from "react";
import { AuthSection } from "./components/AuthSection";
import { Sidebar } from "./components/Sidebar";
import { AnalysisDashboard } from "./components/AnalysisDashboard";
import { AnalysisResultsPage } from "./components/AnalysisResultsPage";
import { JobsAndInternships } from "./components/JobsAndInternships";
import { ResumeTemplates } from "./components/ResumeTemplates";
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";
import { UserProfile } from "./components/UserProfile";
import {
  FileText,
  LogOut,
  Lock,
  Menu,
  Sun,
  Moon,
} from "lucide-react";

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem("resume_analyzer_user");
    const token = localStorage.getItem("resume_analyzer_token");
    if (saved && token) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const validTabs = ["analysis", "results", "jobs", "templates", "analytics", "profile"];
  const getTabFromHash = () => {
    const hash = window.location.hash.replace(/^#\/?/, "").trim();
    return validTabs.includes(hash) ? hash : "analysis";
  };

  const [activeResume, setActiveResume] = useState(null);
  const [activeJob, setActiveJob] = useState(null);
  const [latestAnalysis, setLatestAnalysis] = useState(null);
  const [activeTab, setActiveTab] = useState(getTabFromHash); // "analysis" | "results" | "jobs" | "templates" | "analytics" | "profile"
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("resume_analyzer_theme");
    return saved === "light" ? "light" : "dark";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("resume_analyzer_theme", theme);
  }, [theme]);

  const navigateToTab = (tab) => {
    setActiveTab(tab);
    setIsSidebarOpen(false);
    const targetHash = `#/${tab}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const handleHashChange = () => {
      setActiveTab(getTabFromHash());
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("resume_analyzer_token");
    localStorage.removeItem("resume_analyzer_user");
    setCurrentUser(null);
    setActiveResume(null);
    setActiveJob(null);
    setLatestAnalysis(null);
    setActiveTab("analysis");
    setIsSidebarOpen(false);
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  };

  const headerNavItems = [
    { id: "analysis", label: "Resume Analysis" },
    { id: "jobs", label: "Jobs & Internships" },
    { id: "templates", label: "CV Templates" },
    { id: "analytics", label: "Analytics" },
    { id: "profile", label: "My Profile" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 flex flex-col justify-between">
      {/* Sliding Dashboard Drawer Sidebar (shown only after sign in) */}
      {currentUser && (
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          activeTab={activeTab}
          onSelectTab={navigateToTab}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 backdrop-blur-md sticky top-0 z-40 bg-slate-950/70">
        <div className="w-full px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Sidebar Icon + App Name */}
          <div className="flex items-center space-x-3 flex-shrink-0">
            {currentUser && (
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors cursor-pointer flex items-center justify-center"
                title="Open Sidebar"
                aria-label="Open Sidebar"
              >
                <Menu className="w-5 h-5 text-indigo-400" />
              </button>
            )}

            <button
              onClick={() => currentUser && navigateToTab("analysis")}
              className={`flex items-center space-x-2.5 ${currentUser ? "cursor-pointer" : "cursor-default"}`}
            >
              <div className="p-2 bg-gradient-to-tr from-indigo-600 to-violet-500 rounded-xl shadow-lg shadow-indigo-500/20 text-white">
                <FileText className="w-5 h-5" />
              </div>
              <span className="font-bold text-base tracking-tight bg-gradient-to-r from-white via-slate-200 to-indigo-300 bg-clip-text text-transparent">
                AI Resume Analyzer
              </span>
            </button>
          </div>

          {/* Center: Dashboard Menu Options (shown only after sign in) */}
          {currentUser && (
            <nav className="hidden lg:flex items-center space-x-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs">
              {headerNavItems.map((item) => {
                const isActive =
                  activeTab === item.id ||
                  (item.id === "analysis" && activeTab === "results");
                return (
                  <button
                    key={item.id}
                    onClick={() => navigateToTab(item.id)}
                    className={`px-3.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${isActive
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
                      }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Right: Day/Night Slide Switch + Sign Out */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {/* Day / Night Mode Slide Button (Sun & Moon icons only) */}
            <button
              type="button"
              role="switch"
              aria-checked={theme === "light"}
              aria-label={theme === "light" ? "Switch to night mode" : "Switch to day mode"}
              title={theme === "light" ? "Switch to night mode" : "Switch to day mode"}
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              className={`relative inline-flex items-center h-8 w-14 rounded-full border transition-colors duration-300 cursor-pointer flex-shrink-0 ${theme === "light"
                  ? "bg-amber-100 border-amber-300"
                  : "bg-slate-800 border-slate-700"
                }`}
            >
              <span className="flex items-center justify-between w-full px-[7px] pointer-events-none">
                <Sun
                  className={`w-3.5 h-3.5 transition-opacity duration-200 ${theme === "light" ? "opacity-0" : "text-amber-400/70 opacity-100"
                    }`}
                />
                <Moon
                  className={`w-3.5 h-3.5 transition-opacity duration-200 ${theme === "dark" ? "opacity-0" : "text-indigo-500/70 opacity-100"
                    }`}
                />
              </span>
              <span
                className={`absolute top-[3px] left-[3px] w-6 h-6 rounded-full shadow-md flex items-center justify-center transition-transform duration-300 ${theme === "light"
                    ? "translate-x-0 bg-amber-400 text-white"
                    : "translate-x-6 bg-indigo-600 text-white"
                  }`}
              >
                {theme === "light" ? (
                  <Sun className="w-3.5 h-3.5" />
                ) : (
                  <Moon className="w-3.5 h-3.5" />
                )}
              </span>
            </button>

            {currentUser ? (
              <button
                onClick={handleLogout}
                className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 border border-slate-700/60 transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                Auth Required
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-6 py-10 flex-1 w-full flex flex-col items-center justify-center text-center">
        {/* Hero Title (hidden on full-detail results page for focused reading) */}
        {activeTab !== "results" && (
          <>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-100 max-w-2xl mb-4 leading-tight">
              AI Resume Analyzer &{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">
                Job Matcher
              </span>
            </h1>

            <p className="text-slate-400 text-base max-w-xl mb-8">
              {currentUser
                ? `Welcome, ${currentUser.name}! Benchmark your resume against target roles, identify skill gaps, and optimize for Applicant Tracking Systems.`
                : "Sign in or create an account to start uploading resumes and running ATS intelligence analyses."}
            </p>
          </>
        )}

        {/* Gated Authentication Flow */}
        {!currentUser ? (
          <div className="w-full mb-10">
            <AuthSection onAuthSuccess={(user) => setCurrentUser(user)} />
          </div>
        ) : (
          <div className="w-full space-y-8 mb-10">
            {/* TAB 1: RESUME ANALYSIS WORKSPACE */}
            {activeTab === "analysis" && (
              <AnalysisDashboard
                currentUser={currentUser}
                activeResume={activeResume}
                onResumeUploaded={(resume) => setActiveResume(resume)}
                activeJob={activeJob}
                onJobSelected={(job) => setActiveJob(job)}
                hasLatestAnalysis={Boolean(latestAnalysis)}
                onViewLatestReport={() => navigateToTab("results")}
                onAnalysisComplete={(analysis, resumeObj) => {
                  if (resumeObj) setActiveResume(resumeObj);
                  setLatestAnalysis(analysis);
                  navigateToTab("results");
                }}
              />
            )}

            {/* DEDICATED FULL-DETAIL ANALYSIS RESULTS PAGE */}
            {activeTab === "results" && (
              <AnalysisResultsPage
                analysis={latestAnalysis}
                activeResume={activeResume}
                activeJob={activeJob}
                onBackToAnalyzer={() => navigateToTab("analysis")}
                onSelectRecommendedJob={(job) => {
                  setActiveJob(job);
                  navigateToTab("analysis");
                }}
                onBrowseAllJobs={() => navigateToTab("jobs")}
              />
            )}

            {/* TAB 2: JOBS AND INTERNSHIPS */}
            {activeTab === "jobs" && (
              <JobsAndInternships
                activeJob={activeJob}
                activeResume={activeResume}
                latestAnalysis={latestAnalysis}
                onSelectTargetJob={(job) => {
                  setActiveJob(job);
                  navigateToTab("analysis"); // switch to analysis view with this job
                }}
              />
            )}

            {/* TAB 3: RESUME / CV TEMPLATES & BUILDER */}
            {activeTab === "templates" && (
              <ResumeTemplates currentUser={currentUser} activeResume={activeResume} />
            )}

            {/* TAB 4: DASHBOARD & ANALYTICS */}
            {activeTab === "analytics" && (
              <AnalyticsDashboard onNavigateToAnalyzer={() => navigateToTab("analysis")} />
            )}

            {/* TAB 5: MY PROFILE PAGE */}
            {activeTab === "profile" && (
              <UserProfile
                currentUser={currentUser}
                activeResume={activeResume}
                onMasterResumeUploaded={(resume) => setActiveResume(resume)}
                onProfileUpdated={(updatedUser) => setCurrentUser(updatedUser)}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/60 py-6 text-center text-xs text-slate-500">
        <p>AI Resume Analyzer • Developed Step-by-Step with Google Antigravity</p>
      </footer>
    </div>
  );
}
