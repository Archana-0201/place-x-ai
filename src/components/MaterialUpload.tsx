import React, { useState, useRef } from "react";
import { 
  Upload, 
  Sparkles, 
  AlertCircle, 
  FileText, 
  FileSpreadsheet, 
  ArrowRight, 
  X, 
  Check, 
  RotateCw,
  File
} from "lucide-react";
import { parseDocumentFile } from "../lib/documentParser";

interface MaterialUploadProps {
  onUpload: (title: string, content: string, fileData?: string, mimeType?: string) => Promise<void>;
  loading: boolean;
}

const TEMPLATES = [
  {
    title: "Quantum Physics & Wave-Particle Duality",
    category: "Physics",
    content: `Wave-particle duality is the concept in quantum mechanics that every particle or quantum entity may be described as either a particle or a wave. It expresses the inability of the classical concepts "particle" or "wave" to fully describe the behavior of quantum-scale objects. 

For example, Albert Einstein showed that electromagnetic radiation (light) is localized in packets called photons. At the same time, light displays wave-like phenomena such as interference in Thomas Young's famous double-slit experiment. In 1924, Louis de Broglie proposed that matter also displays wave-particle duality, proposing the 'de Broglie wavelength' equation (λ = h/p) where any moving body has an associated pilot wave. This was later verified by electron diffraction studies.`
  },
  {
    title: "JavaScript Event Loop & Microtasks",
    category: "Computer Science",
    content: `JavaScript is a single-threaded language, meaning it can only execute one command at a time on its main thread. The Event Loop is the runtime mechanism that allows JavaScript to perform non-blocking asynchronous operations—like timer callbacks, network fetches, and user interactions—despite this single-threaded design.

The execution prioritizes the Call Stack first. When the call stack is empty, the Event Loop checks the Microtask Queue (which stores Promise callbacks from '.then()' or await statements, and MutationObserver actions). The Microtask Queue is completely drained before the loop moves to the Callback Queue (also called Macrotask Queue, storing setTimeout, setInterval, and I/O callbacks). This explains why Promises resolve before timeouts, even if the timeout delay is 0ms.`
  },
  {
    title: "Mitochondrial Respiration & ATP Synthesis",
    category: "Biology",
    content: `Cellular respiration takes place inside mitochondria to generate adenosine triphosphate (ATP), the chemical energy currency of cells. The process consists of Glycolysis, the Krebs (Citric Acid) Cycle, and the Electron Transport Chain (ETC).

The ETC is situated in the inner mitochondrial membrane. High-energy electron carriers (NADH and FADH2) donate electrons to various complex proteins within the membrane. As electrons pass through Complexes I-IV, protons (H+) are actively pumped from the mitochondrial matrix into the intermembrane space, creating a steep electrochemical proton gradient. Protons flow back into the matrix down their concentration matrix through ATP Synthase (a rotary molecular motor), driving the synthesis of ATP from ADP and inorganic phosphate.`
  }
];

