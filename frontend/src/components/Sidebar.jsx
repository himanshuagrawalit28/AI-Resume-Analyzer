import React, { useEffect, useRef } from "react";
import {
  FileText,
  Sparkles,
  Briefcase,
  LayoutTemplate,
  BarChart3,
  User,
  LogOut,
  ChevronLeft,
  X,
  ShieldCheck,
} from "lucide-react";

export const Sidebar = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  currentUser,
  onLogout,
}) => {
  const sidebarRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleScroll = () => {
      onClose();
    };

    const handleWheel = (e) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        onClose();
      }
    };

    const handleClickOutside = (e) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target)) {
        onClose();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("wheel", handleWheel, { passive: true });
    window.addEventListener("touchmove", handleWheel, { passive: true });
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchmove", handleWheel);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const navItems = [
    {
      id: "analysis",
      label: "Resume Analysis",
      icon: Sparkles,
      desc: "ATS score & match engine",
    },
    {
      id: "jobs",
      label: "Jobs & Internships",
      icon: Briefcase,
      desc: "Target roles & opportunities",
    },
    {
      id: "templates",
      label: "Resume / CV Templates",
      icon: LayoutTemplate,
      desc: "ATS-tested modern templates",
    },
    {
      id: "analytics",
      label: "Dashboard & Analytics",
      icon: BarChart3,
      desc: "Trends, statistics & audit log",
    },
  ];

  return (
    <>
      {/* Backdrop overlay (closes sidebar on click outside for all screen sizes) */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[45] transition-opacity"
        />
      )}

      {/* Sliding Sidebar Drawer */}
      <aside
        ref={sidebarRef}
        className={`fixed top-0 left-0 bottom-0 w-72 bg-slate-950/95 border-r border-slate-800/80 backdrop-blur-xl z-50 flex flex-col justify-between transition-transform duration-300 ease-in-out shadow-2xl ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Header */}
        <div>
          <div className="h-16 px-6 border-b border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-tr from-indigo-600 to-violet-500 rounded-xl text-white shadow-md shadow-indigo-500/20">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <span className="font-bold text-sm tracking-tight text-slate-100">
                  AI Resume Analyzer
                </span>
                <span className="text-[10px] uppercase font-semibold text-indigo-400 block -mt-0.5">
                  Navigation
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              title="Close Menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <div className="px-3 py-2 text-[10px] uppercase tracking-wider font-semibold text-slate-500">
              Dashboard Modules
            </div>

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                activeTab === item.id ||
                (item.id === "analysis" && activeTab === "results");
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectTab(item.id);
                    onClose();
                  }}
                  className={`w-full flex items-start space-x-3 p-3 rounded-xl text-left transition-all cursor-pointer ${
                    isActive
                      ? "bg-gradient-to-r from-indigo-600/20 to-violet-600/10 border border-indigo-500/30 text-indigo-300 shadow-sm"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent"
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 mt-0.5 flex-shrink-0 ${
                      isActive ? "text-indigo-400" : "text-slate-500"
                    }`}
                  />
                  <div>
                    <span className="text-sm font-semibold block">{item.label}</span>
                    <span className="text-[11px] text-slate-500">{item.desc}</span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section: My Profile */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/60">
          <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider font-semibold text-slate-500">
            Account Profile
          </div>

          {currentUser ? (
            <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-xl space-y-3">
              <div
                onClick={() => {
                  onSelectTab("profile");
                  onClose();
                }}
                className={`flex items-center space-x-3 p-1.5 -m-1.5 rounded-lg cursor-pointer transition-colors ${
                  activeTab === "profile"
                    ? "bg-indigo-500/20 text-indigo-300"
                    : "hover:bg-slate-800/60"
                }`}
                title="Click to manage personal info, education & resume"
              >
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center font-bold text-white uppercase text-xs shadow-inner">
                  {currentUser.name ? currentUser.name.charAt(0) : "U"}
                </div>
                <div className="overflow-hidden flex-1 text-left">
                  <h4 className="text-xs font-semibold text-slate-200 truncate flex items-center gap-1">
                    <span>{currentUser.name || "Candidate"}</span>
                    <span className="text-[10px] text-indigo-400">✏️</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 truncate font-mono">
                    My Profile & Settings
                  </p>
                </div>
                <span className="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                  {currentUser.role || "user"}
                </span>
              </div>

              <button
                onClick={onLogout}
                className="w-full flex items-center justify-center space-x-2 py-1.5 px-3 bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-400 rounded-lg text-xs font-medium transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="p-3 bg-slate-900/60 border border-slate-800/60 rounded-xl text-center">
              <p className="text-xs text-slate-400 mb-2">Guest Session</p>
              <button
                onClick={() => {
                  onSelectTab("analysis");
                  onClose();
                }}
                className="w-full py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors cursor-pointer"
              >
                Sign In / Register
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

