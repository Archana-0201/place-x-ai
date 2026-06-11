import React, { useState } from "react";
import { 
  GraduationCap, 
  Mail, 
  Lock, 
  User, 
  Sparkles, 
  ArrowRight, 
  Loader2, 
  ShieldAlert,
  Flame,
  Brain,
  Layers
} from "lucide-react";
import { UserProfile } from "../types";

interface LoginRegisterViewProps {
  loginWithEmail: (email: string, password?: string, displayName?: string) => Promise<{ success: boolean; error?: string; mode: "firebase" | "offline" }>;
  registerWithEmail: (email: string, password?: string, displayName?: string, learningPreferences?: UserProfile["learningPreferences"]) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<void>;
  isFirebaseActive: boolean;
}

export default function LoginRegisterView({
  loginWithEmail,
  registerWithEmail,
  loginWithGoogle,
  isFirebaseActive,
}: LoginRegisterViewProps) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  
  // Registration preferences
  const [pace, setPace] = useState<"slow" | "medium" | "fast">("medium");
  const [style, setStyle] = useState<"visual" | "textual" | "interactive">("interactive");
  const [interests, setInterests] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Handle Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMsg("Please fill in all credentials.");
      return;
    }
    if (isRegister && !displayName.trim()) {
      setErrorMsg("Please enter a display name.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      if (isRegister) {
        const res = await registerWithEmail(email, password, displayName, {
          pace,
          style,
          interests
        });
        if (res.success) {
          setSuccessMsg("Account created! Redirecting to study room...");
        } else {
          setErrorMsg(res.error || "Failed to create account. Email may already be in use.");
        }
      } else {
        const res = await loginWithEmail(email, password);
        if (res.success) {
          setSuccessMsg("Success! Access granted.");
        } else {
          setErrorMsg(res.error || "Authentication failed. Please verify credentials.");
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected network error occurred.");
    } finally {
      setLoading(false);
    }
  };

  // Pre-fill Recruiter details
  const handleRecruiterLogin = async () => {
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");
    
    const recruiterEmail = "demo@gmail.com";
    const recruiterPassword = "demo123";

    setEmail(recruiterEmail);
    setPassword(recruiterPassword);
    setIsRegister(false);

    try {
      const res = await loginWithEmail(recruiterEmail, recruiterPassword);
      if (res.success) {
        setSuccessMsg("Access Granted! Welcome Guest.");
      } else {
        setErrorMsg(res.error || "Recruiter pre-fill failed.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Could not reach the authentication database.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col justify-center items-center p-4 sm:p-6 md:p-8 font-sans relative overflow-hidden">
      
      {/* Dynamic Background Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Auth Box Container */}
      <div className="w-full max-w-lg bg-neutral-900 border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6 relative z-10 shadow-2xl backdrop-blur-md">
        
        {/* Brand Banner */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl flex items-center justify-center mx-auto shadow-lg animate-pulse">
            <GraduationCap className="w-7 h-7 text-emerald-400" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-neutral-100 tracking-tight">
            Personalized Study AI
          </h1>
          <p className="text-xs text-neutral-400 max-w-xs mx-auto leading-relaxed">
            Enter your credentials to manage summaries, flashcards, quizzes, and chat with Socratic AI tutors.
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-neutral-950 p-1 border border-neutral-800 rounded-2xl">
          <button
            onClick={() => { setIsRegister(false); setErrorMsg(""); }}
            className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              !isRegister 
                ? "bg-neutral-800 text-neutral-100 border border-neutral-700 shadow-md" 
                : "text-neutral-500 hover:text-neutral-300"
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setIsRegister(true); setErrorMsg(""); }}
            className={`flex-1 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              isRegister 
                ? "bg-neutral-800 text-neutral-100 border border-neutral-700 shadow-md" 
                : "text-neutral-500 hover:text-neutral-300"
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Success/Error Alerts */}
        {errorMsg && (
          <div className="p-4 bg-red-500/10 border border-red-500/30 text-red-400 text-xs sm:text-sm rounded-2xl flex items-center gap-3 animate-shake">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs sm:text-sm rounded-2xl flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-yellow-400 animate-pulse shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Main Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
          
          {/* Registration Extra Field: Display Name */}
          {isRegister && (
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Full Name</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full bg-neutral-950 border border-neutral-800 hover:border-neutral-700 focus:border-emerald-500 text-neutral-200 pl-10 pr-3.5 py-3 rounded-xl outline-none transition-all"
                />
              </div>
            </div>
          )}

          {/* Email Address */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Email Address</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. janesmith@example.com"
                className="w-full bg-neutral-950 border border-neutral-800 hover:border-neutral-700 focus:border-emerald-500 text-neutral-200 pl-10 pr-3.5 py-3 rounded-xl outline-none transition-all"
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Secure Password</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-500">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isRegister ? "Minimum 6 characters" : "Enter account password"}
                className="w-full bg-neutral-950 border border-neutral-800 hover:border-neutral-700 focus:border-emerald-500 text-neutral-200 pl-10 pr-3.5 py-3 rounded-xl outline-none transition-all"
              />
            </div>
          </div>

          {/* Registration Preferences Options */}
          {isRegister && (
            <div className="space-y-3 pt-2 border-t border-neutral-800/80">
              <span className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Learning Customization</span>
              
              <div className="grid grid-cols-2 gap-3">
                {/* Study Pace Dropdown */}
                <div className="space-y-1">
                  <label className="block text-[9px] text-neutral-500 font-bold uppercase">Study Pace</label>
                  <select
                    value={pace}
                    onChange={(e: any) => setPace(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 text-neutral-300 text-xs px-2 py-2 rounded-xl outline-none"
                  >
                    <option value="slow">Slow & Detailed</option>
                    <option value="medium">Balanced & Normal</option>
                    <option value="fast">Fast & Summary-only</option>
                  </select>
                </div>

                {/* Cognitive Style Dropdown */}
                <div className="space-y-1">
                  <label className="block text-[9px] text-neutral-500 font-bold uppercase">Study Style</label>
                  <select
                    value={style}
                    onChange={(e: any) => setStyle(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 text-neutral-300 text-xs px-2 py-2 rounded-xl outline-none"
                  >
                    <option value="textual">Text summaries and guides</option>
                    <option value="interactive">Interactive quizzes and tests</option>
                    <option value="visual">Visual memory flashcards</option>
                  </select>
                </div>
              </div>

              {/* Interests Input */}
              <div className="space-y-1">
                <label className="block text-[9px] text-neutral-500 font-bold uppercase">Study Goals / Focus Areas</label>
                <input
                  type="text"
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                  placeholder="e.g. Master Chemistry, Biology finals"
                  className="w-full bg-neutral-950 border border-neutral-800 text-neutral-300 text-xs px-3 py-2 rounded-xl outline-none"
                />
              </div>
            </div>
          )}

          {/* Submit Trigger */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 disabled:bg-neutral-800 text-neutral-950 disabled:text-neutral-600 text-xs sm:text-sm font-black rounded-xl cursor-pointer transition-all flex items-center justify-center gap-2 shadow-lg"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing Profile...</span>
              </>
            ) : (
              <>
                <span>{isRegister ? "Create Account & Start Study" : "Sign In to Study Room"}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Firebase Google Auth Button */}
        {isFirebaseActive && (
          <div className="space-y-3 pt-3 border-t border-neutral-800">
            <button
              onClick={loginWithGoogle}
              className="w-full py-2 bg-neutral-950 border border-neutral-850 text-neutral-300 hover:text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Continue with Google Sync</span>
            </button>
          </div>
        )}

        {/* Demo Preview Credentials Container */}
        {!isRegister && (
          <div className="bg-neutral-950/60 border border-neutral-800/80 rounded-2xl p-4 space-y-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-xs text-neutral-400 font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-yellow-500" />
              <span>Quick Demo Access</span>
            </div>
            
            <div className="text-[11px] text-neutral-500 leading-normal max-w-xs mx-auto">
              Pre-fill the login form with standard seed credentials.
            </div>

            <div className="bg-neutral-900 border border-neutral-850 p-2.5 rounded-xl inline-flex flex-col sm:flex-row items-center gap-3 text-[10px] font-mono text-neutral-400 max-w-full justify-center">
              <div>
                <span className="text-neutral-500">Email:</span> <span className="text-emerald-400 select-all">demo@gmail.com</span>
              </div>
              <div className="hidden sm:block text-neutral-700">|</div>
              <div>
                <span className="text-neutral-500">Password:</span> <span className="text-emerald-400 select-all">demo123</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRecruiterLogin}
              disabled={loading}
              className="w-full py-2.5 bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 hover:border-neutral-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <span>Auto-Fill Demo Profile</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