export default function MaterialUpload({ onUpload, loading }: MaterialUploadProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [fileData, setFileData] = useState<string | undefined>(undefined);
  const [mimeType, setMimeType] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  
  // New States for File Uploading
  const [isDragging, setIsDragging] = useState(false);
  const [parsingProgress, setParsingProgress] = useState<string | null>(null);
  const [parsedFileInfo, setParsedFileInfo] = useState<{ name: string; size: number } | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Please provide a title for the study session.");
      return;
    }
    if (content.trim().length < 50) {
      setError("Please paste, type, or upload study material with at least 50 characters so the AI can build structural content.");
      return;
    }

    try {
      await onUpload(title, content, fileData, mimeType);
    } catch (err: any) {
      setError(err.message || "Failed to analyze study material. Please try again.");
    }
  };

  const handleApplyTemplate = (tpl: typeof TEMPLATES[0]) => {
    setTitle(tpl.title);
    setContent(tpl.content);
    setFileData(undefined);
    setMimeType(undefined);
    setParsedFileInfo(null);
    setError(null);
  };

  const handleFileProcess = async (file: File) => {
    setError(null);
    setParsingProgress("Initializing file reader...");
    setParsedFileInfo(null);

    try {
      const result = await parseDocumentFile(file, (msg) => {
        setParsingProgress(msg);
      });
      
      setTitle(result.title);
      setContent(result.content);
      setFileData(result.fileData);
      setMimeType(result.mimeType);
      setParsedFileInfo({
        name: file.name,
        size: result.content.length
      });
      setParsingProgress(null);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Could not extract text from document.");
      setParsingProgress(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!loading) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (loading) return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleFileProcess(file);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleFileProcess(file);
    }
  };

  const handleClearFile = () => {
    setParsedFileInfo(null);
    setTitle("");
    setContent("");
    setFileData(undefined);
    setMimeType(undefined);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="bg-bg-card border border-border-main rounded-2xl p-6 md:p-8 space-y-8 animate-fade-in" id="upload-form-root">
      <div className="space-y-2">
        <h2 className="text-xl md:text-2xl font-bold text-text-main tracking-tight flex items-center gap-2">
          <Upload className="w-5 h-5 text-brand-text" />
          <span>Upload Study Materials</span>
        </h2>
        <p className="text-text-muted text-sm max-w-xl">
          Upload PDF files, Word transcripts (.docx), text notes, or simply paste notes below. Our dynamic parsing layer extracts text securely for complete personalized assessment generation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Form Panel */}
        <div className="lg:col-span-2 space-y-6">
          {/* File Dropzone */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-text-muted uppercase tracking-wider">
              Upload Document file
            </label>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !loading && !parsingProgress && fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center min-h-[140px] ${
                isDragging
                  ? "border-emerald-500 bg-emerald-500/10 text-emerald-400 scale-[1.01]"
                  : parsingProgress
                  ? "border-yellow-500 bg-yellow-500/5 cursor-wait"
                  : parsedFileInfo
                  ? "border-emerald-500/50 bg-bg-workspace text-text-main"
                  : "border-border-main bg-bg-workspace hover:bg-bg-side hover:border-brand-accent-border text-text-desc"
              }`}
            >
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept=".txt,.md,.pdf,.docx"
                className="hidden"
                disabled={loading || !!parsingProgress}
              />

              {parsingProgress ? (
                <div className="space-y-3 animate-pulse">
                  <RotateCw className="w-8 h-8 text-yellow-400 animate-spin mx-auto" />
                  <div className="text-sm font-semibold text-neutral-200">Processing Document...</div>
                  <p className="text-xs text-yellow-500 font-mono">{parsingProgress}</p>
                </div>
              ) : parsedFileInfo ? (
                <div className="space-y-3 w-full max-w-md">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                    <Check className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-bold text-neutral-200 truncate px-4">{parsedFileInfo.name}</div>
                    <p className="text-xs text-neutral-400">
                      Extracted <span className="font-mono text-emerald-400 font-bold">{parsedFileInfo.size}</span> characters of study text.
                    </p>
                  </div>
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClearFile();
                      }}
                      className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-red-400 font-medium px-3 py-1 bg-neutral-900 border border-neutral-800 rounded-lg hover:border-red-500/20 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Remove Document</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-full bg-neutral-900 text-neutral-400 flex items-center justify-center mx-auto">
                    <File className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-neutral-300">
                      Drag & drop your file here, or <span className="text-emerald-400 hover:underline">browse</span>
                    </p>
                    <p className="text-xs text-neutral-500">
                      Supports PDF (.pdf), Microsoft Word (.docx), and plain text (.txt, .md)
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider">
                Study Topic / Document Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Wave-Particle Duality, Krebs Cycle Introduction..."
                disabled={loading || !!parsingProgress}
                className="w-full bg-bg-workspace border border-border-main focus:border-brand-text text-sm text-text-main px-4 py-3 rounded-xl outline-none transition-all placeholder:text-text-muted font-medium"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-text-muted uppercase tracking-wider">
                Study Material Text Content (Extracted/Paste below)
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste text notes, book transcripts, syllabus details, or summary concepts here..."
                disabled={loading || !!parsingProgress}
                rows={8}
                className="w-full bg-bg-workspace border border-border-main focus:border-brand-text text-sm text-text-main px-4 py-3 rounded-xl outline-none transition-all placeholder:text-text-muted min-h-[160px] font-sans leading-relaxed"
              />
              <div className="flex justify-between text-[10px] text-text-muted font-mono">
                <span>Min 50 characters required</span>
                <span>{content.length} characters</span>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2.5 p-3 rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 text-xs font-medium animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !!parsingProgress}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-extrabold rounded-xl transition-all shadow-lg active:scale-[0.98] disabled:opacity-50 cursor-pointer text-sm"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4 text-neutral-900" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  <span>Processing Material & Sparking AI Insights...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4.5 h-4.5 fill-neutral-950" />
                  <span>Begin Active Personal Learning Session</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Templates / Samples Panel */}
        <div className="bg-bg-workspace p-5 rounded-2xl border border-border-main space-y-4 h-fit">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-text-main">No content on hand?</h3>
            <p className="text-text-muted text-xs">
              Select one of our highly scientific topic summaries below to see immediate AI summary, flashcard active recall, and adaptive metrics generation!
            </p>
          </div>

          <div className="space-y-3 pt-2" id="templates-grid">
            {TEMPLATES.map((tpl, i) => (
              <div
                key={i}
                onClick={() => handleApplyTemplate(tpl)}
                className="p-3.5 bg-bg-side border border-border-main hover:border-brand-text/40 rounded-xl cursor-pointer transition-all space-y-2 hover:bg-bg-workspace group"
              >
                <div className="flex justify-between items-center">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-bg-side text-text-muted border border-border-main rounded-md">
                    {tpl.category}
                  </span>
                  <span className="text-[10px] text-text-muted group-hover:text-brand-text group-hover:underline transition-colors flex items-center gap-0.5 font-bold">
                    Load <ArrowRight className="w-2.5 h-2.5" />
                  </span>
                </div>
                <h4 className="text-xs font-bold text-text-main group-hover:text-brand-text font-sans tracking-tight">
                  {tpl.title}
                </h4>
                <p className="text-[11px] text-text-muted line-clamp-2">
                  {tpl.content}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
