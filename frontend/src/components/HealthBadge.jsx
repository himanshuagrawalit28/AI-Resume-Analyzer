import React, { useState, useEffect } from "react";
import { CheckCircle2, XCircle, RefreshCw, Server, Database, AlertCircle } from "lucide-react";

export const HealthBadge = () => {
  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastChecked, setLastChecked] = useState(null);

  const checkHealth = async () => {
    setLoading(true);
    setError(null);
    const startTime = performance.now();

    try {
      const apiUrl = import.meta.env.VITE_API_URL || "/api";
      const response = await fetch(`${apiUrl}/health`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const latencyMs = Math.round(performance.now() - startTime);

      setHealthData({ ...data, latencyMs });
      setLastChecked(new Date().toLocaleTimeString());
    } catch (err) {
      console.error("Health check failed:", err);
      setError(err.message || "Failed to reach backend server");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <div className="w-full max-w-xl mx-auto bg-slate-900/80 border border-slate-800 backdrop-blur-md rounded-2xl p-6 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-4 mb-5">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
            <Server className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-100 text-base">System & Database Status</h3>
            <p className="text-xs text-slate-400">Real-time health check via Express & Mongoose</p>
          </div>
        </div>

        <button
          onClick={checkHealth}
          disabled={loading}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-indigo-400" : ""}`} />
          <span>{loading ? "Checking..." : "Recheck"}</span>
        </button>
      </div>

      {loading && !healthData && !error && (
        <div className="py-8 text-center text-slate-400 flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin text-indigo-500" />
          <p className="text-sm">Pinging backend & database...</p>
        </div>
      )}

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 text-rose-300">
          <div className="flex items-start space-x-3">
            <XCircle className="w-5 h-5 text-rose-400 flex-shrink-0 mt-0.5" />
            <div className="text-sm space-y-1">
              <p className="font-medium text-rose-200">Backend Connection Error</p>
              <p className="text-xs text-rose-300/80">{error}</p>
              <p className="text-xs text-slate-400 mt-2">
                Make sure the backend is running with <code className="bg-slate-800 px-1.5 py-0.5 rounded text-indigo-300">npm run dev</code> inside the <code className="bg-slate-800 px-1.5 py-0.5 rounded text-indigo-300">backend/</code> directory.
              </p>
            </div>
          </div>
        </div>
      )}

      {healthData && (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-300">
            <div className="flex items-center space-x-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <span className="text-sm font-medium">{healthData.message}</span>
            </div>
            <span className="text-xs font-semibold px-2 py-0.5 bg-emerald-500/20 text-emerald-300 rounded-full">
              {healthData.latencyMs} ms
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
              <span className="text-slate-400 block mb-1">Environment</span>
              <span className="font-mono font-medium text-slate-200 capitalize">
                {healthData.environment}
              </span>
            </div>
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
              <span className="text-slate-400 block mb-1">Server Uptime</span>
              <span className="font-mono font-medium text-slate-200">
                {healthData.uptimeSeconds}s
              </span>
            </div>
            <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/60">
              <span className="text-slate-400 block mb-1">Database (MongoDB)</span>
              <div className="flex items-center space-x-1.5 mt-0.5">
                {healthData.database?.isConnected ? (
                  <span className="inline-flex items-center text-emerald-400 font-semibold capitalize">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block mr-1.5 animate-pulse"></span>
                    Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center text-amber-400 font-semibold capitalize">
                    <span className="w-2 h-2 rounded-full bg-amber-400 inline-block mr-1.5"></span>
                    {healthData.database?.state || "Standby"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {lastChecked && (
            <div className="text-[11px] text-slate-400 text-right">
              Last verified at {lastChecked}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
