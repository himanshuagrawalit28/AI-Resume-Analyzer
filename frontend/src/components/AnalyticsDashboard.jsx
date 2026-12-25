import React, { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingUp,
  Award,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Download,
  Trash2,
  RefreshCw,
  Sparkles,
  FileText,
  FileSpreadsheet,
} from "lucide-react";

export const AnalyticsDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    const token = localStorage.getItem("resume_analyzer_token");
    if (!token) return;

    setLoading(true);
    setError(null);

    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      const res = await fetch(`${apiUrl}/analysis/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to load analytics.");
      }

      setStats(data.stats);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleDeleteAnalysis = async (id) => {
    const token = localStorage.getItem("resume_analyzer_token");
    if (!token) return;

    const apiUrl = import.meta.env.VITE_API_URL || "/api";

    try {
      const res = await fetch(`${apiUrl}/analysis/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        fetchStats();
      }
    } catch (err) {
      console.error("Failed to delete analysis record:", err);
    }
  };

  const handleExportReport = (analysis) => {
    const content = `# AI Resume Analyzer - ATS Compatibility Audit Report
Target Role: ${analysis.jobTitle || "Target Role"}
Date Generated: ${new Date(analysis.createdAt || Date.now()).toLocaleDateString()}

========================================
SCORES & COMPLIANCE
========================================
- Overall ATS Score: ${Math.round((analysis.atsCompatibilityScore || 80) * 0.55 + (analysis.matchScore || 75) * 0.45)} / 100
- Job Match Compatibility: ${analysis.matchScore}%
- ATS Scanner Readability: ${analysis.atsCompatibilityScore}%
- AI Model Evaluator: ${analysis.rawAiResponse?.modelUsed || "Gemini AI"}

========================================
ATS READABILITY SUMMARY
========================================
${analysis.rawAiResponse?.atsSummary || "Resume meets standard ATS specifications."}

========================================
MATCHED COMPETENCIES (${analysis.matchedSkills?.length || 0})
========================================
${(analysis.matchedSkills || []).map((s) => `[x] ${s}`).join("\n")}

========================================
IDENTIFIED SKILL GAPS (${analysis.missingSkills?.length || 0})
========================================
${(analysis.missingSkills || []).map((s) => `[!] ${s}`).join("\n")}

========================================
ACTIONABLE RECOMMENDATIONS
========================================
${(analysis.recommendations || []).map((r, i) => `${i + 1}. ${r}`).join("\n")}
`;

    const blob = new Blob([content], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute(
      "download",
      `ATS_Audit_Report_${(analysis.jobTitle || "Job").replace(/\s+/g, "_")}.md`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full space-y-8 text-left">
      {/* Overview Card */}
      <div className="bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-6 shadow-2xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800/80 pb-4 mb-6 gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-100 text-base">
                Analytics & Performance History
              </h3>
              <p className="text-xs text-slate-400">
                Aggregated ATS benchmarks, skill frequency distribution, and audit log
              </p>
            </div>
          </div>

          <button
            onClick={fetchStats}
            disabled={loading}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-indigo-400" : ""}`} />
            <span>Refresh Analytics</span>
          </button>
        </div>

        {loading && !stats && (
          <div className="py-12 text-center text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin text-indigo-500 mx-auto mb-2" />
            <p className="text-xs">Computing aggregated ATS metrics...</p>
          </div>
        )}

        {stats && (
          <div className="space-y-6">
            {/* KPI Cards Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 uppercase font-semibold block mb-1">
                  Total Resumes Scanned
                </span>
                <span className="text-2xl font-extrabold text-slate-100">
                  {stats.totalAnalyses}
                </span>
              </div>

              <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 uppercase font-semibold block mb-1">
                  Avg Overall ATS Score
                </span>
                <span className="text-2xl font-extrabold text-emerald-400">
                  {stats.avgOverallScore}%
                </span>
              </div>

              <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 uppercase font-semibold block mb-1">
                  Avg Role Match Fit
                </span>
                <span className="text-2xl font-extrabold text-indigo-400">
                  {stats.avgMatchScore}%
                </span>
              </div>

              <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                <span className="text-[11px] text-slate-400 uppercase font-semibold block mb-1">
                  Avg Scanner Parseability
                </span>
                <span className="text-2xl font-extrabold text-blue-400">
                  {stats.avgAtsScore}%
                </span>
              </div>
            </div>

            {/* Visual Skill Frequency Distribution */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Top Matched Strengths */}
              <div className="p-4 bg-slate-950/40 rounded-xl border border-slate-800">
                <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Most Frequent Matched Strengths</span>
                </h4>
                {stats.topMatchedSkills?.length > 0 ? (
                  <div className="space-y-2.5">
                    {stats.topMatchedSkills.map((item, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-slate-300">{item.name}</span>
                          <span className="text-slate-500 font-mono">{item.count} scans</span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-1.5">
                          <div
                            className="bg-emerald-400 h-1.5 rounded-full"
                            style={{
                              width: `${Math.min(100, (item.count / Math.max(1, stats.totalAnalyses)) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">No historical matches recorded yet.</p>
                )}
              </div>

              {/* Top Missing Skill Gaps */}
              <div className="p-4 bg-slate-950/40 rounded-xl border border-slate-800">
                <h4 className="text-xs font-semibold text-rose-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Most Frequent Skill Gaps</span>
                </h4>
                {stats.topMissingSkills?.length > 0 ? (
                  <div className="space-y-2.5">
                    {stats.topMissingSkills.map((item, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-slate-300">{item.name}</span>
                          <span className="text-slate-500 font-mono">{item.count} roles</span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-1.5">
                          <div
                            className="bg-rose-400 h-1.5 rounded-full"
                            style={{
                              width: `${Math.min(100, (item.count / Math.max(1, stats.totalAnalyses)) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">No historical skill gaps found.</p>
                )}
              </div>
            </div>

            {/* Recent Audit Log Table */}
            <div className="border-t border-slate-800/80 pt-4">
              <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
                Recent ATS Evaluations ({stats.recentAnalyses?.length || 0})
              </h4>

              {stats.recentAnalyses?.length > 0 ? (
                <div className="space-y-2">
                  {stats.recentAnalyses.map((rec) => {
                    const compScore = Math.round(
                      (rec.atsCompatibilityScore || 80) * 0.55 + (rec.matchScore || 75) * 0.45
                    );
                    return (
                      <div
                        key={rec._id}
                        className="p-3 bg-slate-950/40 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-slate-200">
                            {rec.jobTitle || "Target Job Role"}
                          </div>
                          <span className="text-[11px] text-slate-500">
                            {new Date(rec.createdAt || Date.now()).toLocaleDateString()} at{" "}
                            {new Date(rec.createdAt || Date.now()).toLocaleTimeString()}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-300 font-bold font-mono">
                            ATS: {compScore}%
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 font-mono">
                            Match: {rec.matchScore}%
                          </span>

                          <button
                            onClick={() => handleExportReport(rec)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors cursor-pointer"
                            title="Download ATS Audit Report (Markdown)"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => handleDeleteAnalysis(rec._id)}
                            className="p-1.5 bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-500 rounded-lg transition-colors cursor-pointer"
                            title="Delete Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">No past analyses recorded yet.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

