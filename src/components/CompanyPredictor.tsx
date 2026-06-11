import React, { useState } from "react";
import { 
  Sparkles, 
  FileText, 
  Upload, 
  Loader2, 
  TrendingUp, 
  CheckCircle,
  HelpCircle,
  Building2,
  AlertCircle
} from "lucide-react";
import { StudentPlacementProfile, CompanyReadiness } from "../types";

interface CompanyPredictorProps {
  profile: StudentPlacementProfile | null;
  predictions: CompanyReadiness[];
  onPredictReadiness: (resumeText: string) => Promise<void>;
  onPredictCustomCompany: (resumeText: string, companyName: string) => Promise<void>;
  loading: boolean;
}

export default function CompanyPredictor({
  profile,
  predictions,
  onPredictReadiness,
  onPredictCustomCompany,
  loading
}: CompanyPredictorProps) {
  const [resumeText, setResumeText] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [parsing, setParsing] = useState(false);
  const [searchCompany, setSearchCompany] = useState("");
  const [searchingCompany, setSearchingCompany] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeText.trim()) {
      setErrorMsg("Please paste or upload your resume text to evaluate.");
      return;
    }
    setErrorMsg("");
    try {
      await onPredictReadiness(resumeText);
    } catch (err) {
      setErrorMsg("Failed to predict readiness scores. Please try again.");
    }
  };

  const handleSearchCompany = async () => {
    if (!searchCompany.trim() || !resumeText.trim()) return;
    setSearchingCompany(true);
    setErrorMsg("");
    try {
      await onPredictCustomCompany(resumeText, searchCompany.trim());
      setSearchCompany("");
    } catch (err) {
      setErrorMsg("Failed to predict custom company readiness. Please try again.");
    } finally {
      setSearchingCompany(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsing(true);
    setErrorMsg("");

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = (reader.result as string).split(",")[1];
        const res = await fetch("/api/placex/parse-resume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileData: base64, fileName: file.name })
        });

        if (res.ok) {
          const data = await res.json();
          if (data.text) {
            setResumeText(data.text);
          } else {
            setErrorMsg("Extracted text was empty.");
          }
        } else {
          const errData = await res.json();
          setErrorMsg(errData.error || "Failed to parse the file.");
        }
      } catch (err) {
        console.error("Error parsing resume file:", err);
        setErrorMsg("An error occurred while uploading and parsing the file.");
      } finally {
        setParsing(false);
      }
    };

    reader.onerror = () => {
      setErrorMsg("Failed to read file.");
      setParsing(false);
    };

    reader.readAsDataURL(file);
  };

  const handleSimulateResume = () => {
    if (!profile) return;
    const mockResume = `=== RESUME: ${profile.dreamRole} CANDIDATE ===
Name: Student Candidate
Branch: ${profile.branch} | CGPA: ${profile.cgpa}
Graduation: ${profile.expectedGraduation}

SKILLS:
Languages: ${profile.programmingLanguages.join(", ")}
DSA Level: ${profile.currentDsaLevel}
CS Core: DBMS, Operating Systems, Computer Networks

PROJECTS:
1. ${profile.projects.split(";")[0] || "Placement Portfolio Web Application"}
   - Developed using ${profile.programmingLanguages[0] || "Modern Stack"}. Optimized data retrieval and latency.
   - Built analytical dashboard and user activity triggers.

CERTIFICATIONS:
- ${profile.certifications.split(",")[0] || "Google Software Engineering Certificate"}
`;
    setResumeText(mockResume);
    setErrorMsg("");
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-400 stroke-emerald-500 border-emerald-500/20 bg-emerald-500/5";
    if (score >= 60) return "text-yellow-400 stroke-yellow-500 border-yellow-500/20 bg-yellow-500/5";
    return "text-rose-400 stroke-rose-500 border-rose-500/20 bg-rose-500/5";
  };

  if (!profile) {
    return (
      <div className="bg-bg-card border border-border-main rounded-3xl p-8 text-center space-y-5 max-w-md mx-auto my-12 animate-fade-in">
        <div className="w-14 h-14 bg-brand-accent-muted border border-brand-accent-border rounded-2xl flex items-center justify-center mx-auto text-brand-text">
          <Building2 className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-black text-text-main tracking-tight">Setup Profile First</h3>
          <p className="text-xs text-text-muted leading-relaxed">
            Please configure your career profile in the Placement Strategist tab to unlock the company readiness predictor.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in" id="predictor-root">
      
      {/* Header Panel */}
      <div className="text-center space-y-2 max-w-md mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-brand-accent-border bg-brand-accent-muted text-brand-text text-[10px] font-bold uppercase tracking-wider">
          <Building2 className="w-3.5 h-3.5" />
          <span>Company Readiness Predictor</span>
        </div>
        <h2 className="text-2xl font-black text-text-main font-sans tracking-tight">
          Hiring Odds & Gap Evaluation
        </h2>
        <p className="text-xs text-text-muted leading-relaxed">
          Upload or paste your resume details. Our agent reads your skills and predicts your hiring readiness for TCS, Infosys, Amazon, and Google.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* LEFT COLUMN: Input Resume Pane (5/12 width) */}
        <div className="lg:col-span-5 bg-bg-card border border-border-main p-5 rounded-2xl flex flex-col justify-between shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-border-main pb-3 shrink-0">
            <div className="flex items-center gap-2">
              <FileText className="w-4.5 h-4.5 text-brand-text" />
              <span className="font-bold text-neutral-200 text-xs uppercase tracking-wider">Paste Resume Contents</span>
            </div>
            
            <label className="flex items-center gap-1.5 px-2.5 py-1 bg-neutral-900 border border-neutral-850 hover:border-neutral-700 text-neutral-400 hover:text-brand-text text-[10px] font-bold rounded-lg cursor-pointer transition-all">
              <Upload className="w-3.5 h-3.5" />
              <span>{parsing ? "Parsing File..." : "Upload PDF / DOCX"}</span>
              <input
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleFileUpload}
                disabled={parsing || loading}
                className="hidden"
              />
            </label>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl font-medium animate-shake">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex-1 flex flex-col space-y-4">
            <textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your raw resume text here (including Skills, Projects, and Work History)..."
              disabled={loading}
              className="flex-1 w-full min-h-[300px] bg-neutral-950 border border-border-main p-4 rounded-xl outline-none focus:border-brand-accent text-neutral-300 text-xs font-mono resize-none leading-relaxed"
            />

            <div className="flex gap-2 shrink-0 text-xs">
              <button
                type="button"
                onClick={handleSimulateResume}
                disabled={loading}
                className="flex-1 py-2 bg-neutral-900 border border-neutral-850 hover:border-neutral-700 text-neutral-300 font-bold rounded-xl transition-all cursor-pointer"
              >
                Auto-Fill from Profile
              </button>
              
              <button
                type="submit"
                disabled={loading || !resumeText.trim()}
                className="flex-1 py-2 bg-brand-accent hover:bg-brand-accent-hover disabled:bg-neutral-800 text-neutral-950 disabled:text-neutral-500 font-black rounded-xl transition-all shadow-md shadow-brand-accent-glow cursor-pointer flex items-center justify-center gap-1.5"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Predict Odds</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN: Output Readiness Predictions (7/12 width) */}
        <div className="lg:col-span-7 bg-bg-card border border-border-main p-5 rounded-2xl flex flex-col justify-between shadow-sm space-y-4">
          <div className="flex flex-col space-y-3 border-b border-border-main pb-3 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4.5 h-4.5 text-brand-text" />
                <span className="font-bold text-neutral-200 text-xs uppercase tracking-wider">Hiring Readiness Scorecard</span>
              </div>
              <span className="text-[10px] text-text-muted">Target Company Breakdown</span>
            </div>

            {/* Custom Company Evaluation Search Bar */}
            <div className="flex gap-2">
              <input
                type="text"
                value={searchCompany}
                onChange={(e) => setSearchCompany(e.target.value)}
                placeholder="Search other preferred companies (e.g. Microsoft, Netflix)..."
                className="flex-1 bg-neutral-950 border border-border-800 px-3 py-1.5 rounded-xl text-[11px] outline-none focus:border-brand-accent text-neutral-300 placeholder-neutral-600 font-sans"
                disabled={loading || searchingCompany || !resumeText.trim()}
              />
              <button
                type="button"
                onClick={handleSearchCompany}
                disabled={loading || searchingCompany || !searchCompany.trim() || !resumeText.trim()}
                className="px-3 py-1.5 bg-brand-accent hover:bg-brand-accent-hover disabled:bg-neutral-900 text-neutral-950 disabled:text-neutral-500 font-bold rounded-xl text-[11px] transition-colors cursor-pointer flex items-center gap-1 shadow-md shadow-brand-accent-glow"
              >
                {searchingCompany ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                <span>Evaluate</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 no-scrollbar pr-1">
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-text-muted space-y-4 py-20">
                <Loader2 className="w-10 h-10 text-brand-text animate-spin" />
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold text-neutral-100">Predictor Agent running analysis</h4>
                  <p className="text-[10px] text-brand-text font-mono">Comparing resume keywords against target recruitment thresholds...</p>
                </div>
              </div>
            ) : predictions.length > 0 ? (
              <div className="grid grid-cols-1 gap-4">
                {predictions.map((p, idx) => {
                  const scoreColorClass = getScoreColor(p.readiness);
                  return (
                    <div 
                      key={idx}
                      className={`p-4 border rounded-xl flex flex-col md:flex-row gap-4 items-start md:items-center ${scoreColorClass.split(" ").slice(2).join(" ")} border`}
                    >
                      {/* Company Name and Circular progress */}
                      <div className="flex items-center gap-4 shrink-0">
                        <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                          {/* Radial Progress Ring SVG */}
                          <svg className="w-full h-full transform -rotate-90">
                            <circle
                              cx="28"
                              cy="28"
                              r="24"
                              className="stroke-neutral-800"
                              strokeWidth="4"
                              fill="transparent"
                            />
                            <circle
                              cx="28"
                              cy="28"
                              r="24"
                              className={scoreColorClass.split(" ")[1]}
                              strokeWidth="4"
                              fill="transparent"
                              strokeDasharray={150.7}
                              strokeDashoffset={150.7 - (150.7 * p.readiness) / 100}
                              strokeLinecap="round"
                            />
                          </svg>
                          <span className="absolute font-mono font-black text-xs text-neutral-100">
                            {p.readiness}%
                          </span>
                        </div>
                        
                        <div>
                          <h4 className="font-extrabold text-sm text-neutral-200">{p.company}</h4>
                          <span className="text-[9px] text-neutral-500 font-mono">
                            {p.company === "TCS" || p.company === "Infosys" ? "Mass Recruiter" : "Product Tier"}
                          </span>
                        </div>
                      </div>

                      {/* Explanation Feedback */}
                      <div className="flex-1 text-[11px] text-text-desc leading-relaxed">
                        {p.explanation}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4 py-20">
                <Building2 className="w-12 h-12 text-neutral-800" />
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-neutral-300 font-sans">No readiness metrics generated</h4>
                  <p className="text-[10px] text-text-muted max-w-[240px] mx-auto leading-relaxed">
                    Paste your resume and click "Predict Odds" on the left to evaluate your profile readiness scores.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
