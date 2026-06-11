import React, { useState, useEffect } from "react";
import { 
  Layers, 
  Sparkles, 
  Calendar, 
  Building2, 
  Award, 
  User, 
  LogOut, 
  GraduationCap, 
  Loader2,
  Menu,
  X,
  Sun,
  Moon,
  Settings
} from "lucide-react";
import { usePersistence } from "./hooks/usePersistence";
import { 
  StudentPlacementProfile, 
  DigitalTwin, 
  DailyTask, 
  CompanyReadiness, 
  PlacementRisk 
} from "./types";
import Dashboard from "./components/Dashboard";
import PlacementStrategist from "./components/PlacementStrategist";
import WorkspaceArena from "./components/WorkspaceArena";
import CompanyPredictor from "./components/CompanyPredictor";
import InterviewSimulator from "./components/InterviewSimulator";
import LoginRegisterView from "./components/LoginRegisterView";
import { STUDY_THEMES, applyStudyTheme, getStoredTheme } from "./lib/themes";

type Tab = "dashboard" | "strategist" | "roadmap" | "predictor" | "simulator" | "profile";

export default function App() {
  const {
    currentUser,
    loading,
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    logout,
    isFirebaseActive
  } = usePersistence();

  // Navigation states
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Active theme states
  const [currentTheme, setCurrentTheme] = useState(() => getStoredTheme());
  const [currentThemeMode, setCurrentThemeMode] = useState<"dark" | "light">(() => {
    if (typeof localStorage !== "undefined") {
      const stored = localStorage.getItem("study_app_theme_mode") as "dark" | "light";
      return stored || "dark";
    }
    return "dark";
  });

  useEffect(() => {
    applyStudyTheme(currentTheme);
  }, [currentTheme]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      if (currentThemeMode === "light") {
        root.classList.add("light-theme");
      } else {
        root.classList.remove("light-theme");
      }
    }
    localStorage.setItem("study_app_theme_mode", currentThemeMode);
  }, [currentThemeMode]);

  // PLACEX Core States
  const [profile, setProfile] = useState<StudentPlacementProfile | null>(null);
  const [digitalTwin, setDigitalTwin] = useState<DigitalTwin | null>(null);
  const [risk, setRisk] = useState<PlacementRisk | null>(null);
  const [roadmap, setRoadmap] = useState<string>("");
  const [dailyTasks, setDailyTasks] = useState<DailyTask[]>([]);
  const [predictions, setPredictions] = useState<CompanyReadiness[]>([]);

  // Loading/Generating States
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [generatingTasks, setGeneratingTasks] = useState(false);
  const [loadingReadiness, setLoadingReadiness] = useState(false);
  const [loadingStats, setLoadingStats] = useState(false);

  // Sync PLACEX data on current user load
  useEffect(() => {
    if (!currentUser) {
      setProfile(null);
      setDigitalTwin(null);
      setRisk(null);
      setRoadmap("");
      setDailyTasks([]);
      setPredictions([]);
      return;
    }

    const userId = currentUser.userId;
    const loadPlacexData = async () => {
      try {
        const [pRes, tRes, rskRes, rRes, tsRes, prRes] = await Promise.all([
          fetch(`/api/storage/${userId}/placex_profile_${userId}`),
          fetch(`/api/storage/${userId}/placex_twin_${userId}`),
          fetch(`/api/storage/${userId}/placex_risk_${userId}`),
          fetch(`/api/storage/${userId}/placex_roadmap_${userId}`),
          fetch(`/api/storage/${userId}/placex_tasks_${userId}`),
          fetch(`/api/storage/${userId}/placex_predictions_${userId}`)
        ]);

        const pData = pRes.ok ? await pRes.json() : null;
        const tData = tRes.ok ? await tRes.json() : null;
        const rskData = rskRes.ok ? await rskRes.json() : null;
        const rData = rRes.ok ? await rRes.json() : null;
        const tsData = tsRes.ok ? await tsRes.json() : null;
        const prData = prRes.ok ? await prRes.json() : null;

        if (pData && !Array.isArray(pData) && pData.branch) setProfile(pData);
        else setProfile(JSON.parse(localStorage.getItem(`placex_profile_${userId}`) || "null"));

        if (tData && !Array.isArray(tData) && tData.strengths) setDigitalTwin(tData);
        else setDigitalTwin(JSON.parse(localStorage.getItem(`placex_twin_${userId}`) || "null"));

        if (rskData && !Array.isArray(rskData) && rskData.riskLevel) setRisk(rskData);
        else setRisk(JSON.parse(localStorage.getItem(`placex_risk_${userId}`) || "null"));

        if (rData && rData.roadmap) setRoadmap(rData.roadmap);
        else setRoadmap(localStorage.getItem(`placex_roadmap_${userId}`) || "");

        if (tsData && Array.isArray(tsData)) setDailyTasks(tsData);
        else setDailyTasks(JSON.parse(localStorage.getItem(`placex_tasks_${userId}`) || "[]"));

        if (prData && Array.isArray(prData)) setPredictions(prData);
        else setPredictions(JSON.parse(localStorage.getItem(`placex_predictions_${userId}`) || "[]"));

      } catch (err) {
        console.warn("Offline loading PLACEX data:", err);
        setProfile(JSON.parse(localStorage.getItem(`placex_profile_${userId}`) || "null"));
        setDigitalTwin(JSON.parse(localStorage.getItem(`placex_twin_${userId}`) || "null"));
        setRisk(JSON.parse(localStorage.getItem(`placex_risk_${userId}`) || "null"));
        setRoadmap(localStorage.getItem(`placex_roadmap_${userId}`) || "");
        setDailyTasks(JSON.parse(localStorage.getItem(`placex_tasks_${userId}`) || "[]"));
        setPredictions(JSON.parse(localStorage.getItem(`placex_predictions_${userId}`) || "[]"));
      }
    };

    loadPlacexData();
  }, [currentUser]);

  // Onboarding Form Save handler
  const handleSaveProfile = async (profileData: Omit<StudentPlacementProfile, "createdAt">) => {
    if (!currentUser) return;
    const userId = currentUser.userId;
    setLoadingProfile(true);

    try {
      const fullProfile: StudentPlacementProfile = {
        ...profileData,
        createdAt: new Date().toISOString()
      };

      // 1. Fetch Digital Twin from backend
      const twinRes = await fetch("/api/placex/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: fullProfile })
      });
      if (!twinRes.ok) throw new Error("Twin generation failed");
      const twinData = await twinRes.json();

      // 2. Fetch Roadmap from backend
      const rmRes = await fetch("/api/placex/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: fullProfile, twin: twinData })
      });
      if (!rmRes.ok) throw new Error("Roadmap generation failed");
      const rmData = await rmRes.json();

      // 3. Fetch Daily Tasks from backend
      const taskRes = await fetch("/api/placex/daily-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: fullProfile, twin: twinData })
      });
      if (!taskRes.ok) throw new Error("Daily tasks formulation failed");
      const taskData = await taskRes.json();

      const tasksList: DailyTask[] = (taskData.tasks || []).map((t: any) => ({
        taskId: "tsk_" + Math.random().toString(36).substring(2, 11),
        userId,
        text: t.text,
        completed: t.completed,
        createdAt: new Date().toISOString()
      }));

      // Calculate initial risk
      const initialRisk: PlacementRisk = {
        userId,
        riskLevel: twinData.riskLevel || "MEDIUM",
        reasons: twinData.reasons || ["Evaluate coding benchmarks", "Solve quant drills"],
        daysRemaining: twinData.daysRemaining || 90,
        updatedAt: new Date().toISOString()
      };

      // Set state variables
      setProfile(fullProfile);
      setDigitalTwin(twinData);
      setRoadmap(rmData.roadmap);
      setDailyTasks(tasksList);
      setRisk(initialRisk);

      // Save locally
      localStorage.setItem(`placex_profile_${userId}`, JSON.stringify(fullProfile));
      localStorage.setItem(`placex_twin_${userId}`, JSON.stringify(twinData));
      localStorage.setItem(`placex_roadmap_${userId}`, rmData.roadmap);
      localStorage.setItem(`placex_tasks_${userId}`, JSON.stringify(tasksList));
      localStorage.setItem(`placex_risk_${userId}`, JSON.stringify(initialRisk));

      // Sync to disk
      await Promise.all([
        fetch(`/api/storage/${userId}/placex_profile_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fullProfile)
        }),
        fetch(`/api/storage/${userId}/placex_twin_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(twinData)
        }),
        fetch(`/api/storage/${userId}/placex_roadmap_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roadmap: rmData.roadmap })
        }),
        fetch(`/api/storage/${userId}/placex_tasks_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(tasksList)
        }),
        fetch(`/api/storage/${userId}/placex_risk_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(initialRisk)
        })
      ]);

      setActiveTab("dashboard");
    } catch (err) {
      console.error("Failed to complete strategist profile onboarding:", err);
    } finally {
      setLoadingProfile(false);
    }
  };

  // Toggle Task Completion
  const handleToggleTask = async (taskId: string) => {
    if (!currentUser) return;
    const userId = currentUser.userId;
    const updated = dailyTasks.map(t => t.taskId === taskId ? { ...t, completed: !t.completed } : t);
    setDailyTasks(updated);

    localStorage.setItem(`placex_tasks_${userId}`, JSON.stringify(updated));
    await fetch(`/api/storage/${userId}/placex_tasks_${userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updated)
    });
  };

  // Re-plan Daily Tasks
  const handleGenerateDailyTasks = async () => {
    if (!profile || !currentUser) return;
    const userId = currentUser.userId;
    setGeneratingTasks(true);

    try {
      const res = await fetch("/api/placex/daily-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, twin: digitalTwin })
      });
      if (!res.ok) throw new Error("Daily planner api failure");
      const data = await res.json();

      const tasksList = (data.tasks || []).map((t: any) => ({
        taskId: "tsk_" + Math.random().toString(36).substring(2, 11),
        userId,
        text: t.text,
        completed: t.completed,
        createdAt: new Date().toISOString()
      }));

      setDailyTasks(tasksList);
      localStorage.setItem(`placex_tasks_${userId}`, JSON.stringify(tasksList));
      await fetch(`/api/storage/${userId}/placex_tasks_${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tasksList)
      });
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingTasks(false);
    }
  };

  // Evaluate Resume Readiness
  const handlePredictReadiness = async (resumeText: string) => {
    if (!profile || !currentUser) return;
    const userId = currentUser.userId;
    setLoadingReadiness(true);

    try {
      const res = await fetch("/api/placex/predict-readiness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, profile })
      });
      if (!res.ok) throw new Error("Predictor agent failure");
      const data = await res.json();

      setPredictions(data.predictions);
      localStorage.setItem(`placex_predictions_${userId}`, JSON.stringify(data.predictions));
      await fetch(`/api/storage/${userId}/placex_predictions_${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data.predictions)
      });
    } catch (err) {
      console.error(err);
      throw err;
    } finally {
      setLoadingReadiness(false);
    }
  };

  const handlePredictCustomCompany = async (resumeText: string, companyName: string) => {
    if (!profile || !currentUser) return;
    const userId = currentUser.userId;
    try {
      const res = await fetch("/api/placex/predict-company", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, profile, companyName })
      });
      if (!res.ok) throw new Error("Custom prediction request failed");
      const newPrediction = await res.json();
      
      setPredictions(prev => {
        const filtered = prev.filter(p => p.company.toLowerCase() !== companyName.toLowerCase());
        const updated = [newPrediction, ...filtered];
        
        localStorage.setItem(`placex_predictions_${userId}`, JSON.stringify(updated));
        fetch(`/api/storage/${userId}/placex_predictions_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updated)
        }).catch(err => console.error("Failed to persist custom prediction:", err));
        
        return updated;
      });
    } catch (err) {
      console.error(err);
      throw err;
    }
  };

  // Sync stats updates
  const handleUpdateStats = async (
    leetcodeSolved: number,
    accuracy: number,
    aptitudeScore: "Weak" | "Medium" | "Strong",
    dbmsScore: "Weak" | "Medium" | "Strong"
  ) => {
    if (!profile || !digitalTwin || !currentUser) return;
    const userId = currentUser.userId;
    setLoadingStats(true);

    try {
      const updatedTwin: DigitalTwin = {
        ...digitalTwin,
        stats: {
          leetcodeSolved,
          accuracy,
          aptitudeScore,
          dbmsScore
        },
        updatedAt: new Date().toISOString()
      };

      const cgpa = profile.cgpa;
      const riskLevel = (cgpa < 7.5 || leetcodeSolved < 40 || accuracy < 45) ? "HIGH" : (cgpa < 8.2 || leetcodeSolved < 100) ? "MEDIUM" : "LOW";
      const reasons: string[] = [];
      if (leetcodeSolved < 75) reasons.push("Low LeetCode count. Solve at least 120+ to unlock tier-1 product offers.");
      if (accuracy < 60) reasons.push("Solve accuracy is below 60%. Study explanations carefully.");
      if (aptitudeScore === "Weak") reasons.push("Aptitude test scores require speed drill revision.");
      if (dbmsScore === "Weak") reasons.push("DBMS founds (Normal forms, transactions) need study.");
      if (reasons.length === 0) reasons.push("Prepare optimally. Complete regular mock simulation rounds.");

      const updatedRisk: PlacementRisk = {
        userId,
        riskLevel,
        reasons,
        daysRemaining: risk?.daysRemaining || 90,
        updatedAt: new Date().toISOString()
      };

      setDigitalTwin(updatedTwin);
      setRisk(updatedRisk);

      localStorage.setItem(`placex_twin_${userId}`, JSON.stringify(updatedTwin));
      localStorage.setItem(`placex_risk_${userId}`, JSON.stringify(updatedRisk));

      await Promise.all([
        fetch(`/api/storage/${userId}/placex_twin_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedTwin)
        }),
        fetch(`/api/storage/${userId}/placex_risk_${userId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedRisk)
        })
      ]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingStats(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center text-neutral-300 gap-4">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
        <span className="text-sm font-medium tracking-wide text-neutral-400 font-mono">Initializing Career Copilot Workspace...</span>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <LoginRegisterView
        loginWithEmail={loginWithEmail}
        registerWithEmail={registerWithEmail}
        loginWithGoogle={loginWithGoogle}
        isFirebaseActive={isFirebaseActive}
      />
    );
  }

  return (
    <div className={`min-h-screen bg-bg-workspace text-text-main font-sans flex flex-col md:flex-row relative ${currentThemeMode === "light" ? "light-theme" : ""}`}>
      
      {/* Mobile Top Navigation */}
      <div className="md:hidden flex items-center justify-between border-b border-border-main bg-bg-side px-6 py-4 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <GraduationCap className="w-6 h-6 text-brand-text" />
          <span className="font-extrabold text-text-main text-sm tracking-tight">PLACEX AI Copilot</span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="text-text-desc hover:text-brand-text cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <aside className={`md:w-64 border-r border-border-main bg-bg-side sticky top-0 h-screen shrink-0 text-text-desc md:flex flex-col justify-between pt-8 pb-6 px-4 z-40 transition-transform ${
        mobileMenuOpen ? "fixed inset-y-0 left-0 w-3/4 flex translate-x-0" : "hidden md:translate-x-0"
      }`}>
        <div className="space-y-8 flex flex-col h-full justify-between">
          <div className="space-y-8">
            <div className="flex items-center gap-2.5 px-3">
              <div className="w-9 h-9 bg-brand-accent-muted border border-brand-accent-border rounded-xl flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-brand-text" />
              </div>
              <div className="leading-tight">
                <div className="font-sans font-black text-white text-sm tracking-tight">PLACEX AI</div>
                <div className="text-[10px] text-neutral-500 font-mono">Career Copilot Hub</div>
              </div>
            </div>

            {/* Navigation Buttons */}
            <nav className="space-y-1.5" id="navigation-rail">
              <button
                onClick={() => { setActiveTab("dashboard"); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "dashboard"
                    ? "bg-brand-accent text-neutral-950" 
                    : "hover:bg-neutral-800 text-neutral-400 hover:text-neutral-100"
                }`}
              >
                <Layers className="w-4.5 h-4.5 shrink-0" />
                <span>Dashboard Twin</span>
              </button>

              <button
                onClick={() => { setActiveTab("strategist"); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "strategist" 
                    ? "bg-brand-accent text-neutral-950" 
                    : "hover:bg-neutral-800 text-neutral-400 hover:text-neutral-100"
                }`}
              >
                <Sparkles className="w-4.5 h-4.5 shrink-0" />
                <span>Placement Strategist</span>
              </button>

              <button
                onClick={() => { setActiveTab("roadmap"); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "roadmap"
                    ? "bg-brand-accent text-neutral-950" 
                    : "hover:bg-neutral-800 text-neutral-400 hover:text-neutral-100"
                }`}
              >
                <Calendar className="w-4.5 h-4.5 shrink-0" />
                <span>Roadmap & Planner</span>
              </button>

              <button
                onClick={() => { setActiveTab("predictor"); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "predictor"
                    ? "bg-brand-accent text-neutral-950" 
                    : "hover:bg-neutral-800 text-neutral-400 hover:text-neutral-100"
                }`}
              >
                <Building2 className="w-4.5 h-4.5 shrink-0" />
                <span>Company Predictor</span>
              </button>

              <button
                onClick={() => { setActiveTab("simulator"); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "simulator"
                    ? "bg-brand-accent text-neutral-950" 
                    : "hover:bg-neutral-800 text-neutral-400 hover:text-neutral-100"
                }`}
              >
                <Award className="w-4.5 h-4.5 shrink-0" />
                <span>Interview Simulator</span>
              </button>

              <button
                onClick={() => { setActiveTab("profile"); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "profile" 
                    ? "bg-brand-accent text-neutral-950" 
                    : "hover:bg-neutral-800 text-neutral-400 hover:text-neutral-100"
                }`}
              >
                <User className="w-4.5 h-4.5 shrink-0" />
                <span>Profile & Settings</span>
              </button>
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="border-t border-neutral-800 pt-4 space-y-3">
            <div className="flex items-center gap-2 px-2 py-1.5 bg-neutral-950/20 border border-neutral-800/40 rounded-xl">
              <div className="w-7 h-7 bg-brand-accent-muted border border-brand-accent-border rounded-full flex items-center justify-center shrink-0">
                <User className="w-3.5 h-3.5 text-brand-text animate-pulse" />
              </div>
              <div className="min-w-0 flex-1 leading-none">
                <div className="text-[11px] font-bold text-neutral-100 truncate font-sans">
                  {currentUser.displayName}
                </div>
                <div className="text-[9px] text-neutral-500 truncate font-mono">
                  {currentUser.email}
                </div>
              </div>
            </div>

            <button
              onClick={logout}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 hover:bg-red-500/10 hover:text-red-400 text-neutral-500 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out Session</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <main className="flex-1 min-w-0 md:h-screen md:overflow-y-auto px-6 py-8 md:px-12 md:py-10">
        
        {/* Loading Overlay */}
        {loadingProfile && (
          <div className="fixed inset-0 bg-neutral-950/90 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-6 text-center space-y-6">
            <div className="relative">
              <Loader2 className="w-12 h-12 text-emerald-400 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-yellow-400 animate-pulse" />
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-neutral-100">Synthesizing Digital Twin & Roadmap</h3>
              <p className="text-xs text-emerald-400 font-mono font-medium tracking-wide">
                Agent loop executing profiling, risk detection, and scheduling...
              </p>
            </div>
          </div>
        )}

        <div className="max-w-5xl mx-auto space-y-6">
          {activeTab === "dashboard" && (
            <Dashboard
              currentUser={currentUser}
              profile={profile}
              digitalTwin={digitalTwin}
              risk={risk}
              onNavigateToStrategist={() => setActiveTab("strategist")}
              onUpdateStats={handleUpdateStats}
              loadingStats={loadingStats}
            />
          )}

          {activeTab === "strategist" && (
            <PlacementStrategist
              currentProfile={profile}
              onSaveProfile={handleSaveProfile}
              loading={loadingProfile}
            />
          )}

          {activeTab === "roadmap" && (
            <WorkspaceArena
              profile={profile}
              digitalTwin={digitalTwin}
              roadmap={roadmap}
              dailyTasks={dailyTasks}
              onToggleTask={handleToggleTask}
              onGenerateDailyTasks={handleGenerateDailyTasks}
              generatingTasks={generatingTasks}
            />
          )}

          {activeTab === "predictor" && (
            <CompanyPredictor
              profile={profile}
              predictions={predictions}
              onPredictReadiness={handlePredictReadiness}
              onPredictCustomCompany={handlePredictCustomCompany}
              loading={loadingReadiness}
            />
          )}

          {activeTab === "simulator" && (
            <InterviewSimulator
              profile={profile}
              digitalTwin={digitalTwin}
              predictions={predictions}
            />
          )}

          {activeTab === "profile" && (
            <div className="space-y-8 animate-fade-in" id="settings-view">
              <div className="bg-neutral-900 border border-neutral-800 p-6 md:p-8 rounded-3xl max-w-xl mx-auto space-y-6">
                <div className="space-y-1">
                  <h2 className="text-xl font-extrabold text-neutral-100 tracking-tight">Copilot Theme Configuration</h2>
                  <p className="text-neutral-400 text-xs">
                    Configure theme presets and dark/light color mappings.
                  </p>
                </div>

                <div className="space-y-4 text-xs">
                  {/* Theme Mode Toggle */}
                  <div className="flex items-center justify-between p-3.5 bg-neutral-950/40 border border-neutral-850 rounded-xl">
                    <span className="font-bold text-neutral-300">Light / Dark Theme Mode</span>
                    <button
                      onClick={() => setCurrentThemeMode(currentThemeMode === "light" ? "dark" : "light")}
                      className="p-2 bg-neutral-900 border border-neutral-800 text-brand-text hover:text-brand-accent-hover rounded-lg transition-colors cursor-pointer"
                    >
                      {currentThemeMode === "light" ? <Moon className="w-4.5 h-4.5" /> : <Sun className="w-4.5 h-4.5" />}
                    </button>
                  </div>

                  {/* Accent Color Themes */}
                  <div className="space-y-2">
                    <label className="block text-[9px] font-bold text-neutral-500 uppercase tracking-wide">Interface Accent Palette</label>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.keys(STUDY_THEMES).map((themeName) => (
                        <button
                          key={themeName}
                          onClick={() => {
                            setCurrentTheme(themeName as any);
                            if (typeof localStorage !== "undefined") {
                              localStorage.setItem("study_app_theme_choice", themeName);
                            }
                          }}
                          className={`py-2 text-[10px] font-bold rounded-xl border transition-all cursor-pointer ${
                            currentTheme === themeName
                              ? "bg-brand-accent text-neutral-950 border-transparent"
                              : "bg-neutral-950 border-neutral-850 text-neutral-400 hover:text-neutral-200"
                          }`}
                        >
                          {themeName.charAt(0).toUpperCase() + themeName.slice(1)} Preset
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
