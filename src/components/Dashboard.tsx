import React, { useState } from "react";
import { 
  Flame, 
  TrendingUp, 
  Award, 
  Brain, 
  AlertTriangle,
  CheckCircle,
  HelpCircle,
  Clock,
  Sparkles,
  RefreshCw,
  PlusCircle,
  MinusCircle,
  ChevronRight,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Code,
  Loader2
} from "lucide-react";
import { UserProfile, StudentPlacementProfile, DigitalTwin, PlacementRisk } from "../types";

interface DashboardProps {
  currentUser: UserProfile | null;
  profile: StudentPlacementProfile | null;
  digitalTwin: DigitalTwin | null;
  risk: PlacementRisk | null;
  onNavigateToStrategist: () => void;
  onUpdateStats: (
    leetcodeSolved: number, 
    accuracy: number, 
    aptitudeScore: "Weak" | "Medium" | "Strong", 
    dbmsScore: "Weak" | "Medium" | "Strong"
  ) => Promise<void>;
  loadingStats: boolean;
}

export default function Dashboard({
  currentUser,
  profile,
  digitalTwin,
  risk,
  onNavigateToStrategist,
  onUpdateStats,
  loadingStats
}: DashboardProps) {
  // Local state for statistics update forms
  const [leetcode, setLeetcode] = useState(digitalTwin?.stats?.leetcodeSolved || 50);
  const [accuracy, setAccuracy] = useState(digitalTwin?.stats?.accuracy || 60);
  const [aptitude, setAptitude] = useState<"Weak" | "Medium" | "Strong">(digitalTwin?.stats?.aptitudeScore || "Medium");
  const [dbms, setDbms] = useState<"Weak" | "Medium" | "Strong">(digitalTwin?.stats?.dbmsScore || "Medium");
  const [isUpdating, setIsUpdating] = useState(false);

  // Sync state if digitalTwin loads
  React.useEffect(() => {
    if (digitalTwin?.stats) {
      setLeetcode(digitalTwin.stats.leetcodeSolved);
      setAccuracy(digitalTwin.stats.accuracy);
      setAptitude(digitalTwin.stats.aptitudeScore);
      setDbms(digitalTwin.stats.dbmsScore);
    }
  }, [digitalTwin]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    try {
      await onUpdateStats(leetcode, accuracy, aptitude, dbms);
    } catch (err) {
      console.error(err);
    } finally {
      setIsUpdating(false);
    }
  };

  const [loadingLeetcode, setLoadingLeetcode] = useState(false);

  const handleImportLeetcode = async () => {
    if (!profile?.leetcodeProfile) return;
    setLoadingLeetcode(true);
    try {
      const res = await fetch("/api/placex/leetcode-stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leetcodeProfile: profile.leetcodeProfile })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.totalSolved !== undefined) {
          setLeetcode(data.totalSolved);
          setAccuracy(data.accuracy);
          // Auto-trigger sync
          await onUpdateStats(data.totalSolved, data.accuracy, aptitude, dbms);
        }
      } else {
        alert("Failed to fetch LeetCode statistics. Please check if your profile URL is correct and public.");
      }
    } catch (err) {
      console.error("Error fetching LeetCode stats:", err);
      alert("An error occurred while fetching LeetCode stats.");
    } finally {
      setLoadingLeetcode(false);
    }
  };

  // 1. Unregistered Onboarding State
  if (!profile) {
    return (
      <div className="space-y-8 animate-fade-in" id="dashboard-unregistered">
        <div className="bg-bg-card border border-border-main rounded-3xl p-8 text-center space-y-6 max-w-xl mx-auto my-12 shadow-xl">
          <div className="w-16 h-16 bg-brand-accent-muted border border-brand-accent-border text-brand-text rounded-2xl flex items-center justify-center mx-auto">
            <Sparkles className="w-8 h-8 animate-pulse" />
          </div>
          <div className="space-y-3">
            <h1 className="text-2xl md:text-3xl font-extrabold text-text-main font-sans tracking-tight">
              Welcome to PLACEX AI
            </h1>
            <p className="text-sm text-text-desc leading-relaxed max-w-md mx-auto">
              Your personal placement copilot is ready. Before we can generate your daily preparation plan, predict company readiness, or start interviews, we need to build your Student Digital Twin!
            </p>
          </div>
          <button
            onClick={onNavigateToStrategist}
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand-accent hover:bg-brand-accent-hover text-neutral-950 font-bold rounded-xl shadow-lg transition-all transform hover:-translate-y-0.5 active:translate-y-0 text-sm cursor-pointer"
          >
            <span>Start Profile Onboarding</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // Risk Color Mapping
  const riskStyles = {
    LOW: {
      bg: "bg-emerald-500/10 border-emerald-500/25",
      text: "text-emerald-400",
      accent: "bg-emerald-500/20",
      icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />
    },
    MEDIUM: {
      bg: "bg-amber-500/10 border-amber-500/25",
      text: "text-amber-400",
      accent: "bg-amber-500/20",
      icon: <AlertTriangle className="w-5 h-5 text-amber-400" />
    },
    HIGH: {
      bg: "bg-rose-500/10 border-rose-500/25",
      text: "text-rose-400",
      accent: "bg-rose-500/20",
      icon: <ShieldAlert className="w-5 h-5 text-rose-400 text-rose-500" />
    }
  };

  const currentRisk = risk?.riskLevel || "MEDIUM";
  const riskMeta = riskStyles[currentRisk];

  return (
    <div className="space-y-6 animate-fade-in" id="dashboard-root">
      {/* Greeting Header */}
      <div className="bg-bg-card border border-border-main rounded-3xl p-6 md:p-8 text-text-main shadow-md relative overflow-hidden">
        <div className="absolute right-0 bottom-0 top-0 w-1/3 opacity-5 pointer-events-none flex items-center justify-center">
          <Brain size={240} className="text-text-main" />
        </div>
        <div className="relative z-10 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-yellow-500/30 bg-yellow-500/10 text-yellow-500 text-[10px] font-bold uppercase tracking-wider">
            <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-500" />
            <span>Target Role: {profile.dreamRole}</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-sans tracking-tight font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-brand-accent to-brand-text">
            Welcome, {currentUser?.displayName || "Scholar"}!
          </h1>
          <p className="text-text-desc max-w-xl text-xs md:text-sm leading-relaxed">
            Your Placement Copilot is active. Target companies: <span className="font-bold text-neutral-100">{profile.dreamCompanies.join(", ")}</span>. Placements start in <span className="font-bold text-brand-text">{profile.placementTimeline}</span>.
          </p>
          <div className="flex gap-3 pt-1">
            <button
              onClick={onNavigateToStrategist}
              className="px-4 py-2 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 hover:text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Reconfigure Profile
            </button>
          </div>
        </div>
      </div>

      {/* Grid: Risk Detector & Performance Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Risk Detector Card (5/12 width) */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-bg-card border border-border-main rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border-main pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4.5 h-4.5 text-brand-text animate-pulse" />
              <h2 className="text-xs font-bold text-text-main uppercase tracking-wider">Placement Risk Detector</h2>
            </div>
            <span className="text-[10px] font-mono text-neutral-500">{risk?.daysRemaining || 90} Days Remaining</span>
          </div>

          <div className={`p-4 rounded-xl border flex gap-3 items-start ${riskMeta.bg}`}>
            <div className="shrink-0 pt-0.5">{riskMeta.icon}</div>
            <div className="space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Risk Assessment Score</div>
              <div className={`text-xl font-black ${riskMeta.text}`}>{currentRisk} RISK</div>
              <p className="text-[10px] text-text-muted leading-relaxed">
                Estimated probability of securing target offers based on current coding statistics.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider">Risk Gaps Identified</div>
            <ul className="space-y-1.5 text-[11px] text-neutral-300">
              {(risk?.reasons || []).map((reason, idx) => (
                <li key={idx} className="flex gap-2 items-start leading-snug">
                  <span className="text-rose-500 shrink-0 select-none">•</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Digital Twin Card (7/12 width) */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-bg-card border border-border-main rounded-2xl p-5 shadow-sm space-y-4 relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-border-main pb-3">
            <div className="flex items-center gap-2">
              <Brain className="w-4.5 h-4.5 text-brand-text" />
              <h2 className="text-xs font-bold text-text-main uppercase tracking-wider">Student Digital Twin Memory</h2>
            </div>
            <span className="text-[10px] font-mono text-neutral-500">Active Memory State</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Strengths */}
            <div className="space-y-2 bg-neutral-900/40 p-3 rounded-xl border border-neutral-850">
              <span className="text-[9px] font-bold text-brand-text uppercase tracking-wider">Strengths</span>
              <ul className="space-y-1.5 text-[11px]">
                {(digitalTwin?.strengths || []).map((s, idx) => (
                  <li key={idx} className="flex gap-1.5 items-center text-neutral-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-accent" />
                    <span className="truncate">{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Weaknesses */}
            <div className="space-y-2 bg-neutral-900/40 p-3 rounded-xl border border-neutral-850">
              <span className="text-[9px] font-bold text-orange-400 uppercase tracking-wider">Weaknesses</span>
              <ul className="space-y-1.5 text-[11px]">
                {(digitalTwin?.weaknesses || []).map((w, idx) => (
                  <li key={idx} className="flex gap-1.5 items-center text-neutral-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                    <span className="truncate">{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-2 bg-neutral-900/40 p-3 rounded-xl border border-neutral-850">
            <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider">Risk Factors</span>
            <ul className="space-y-1 text-[10px] text-neutral-400 leading-snug">
              {(digitalTwin?.riskAreas || []).map((ra, idx) => (
                <li key={idx} className="flex gap-1.5 items-center">
                  <span className="text-rose-400 font-bold">•</span>
                  <span>{ra}</span>
                </li>
              ))}
            </ul>
          </div>

          {(profile.leetcodeProfile || profile.githubProfile) && (
            <div className="flex flex-wrap gap-2.5 pt-3 border-t border-border-main shrink-0">
              {profile.leetcodeProfile && (
                <a
                  href={profile.leetcodeProfile}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 bg-neutral-900/60 border border-neutral-850 hover:border-brand-accent text-neutral-400 hover:text-brand-text text-[10px] font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Code className="w-3.5 h-3.5 text-brand-text" />
                  <span>LeetCode Profile</span>
                </a>
              )}
              {profile.githubProfile && (
                <a
                  href={profile.githubProfile}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 bg-neutral-900/60 border border-neutral-850 hover:border-brand-accent text-neutral-400 hover:text-brand-text text-[10px] font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Code className="w-3.5 h-3.5 text-brand-text" />
                  <span>GitHub Profile</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Coding Scorecard / Metric Tracker */}
      <div className="bg-bg-card border border-border-main rounded-2xl p-5 shadow-sm space-y-5">
        <div className="flex items-center gap-2 border-b border-border-main pb-3">
          <TrendingUp className="w-4.5 h-4.5 text-brand-text" />
          <h2 className="text-xs font-bold text-text-main uppercase tracking-wider font-sans">
            Career Metrics & Scorecard
          </h2>
        </div>

        {/* Display Current Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id="stats-grid">
          <div className="bg-neutral-900/40 border border-neutral-850 rounded-xl p-4 text-center">
            <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider block">LeetCode Solved</span>
            <span className="text-2xl font-black text-brand-text font-mono mt-1 block">
              {digitalTwin?.stats?.leetcodeSolved || 0}
            </span>
          </div>

          <div className="bg-neutral-900/40 border border-neutral-850 rounded-xl p-4 text-center">
            <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider block">Solve Accuracy</span>
            <span className="text-2xl font-black text-brand-text font-mono mt-1 block">
              {digitalTwin?.stats?.accuracy || 0}%
            </span>
          </div>

          <div className="bg-neutral-900/40 border border-neutral-850 rounded-xl p-4 text-center">
            <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider block">Aptitude Level</span>
            <span className="text-lg font-black text-neutral-200 mt-2 block uppercase font-sans">
              {digitalTwin?.stats?.aptitudeScore || "Medium"}
            </span>
          </div>

          <div className="bg-neutral-900/40 border border-neutral-850 rounded-xl p-4 text-center">
            <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider block">DBMS Core Rating</span>
            <span className="text-lg font-black text-neutral-200 mt-2 block uppercase font-sans">
              {digitalTwin?.stats?.dbmsScore || "Medium"}
            </span>
          </div>
        </div>

        {/* Update Form */}
        <form onSubmit={handleUpdate} className="bg-bg-workspace/40 p-4 border border-border-main rounded-xl space-y-4">
          <div className="flex justify-between items-center">
            <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Log & Update Metrics</div>
            {profile?.leetcodeProfile && (
              <button
                type="button"
                onClick={handleImportLeetcode}
                disabled={loadingLeetcode || loadingStats}
                className="text-[10px] text-brand-text hover:underline flex items-center gap-1 cursor-pointer transition-colors disabled:text-neutral-500 font-sans"
              >
                {loadingLeetcode ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <RefreshCw className="w-3 h-3 text-brand-text" />
                )}
                <span>Sync from LeetCode</span>
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-wide">LeetCode Solved</label>
              <input
                type="number"
                value={leetcode}
                onChange={(e) => setLeetcode(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-1.5 rounded-lg outline-none focus:border-brand-accent font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-wide">Accuracy (%)</label>
              <input
                type="number"
                value={accuracy}
                onChange={(e) => setAccuracy(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-1.5 rounded-lg outline-none focus:border-brand-accent font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-wide">Aptitude Rating</label>
              <select
                value={aptitude}
                onChange={(e) => setAptitude(e.target.value as any)}
                className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2 rounded-lg outline-none focus:border-brand-accent cursor-pointer"
              >
                <option value="Weak">Weak</option>
                <option value="Medium">Medium</option>
                <option value="Strong">Strong</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-wide">DBMS Rating</label>
              <select
                value={dbms}
                onChange={(e) => setDbms(e.target.value as any)}
                className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2 rounded-lg outline-none focus:border-brand-accent cursor-pointer"
              >
                <option value="Weak">Weak</option>
                <option value="Medium">Medium</option>
                <option value="Strong">Strong</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isUpdating || loadingStats}
              className="px-4 py-2 bg-brand-accent hover:bg-brand-accent-hover disabled:bg-neutral-800 text-neutral-950 disabled:text-neutral-500 font-bold rounded-lg transition-all text-[11px] cursor-pointer flex items-center gap-1.5 shadow-md shadow-brand-accent-glow"
            >
              {(isUpdating || loadingStats) ? (
                <>
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  <span>Syncing Digital Twin...</span>
                </>
              ) : (
                <span>Sync Scorecard</span>
              )}
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}
