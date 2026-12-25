import React, { useState } from "react";
import { AuthSection } from "./components/AuthSection";
import { Sidebar } from "./components/Sidebar";
import { AnalysisDashboard } from "./components/AnalysisDashboard";
import { JobsAndInternships } from "./components/JobsAndInternships";
import { ResumeTemplates } from "./components/ResumeTemplates";
import { AnalyticsDashboard } from "./components/AnalyticsDashboard";
import { UserProfile } from "./components/UserProfile";
import {
  FileText,
  LogOut,
  Lock,
  Menu,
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

  const [activeResume, setActiveResume] = useState(null);
  const [activeJob, setActiveJob] = useState(null);
  const [activeTab, setActiveTab] = useState("analysis"); // "analysis" | "jobs" | "templates" | "analytics" | "profile"
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("resume_analyzer_token");
    localStorage.removeItem("resume_analyzer_user");
    setCurrentUser(null);
    setActiveResume(null);
    setActiveJob(null);
    setActiveTab("analysis");
    setIsSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-100 flex flex-col justify-between">
      {/* Sliding Dashboard Drawer Sidebar (shown only after sign in) */}
      {currentUser && (
        <Sidebar
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          activeTab={activeTab}
          onSelectTab={(tab) => setActiveTab(tab)}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      )}

      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 backdrop-blur-md sticky top-0 z-40 bg-slate-950/70">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {/* Sliding Dashboard Hamburger Button (shown only after sign in) */}
            {currentUser && (
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors cursor-pointer flex items-center gap-1.5"
                title="Open Dashboard Navigation"
              >
                <Menu className="w-5 h-5 text-indigo-400" />
                <span className="text-xs font-semibold hidden sm:inline">Menu</span>
              </button>
            )}

            <div className="flex items-center space-x-2.5">
              <div className="p-2 bg-gradient-to-tr from-indigo-600 to-violet-500 rounded-xl shadow-lg shadow-indigo-500/20 text-white">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-base tracking-tight bg-gradient-to-r from-white via-slate-200 to-indigo-300 bg-clip-text text-transparent">
                  AI Resume Analyzer
                </span>
                <span className="text-[10px] uppercase tracking-wider text-indigo-400 font-semibold block -mt-0.5">
                  Full-Stack Architecture
                </span>
              </div>
            </div>
          </div>

          {/* Quick Tab Switches on Desktop (shown only after sign in) */}
          {currentUser && (
            <div className="hidden md:flex items-center space-x-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setActiveTab("analysis")}
                className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  activeTab === "analysis"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Resume Analysis
              </button>
              <button
                onClick={() => setActiveTab("jobs")}
                className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  activeTab === "jobs"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Jobs & Internships
              </button>
              <button
                onClick={() => setActiveTab("templates")}
                className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  activeTab === "templates"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                CV Templates
              </button>
              <button
                onClick={() => setActiveTab("analytics")}
                className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  activeTab === "analytics"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Analytics
              </button>
              <button
                onClick={() => setActiveTab("profile")}
                className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                  activeTab === "profile"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                My Profile
              </button>
            </div>
          )}

          <div className="flex items-center space-x-3">
            {currentUser ? (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setActiveTab("profile")}
                  className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs transition-colors cursor-pointer border ${
                    activeTab === "profile"
                      ? "bg-indigo-600/30 border-indigo-500 text-indigo-200"
                      : "bg-slate-900 border-slate-800 hover:border-indigo-500/50"
                  }`}
                  title="Click to view & edit My Profile"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-slate-200 font-medium">{currentUser.name}</span>
                  <span className="text-[10px] uppercase bg-indigo-500/20 text-indigo-300 px-1.5 py-0.2 rounded font-semibold">
                    {currentUser.role || "user"}
                  </span>
                </button>

                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-medium bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 border border-slate-700/60 transition-colors cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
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
        {/* Hero Title */}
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
              />
            )}

            {/* TAB 2: JOBS AND INTERNSHIPS */}
            {activeTab === "jobs" && (
              <JobsAndInternships
                activeJob={activeJob}
                onSelectTargetJob={(job) => {
                  setActiveJob(job);
                  setActiveTab("analysis"); // switch to analysis view with this job
                }}
              />
            )}

            {/* TAB 3: RESUME / CV TEMPLATES */}
            {activeTab === "templates" && <ResumeTemplates />}

            {/* TAB 4: DASHBOARD & ANALYTICS */}
            {activeTab === "analytics" && <AnalyticsDashboard />}

            {/* TAB 5: MY PROFILE PAGE */}
            {activeTab === "profile" && (
              <UserProfile
                currentUser={currentUser}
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
