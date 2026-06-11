import React, { useState } from "react";
import { 
  Sparkles, 
  GraduationCap, 
  Code, 
  Clock, 
  ArrowRight, 
  ArrowLeft, 
  Save, 
  Loader2,
  CheckCircle2
} from "lucide-react";
import { StudentPlacementProfile } from "../types";

interface PlacementStrategistProps {
  currentProfile: StudentPlacementProfile | null;
  onSaveProfile: (profile: Omit<StudentPlacementProfile, "createdAt">) => Promise<void>;
  loading: boolean;
}

export default function PlacementStrategist({
  currentProfile,
  onSaveProfile,
  loading
}: PlacementStrategistProps) {
  const [step, setStep] = useState<number>(1);
  const [formData, setFormData] = useState({
    branch: currentProfile?.branch || "",
    cgpa: currentProfile?.cgpa ? String(currentProfile.cgpa) : "",
    expectedGraduation: currentProfile?.expectedGraduation || "",
    dreamRole: currentProfile?.dreamRole || "",
    dreamCompanies: currentProfile?.dreamCompanies?.join(", ") || "",
    currentDsaLevel: currentProfile?.currentDsaLevel || "Intermediate",
    programmingLanguages: currentProfile?.programmingLanguages?.join(", ") || "",
    projects: currentProfile?.projects || "",
    certifications: currentProfile?.certifications || "",
    leetcodeProfile: currentProfile?.leetcodeProfile || "",
    githubProfile: currentProfile?.githubProfile || "",
    dailyAvailableHours: currentProfile?.dailyAvailableHours ? String(currentProfile.dailyAvailableHours) : "3",
    placementTimeline: currentProfile?.placementTimeline || "3 months"
  });

  const [errorMsg, setErrorMsg] = useState("");
  const [success, setSuccess] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setErrorMsg("");
  };

  const handleNext = () => {
    // Basic validation
    if (step === 1) {
      if (!formData.branch || !formData.cgpa || !formData.expectedGraduation || !formData.dreamRole || !formData.dreamCompanies) {
        setErrorMsg("Please fill out all academic and target role details.");
        return;
      }
      const parsedCgpa = parseFloat(formData.cgpa);
      if (isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 10) {
        setErrorMsg("Please enter a valid CGPA between 0.0 and 10.0.");
        return;
      }
    }
    if (step === 2) {
      if (!formData.programmingLanguages || !formData.projects) {
        setErrorMsg("Please provide your programming languages and projects.");
        return;
      }
    }
    setStep(prev => prev + 1);
  };

  const handlePrev = () => {
    setStep(prev => prev - 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.dailyAvailableHours || !formData.placementTimeline) {
      setErrorMsg("Please specify your availability and timeline.");
      return;
    }
    const hours = parseInt(formData.dailyAvailableHours);
    if (isNaN(hours) || hours <= 0 || hours > 24) {
      setErrorMsg("Please specify a valid number of daily hours (1 to 24).");
      return;
    }

    try {
      const companiesList = formData.dreamCompanies
        .split(",")
        .map(c => c.trim())
        .filter(c => c.length > 0);

      const languagesList = formData.programmingLanguages
        .split(",")
        .map(l => l.trim())
        .filter(l => l.length > 0);

      await onSaveProfile({
        userId: currentProfile?.userId || "sandbox_student",
        branch: formData.branch,
        cgpa: parseFloat(formData.cgpa),
        expectedGraduation: formData.expectedGraduation,
        dreamRole: formData.dreamRole,
        dreamCompanies: companiesList,
        currentDsaLevel: formData.currentDsaLevel as any,
        programmingLanguages: languagesList,
        projects: formData.projects,
        certifications: formData.certifications,
        leetcodeProfile: formData.leetcodeProfile,
        githubProfile: formData.githubProfile,
        dailyAvailableHours: hours,
        placementTimeline: formData.placementTimeline
      });

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
      setStep(1); // Go back to first step
    } catch (err: any) {
      setErrorMsg("Failed to synthesize digital twin. Please try again.");
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-fade-in" id="strategist-root">
      {/* Welcome Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-brand-accent-border bg-brand-accent-muted text-brand-text text-[10px] font-bold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Placement Strategist Agent</span>
        </div>
        <h2 className="text-2xl font-black text-text-main font-sans tracking-tight">
          Configure Your Career Digital Twin
        </h2>
        <p className="text-xs text-text-muted max-w-sm mx-auto leading-relaxed">
          Provide your academic and technical profile. Our strategist will synthesize a customized preparation roadmap and create your Student Digital Twin.
        </p>
      </div>

      {/* Main Glassmorphic Form Card */}
      <div className="bg-bg-card border border-border-main rounded-2xl p-6 shadow-xl relative overflow-hidden">
        {/* Progress bar indicator */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-neutral-900">
          <div 
            className="h-full bg-brand-accent transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl font-medium animate-shake">
            {errorMsg}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-brand-accent-muted border border-brand-accent-border text-brand-text text-xs rounded-xl font-bold flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4" />
            <span>Digital Twin and placement schedule successfully generated!</span>
          </div>
        )}

        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
            <Loader2 className="w-10 h-10 text-brand-text animate-spin" />
            <div className="space-y-1.5">
              <h4 className="text-sm font-bold text-neutral-100">Synthesizing Digital Twin Memory</h4>
              <p className="text-[10px] text-brand-text font-mono">Running generator agents, detecting risks, and compiling roadmap phases...</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 text-xs text-neutral-300">
            
            {/* STEP 1: Academics & Goals */}
            {step === 1 && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-2 pb-2 border-b border-border-main">
                  <GraduationCap className="w-4.5 h-4.5 text-brand-text" />
                  <span className="font-bold text-neutral-200 text-sm">Step 1: Academic Profile & Target</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">Engineering Branch</label>
                    <input
                      type="text"
                      value={formData.branch}
                      onChange={(e) => handleInputChange("branch", e.target.value)}
                      placeholder="e.g. Computer Science"
                      className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">Current CGPA</label>
                    <input
                      type="text"
                      value={formData.cgpa}
                      onChange={(e) => handleInputChange("cgpa", e.target.value)}
                      placeholder="e.g. 8.4"
                      className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">Expected Graduation Year</label>
                  <input
                    type="text"
                    value={formData.expectedGraduation}
                    onChange={(e) => handleInputChange("expectedGraduation", e.target.value)}
                    placeholder="e.g. June 2027"
                    className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">Dream Job Role</label>
                  <input
                    type="text"
                    value={formData.dreamRole}
                    onChange={(e) => handleInputChange("dreamRole", e.target.value)}
                    placeholder="e.g. Amazon Software Development Engineer (SDE)"
                    className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">Dream Companies (Comma-separated)</label>
                  <input
                    type="text"
                    value={formData.dreamCompanies}
                    onChange={(e) => handleInputChange("dreamCompanies", e.target.value)}
                    placeholder="e.g. Amazon, Google, Microsoft, TCS"
                    className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors"
                  />
                </div>
              </div>
            )}

            {/* STEP 2: Technical Background */}
            {step === 2 && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-2 pb-2 border-b border-border-main">
                  <Code className="w-4.5 h-4.5 text-brand-text" />
                  <span className="font-bold text-neutral-200 text-sm">Step 2: Technical Skills & Background</span>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">Current DSA Level</label>
                  <div className="grid grid-cols-3 gap-2">
                    {["Beginner", "Intermediate", "Advanced"].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => handleInputChange("currentDsaLevel", lvl)}
                        className={`py-2 text-[10px] font-bold rounded-xl border transition-all cursor-pointer ${
                          formData.currentDsaLevel === lvl
                            ? "bg-brand-accent text-neutral-950 border-transparent"
                            : "bg-neutral-950 border-neutral-850 text-neutral-400 hover:text-neutral-200"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">Programming Languages (Comma-separated)</label>
                  <input
                    type="text"
                    value={formData.programmingLanguages}
                    onChange={(e) => handleInputChange("programmingLanguages", e.target.value)}
                    placeholder="e.g. C++, Java, Python, JavaScript"
                    className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">Key Projects (Titles & Tech stack)</label>
                  <textarea
                    value={formData.projects}
                    onChange={(e) => handleInputChange("projects", e.target.value)}
                    placeholder="e.g. Cyberbullying Detection using NLP (Python, Flask); Smart e-Commerce Portal (React, Firebase)"
                    className="w-full h-20 bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors resize-none leading-relaxed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">Certifications (Optional)</label>
                  <input
                    type="text"
                    value={formData.certifications}
                    onChange={(e) => handleInputChange("certifications", e.target.value)}
                    placeholder="e.g. AWS Cloud Practitioner, Coursera Algo Specialization"
                    className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">LeetCode Profile URL</label>
                    <input
                      type="text"
                      value={formData.leetcodeProfile}
                      onChange={(e) => handleInputChange("leetcodeProfile", e.target.value)}
                      placeholder="e.g. https://leetcode.com/username"
                      className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">GitHub Profile URL</label>
                    <input
                      type="text"
                      value={formData.githubProfile}
                      onChange={(e) => handleInputChange("githubProfile", e.target.value)}
                      placeholder="e.g. https://github.com/username"
                      className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Timeline & Available Hours */}
            {step === 3 && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center gap-2 pb-2 border-b border-border-main">
                  <Clock className="w-4.5 h-4.5 text-brand-text" />
                  <span className="font-bold text-neutral-200 text-sm">Step 3: Preparation Timeline & Commitment</span>
                </div>

                <div className="space-y-2">
                  <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">Daily Available Study Hours</label>
                  <select
                    value={formData.dailyAvailableHours}
                    onChange={(e) => handleInputChange("dailyAvailableHours", e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors cursor-pointer"
                  >
                    <option value="1">1 hour per day</option>
                    <option value="2">2 hours per day</option>
                    <option value="3">3 hours per day (Recommended)</option>
                    <option value="4">4 hours per day</option>
                    <option value="5">5+ hours per day</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block font-bold text-neutral-400 uppercase tracking-wide text-[9px]">Placement Timeline Remaining</label>
                  <select
                    value={formData.placementTimeline}
                    onChange={(e) => handleInputChange("placementTimeline", e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 text-neutral-200 px-3 py-2.5 rounded-xl outline-none focus:border-brand-accent transition-colors cursor-pointer"
                  >
                    <option value="2 weeks">2 weeks (Crash Course)</option>
                    <option value="1 month">1 month</option>
                    <option value="3 months">3 months</option>
                    <option value="6 months">6 months</option>
                    <option value="12 months">1 year or more</option>
                  </select>
                </div>
              </div>
            )}

            {/* Bottom Actions Bar */}
            <div className="flex gap-3 pt-4 border-t border-border-main">
              {step > 1 && (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="flex-1 py-2.5 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
              )}

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex-1 py-2.5 bg-brand-accent hover:bg-brand-accent-hover text-neutral-950 font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Next Step</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-brand-accent hover:bg-brand-accent-hover text-neutral-950 font-black rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-brand-accent-glow"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Generate Placement Plan</span>
                </button>
              )}
            </div>

          </form>
        )}
      </div>
    </div>
  );
}
