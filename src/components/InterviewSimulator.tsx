import React, { useState, useEffect, useRef } from "react";
import Markdown from "react-markdown";
import { 
  Send, 
  Trash2, 
  Sparkles, 
  User, 
  Bot, 
  Loader2, 
  Building2, 
  Lightbulb, 
  RefreshCw,
  Award,
  BookOpen,
  Mic,
  MicOff,
  Volume2,
  VolumeX
} from "lucide-react";
import { StudentPlacementProfile, DigitalTwin, CompanyReadiness } from "../types";

interface Message {
  role: "user" | "model";
  text: string;
}

interface InterviewSimulatorProps {
  profile: StudentPlacementProfile | null;
  digitalTwin: DigitalTwin | null;
  predictions?: CompanyReadiness[];
}

export default function InterviewSimulator({
  profile,
  digitalTwin,
  predictions
}: InterviewSimulatorProps) {
  const [selectedCompany, setSelectedCompany] = useState("Amazon");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Voice Call States
  const [callState, setCallState] = useState<"disconnected" | "starting" | "speaking" | "listening" | "assessing">("disconnected");
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const transcriptRef = useRef("");
  const activeCallRecognitionRef = useRef<any>(null);

  // Voice Narration / Call Speech: Speak interviewer messages with callback support
  const speakText = (text: string, onEndCallback?: () => void) => {
    if (!window.speechSynthesis) {
      if (onEndCallback) onEndCallback();
      return;
    }
    window.speechSynthesis.cancel();
    
    let cleanText = text.replace(/```[\s\S]*?```/g, "[Code block omitted]");
    cleanText = cleanText.replace(/[*#_`~]/g, "");
    
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.05;

    if (onEndCallback) {
      let callbackFired = false;
      const fireCallback = () => {
        if (!callbackFired) {
          callbackFired = true;
          onEndCallback();
        }
      };

      const wordCount = cleanText.split(/\s+/).length;
      const estimatedDurationMs = Math.max((wordCount * 450) + 1500, 3000);
      const fallbackTimer = setTimeout(() => {
        fireCallback();
      }, estimatedDurationMs);

      utterance.onend = () => {
        clearTimeout(fallbackTimer);
        fireCallback();
      };
      utterance.onerror = () => {
        clearTimeout(fallbackTimer);
        fireCallback();
      };
    }
    window.speechSynthesis.speak(utterance);
  };

  // Standard Voice Narration watcher
  useEffect(() => {
    if (isVoiceEnabled && messages.length > 0 && callState === "disconnected") {
      const lastMsg = messages[messages.length - 1];
      if (lastMsg.role === "model") {
        speakText(lastMsg.text);
      }
    }
  }, [messages, isVoiceEnabled, callState]);

  // Speech Recognition initialization for standard text-chat mode
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = "en-US";

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        setInput(prev => prev + (prev.endsWith(" ") || prev === "" ? "" : " ") + transcript);
      };

      rec.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }

    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      if (activeCallRecognitionRef.current) {
        activeCallRecognitionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Speech Recognition API is not supported in this browser. Please try using Chrome or Edge.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  // Call timer effect
  useEffect(() => {
    let timer: any = null;
    if (callState !== "disconnected") {
      timer = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [callState]);

  // Call Mode active recognition watcher (handles mute/unmute/restart on state changes)
  useEffect(() => {
    if (callState === "listening") {
      if (isMuted) {
        if (activeCallRecognitionRef.current) {
          try { activeCallRecognitionRef.current.stop(); } catch (e) {}
        }
      } else {
        startListeningCall();
      }
    } else {
      if (activeCallRecognitionRef.current) {
        try { activeCallRecognitionRef.current.stop(); } catch (e) {}
      }
    }
    return () => {
      if (activeCallRecognitionRef.current) {
        try { activeCallRecognitionRef.current.stop(); } catch (e) {}
      }
    };
  }, [callState, isMuted]);

  // Dedicated speech recognition start for active call mode
  const startListeningCall = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech Recognition API is not supported in this browser. Please use Chrome or Edge.");
      setCallState("disconnected");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false; // Stop recording automatically on silence
    rec.interimResults = false;
    rec.lang = "en-US";

    rec.onstart = () => {
      setIsListening(true);
      transcriptRef.current = "";
    };

    rec.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      transcriptRef.current = transcript;
      setInput(transcript);
    };

    rec.onerror = (event: any) => {
      console.error("Call speech error:", event.error);
      setIsListening(false);
    };

    rec.onend = () => {
      setIsListening(false);
      setCallState(currentState => {
        if (currentState === "listening") {
          const spokenText = transcriptRef.current.trim();
          transcriptRef.current = "";
          handleSendMessageCall(spokenText || "i dont know");
          return "assessing";
        }
        return currentState;
      });
    };

    activeCallRecognitionRef.current = rec;

    try {
      rec.start();
    } catch (e) {
      console.error("Failed to start call recognition:", e);
    }
  };

  const handleSendMessageCall = async (textToSend: string) => {
    const userMsg: Message = { role: "user", text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const history = [...messages, userMsg].map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const response = await fetch("/api/placex/interview/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedCompany,
          profile,
          twin: digitalTwin,
          message: textToSend,
          history
        })
      });

      if (!response.ok) throw new Error("Failed to fetch response");
      const data = await response.json();

      const modelMsg: Message = { role: "model", text: data.text };
      setMessages(prev => [...prev, modelMsg]);
      setLoading(false);
      setCallState("speaking");

      speakText(data.text, () => {
        setCallState(prev => prev === "speaking" ? "listening" : prev);
      });
    } catch (err) {
      console.error(err);
      const errorMsg = "Mock interview connection encountered an issue. Let's try that answer again.";
      setMessages(prev => [...prev, { role: "model", text: errorMsg }]);
      setLoading(false);
      setCallState("speaking");
      speakText(errorMsg, () => {
        setCallState(prev => prev === "speaking" ? "listening" : prev);
      });
    }
  };

  const handleStartCall = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    setCallState("starting");
    setCallDuration(0);
    setIsMuted(false);

    if (messages.length === 0) {
      setLoading(true);
      fetch("/api/placex/interview/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedCompany,
          profile,
          twin: digitalTwin,
          message: "",
          history: []
        })
      })
      .then(res => res.json())
      .then(data => {
        setMessages([{ role: "model", text: data.text }]);
        setLoading(false);
        setCallState("speaking");
        speakText(data.text, () => {
          setCallState(prev => prev === "speaking" ? "listening" : prev);
        });
      })
      .catch(err => {
        console.error(err);
        const welcome = `Welcome to your ${selectedCompany} Mock Interview. Let's begin. Can you explain the architecture of your primary project?`;
        setMessages([{ role: "model", text: welcome }]);
        setLoading(false);
        setCallState("speaking");
        speakText(welcome, () => {
          setCallState(prev => prev === "speaking" ? "listening" : prev);
        });
      });
    } else {
      const lastModelMsg = [...messages].reverse().find(m => m.role === "model");
      if (lastModelMsg) {
        setCallState("speaking");
        speakText(lastModelMsg.text, () => {
          setCallState(prev => prev === "speaking" ? "listening" : prev);
        });
      } else {
        setCallState("listening");
      }
    }
  };

  const handleEndCall = () => {
    setCallState("disconnected");
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (activeCallRecognitionRef.current) {
      try { activeCallRecognitionRef.current.stop(); } catch (e) {}
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const userId = profile?.userId || "sandbox_student";
  const localStorageChatKey = `mock_interview_${selectedCompany}_${userId}`;

  // Load chat on change of company context
  useEffect(() => {
    if (!profile) return;
    const cachedChat = localStorage.getItem(localStorageChatKey);
    if (cachedChat) {
      setMessages(JSON.parse(cachedChat));
    } else {
      triggerInterviewStart();
    }
  }, [selectedCompany, userId]);

  // Save chat history
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(localStorageChatKey, JSON.stringify(messages));
    }
  }, [messages, localStorageChatKey]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const triggerInterviewStart = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const response = await fetch("/api/placex/interview/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedCompany,
          profile,
          twin: digitalTwin,
          message: "",
          history: []
        })
      });

      if (!response.ok) throw new Error("Failed to load interview start");
      const data = await response.json();
      setMessages([
        {
          role: "model",
          text: data.text
        }
      ]);
    } catch (err) {
      console.error(err);
      setMessages([
        {
          role: "model",
          text: `### Mock Interview Started
Welcome! I am your AI Interviewer representing **${selectedCompany}**. We are reviewing your candidacy for the **${profile.dreamRole}** role.

To kick things off, **can you briefly describe the most challenging technical project listed on your profile, and detail your exact personal contributions?**`
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading || !profile) return;

    const userMsg: Message = { role: "user", text: textToSend };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput("");
    setLoading(true);

    try {
      const history = updatedMessages.slice(0, -1).map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const response = await fetch("/api/placex/interview/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedCompany,
          profile,
          twin: digitalTwin,
          message: textToSend,
          history
        })
      });

      if (!response.ok) throw new Error("Failed to fetch response");
      const data = await response.json();

      setMessages(prev => [
        ...prev,
        {
          role: "model",
          text: data.text
        }
      ]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [
        ...prev,
        {
          role: "model",
          text: "Mock interview connection encountered an issue. Let's try that answer again."
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleResetChat = () => {
    if (window.confirm("Do you want to reset this mock interview session and start over?")) {
      localStorage.removeItem(localStorageChatKey);
      setMessages([]);
      triggerInterviewStart();
    }
  };

  // Target recruitment criteria tips
  const companyTips = {
    TCS: [
      "Focus on OOPs principles: Abstraction, Inheritance, Polymorphism.",
      "Review basic database SQL queries (Select, Update, Joins, Group By).",
      "Be ready to trace basic loops and syntax errors."
    ],
    Infosys: [
      "Practice basic logic-based puzzles and verbal aptitude.",
      "Explain projects simply and show clear, cooperative team attitude.",
      "Revise basic HTML, CSS, and basic scripting structures."
    ],
    Amazon: [
      "Review Amazon's 16 Leadership Principles (especially Customer Obsession and Ownership).",
      "Format behavioral answers strictly in the STAR framework (Situation, Task, Action, Result).",
      "Expect questions on Trees, Graphs, and Hashmaps. Write optimal, error-free code."
    ],
    Google: [
      "Expect advanced DSA problems: Dynamic Programming, Graph Traversals, Complex trees.",
      "Analyze Time and Space complexity ($O(N)$ vs $O(1)$) immediately for all solutions.",
      "Ask clarifying questions before writing code, and explain edge cases aloud."
    ],
    Microsoft: [
      "Explain system design elements: client-server scaling, DB choices.",
      "Be prepared for arrays, trees, and linked list traversal problems.",
      "Revise OS fundamentals: Threads, Processes, Locks, and Memory Management."
    ],
    Meta: [
      "Revise high-concurrency coding: threads, thread-safety, and synchronization.",
      "Expect fast-paced LeetCode medium/hard questions (solve in under 20 mins).",
      "Demonstrate Meta's values: Move Fast, Focus on Long-Term Impact."
    ],
    Netflix: [
      "Expect questions about distributed systems, microservices, and CDN architectures.",
      "Highly autonomous culture: show strong initiative and self-direction.",
      "Analyze latency, throughput, and system failure scenarios carefully."
    ]
  };

  const getCompanyTips = (company: string) => {
    const key = company as keyof typeof companyTips;
    if (companyTips[key]) return companyTips[key];
    return [
      `Review core CS theory and DSA fundamentals specific to ${company}.`,
      "Be ready to explain the architecture, scalability, and stack of your projects.",
      "Structure behavioral responses using the STAR method (Situation, Task, Action, Result)."
    ];
  };

  const currentTips = getCompanyTips(selectedCompany);

  if (!profile) {
    return (
      <div className="bg-bg-card border border-border-main rounded-3xl p-8 text-center space-y-5 max-w-md mx-auto my-12 animate-fade-in">
        <div className="w-14 h-14 bg-brand-accent-muted border border-brand-accent-border rounded-2xl flex items-center justify-center mx-auto text-brand-text">
          <Award className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-black text-text-main tracking-tight">Setup Profile First</h3>
          <p className="text-xs text-text-muted leading-relaxed">
            Please configure your career profile in the Placement Strategist tab to unlock the interactive interview simulator.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in h-full flex flex-col" id="simulator-root">
      
      {/* Top Header Panel */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-border-main pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-brand-text uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-brand-text animate-pulse" />
            <span>AI Adaptive Mock Interview Simulator</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black text-text-main font-sans tracking-tight">
            Interview Grill Room
          </h2>
        </div>

        {/* Company Context Selector */}
        <div className="flex flex-col gap-1 min-w-[200px] w-full lg:w-auto">
          <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider">Mock Target Employer</span>
          <select
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
            className="bg-neutral-900 border border-neutral-800 text-neutral-300 text-xs px-3 py-2 rounded-xl outline-none focus:border-brand-accent transition-colors cursor-pointer font-medium"
          >
            {(() => {
              const evaluatedCompanies = (predictions || []).map(p => p.company);
              const standardCompanies = ["TCS", "Infosys", "Amazon", "Google", "Microsoft", "Meta", "Netflix"];
              const allAvailableCompanies = Array.from(new Set([
                ...profile.dreamCompanies,
                ...evaluatedCompanies,
                ...standardCompanies
              ]));
              return allAvailableCompanies.map((c) => (
                <option key={c} value={c}>
                  {c} Mock Round
                </option>
              ));
            })()}
          </select>
        </div>
      </div>

      {/* Main Split-Screen Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* LEFT PANEL: Chat mock round (7/12 width) */}
        <div className="lg:col-span-7 flex flex-col bg-bg-card border border-border-main rounded-2xl overflow-hidden shadow-sm h-[580px]">
          {/* Active Status header */}
          <div className="px-4 py-2.5 bg-bg-workspace/30 border-b border-border-main/50 flex justify-between items-center text-xs text-text-muted shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-mono text-[9px] uppercase text-emerald-400 font-bold">Grill Session: {selectedCompany}</span>
            </div>
            <div className="flex items-center gap-4">
              {callState === "disconnected" && (
                <button
                  type="button"
                  onClick={handleStartCall}
                  className="text-[9px] text-brand-text hover:text-brand-accent-hover flex items-center gap-1 cursor-pointer transition-colors font-bold"
                  title="Start interactive hands-free voice call"
                >
                  <Mic className="w-3 h-3 text-brand-text animate-pulse" />
                  <span>Start Call</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const speakOn = !isVoiceEnabled;
                  setIsVoiceEnabled(speakOn);
                  if (!speakOn && window.speechSynthesis) {
                    window.speechSynthesis.cancel();
                  } else if (speakOn && messages.length > 0) {
                    const lastModelMsg = [...messages].reverse().find(m => m.role === "model");
                    const textToSpeak = lastModelMsg ? lastModelMsg.text : messages[messages.length - 1]?.text;
                    if (textToSpeak) speakText(textToSpeak);
                  }
                }}
                className={`text-[9px] flex items-center gap-1 cursor-pointer transition-colors font-bold ${
                  isVoiceEnabled ? "text-brand-text hover:text-brand-accent-hover" : "text-neutral-500 hover:text-neutral-400"
                }`}
                title={isVoiceEnabled ? "Mute audio narration" : "Enable voice narration"}
              >
                {isVoiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>Voice Narration: {isVoiceEnabled ? "ON" : "OFF"}</span>
              </button>

              <button
                onClick={handleResetChat}
                className="text-[9px] text-neutral-500 hover:text-red-400 flex items-center gap-1 cursor-pointer transition-colors font-bold"
              >
                <RefreshCw className="w-2.5 h-2.5" />
                <span>Reset Interview</span>
              </button>
            </div>
          </div>

          {/* Messages Feed / Call Mode Overlay */}
          {callState !== "disconnected" ? (
            <div className="flex-1 flex flex-col justify-between p-6 bg-gradient-to-b from-neutral-900/90 to-black relative overflow-hidden h-full">
              {/* Soundwave animation styles */}
              <style>{`
                @keyframes pulse-wave {
                  0%, 100% { transform: scaleY(0.4); }
                  50% { transform: scaleY(1.1); }
                }
                .soundwave-bar {
                  animation: pulse-wave 1s ease-in-out infinite;
                }
              `}</style>

              {/* Header info */}
              <div className="flex justify-between items-center z-10">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
                  <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 font-bold">Live Mock Session</span>
                </div>
                <div className="px-3 py-1 bg-neutral-950/60 border border-neutral-850 rounded-full flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-text animate-ping" />
                  <span className="text-[10px] font-mono text-neutral-300 font-bold">{formatDuration(callDuration)}</span>
                </div>
              </div>

              {/* Interviewer Avatar / Pulse area */}
              <div className="flex flex-col items-center justify-center space-y-6 z-10 flex-1 my-4">
                {/* Rotating Company Card */}
                <div className="relative group">
                  <div className="absolute -inset-1 bg-gradient-to-r from-brand-text via-emerald-500 to-brand-text rounded-full blur opacity-30 group-hover:opacity-50 transition duration-1000 group-hover:duration-200 animate-pulse"></div>
                  <div className="relative w-28 h-28 bg-neutral-900 border-2 border-neutral-800 rounded-full flex flex-col items-center justify-center text-neutral-200 shadow-2xl">
                    <Building2 className="w-10 h-10 text-brand-text mb-1" />
                    <span className="text-[10px] font-bold tracking-wider text-neutral-400 uppercase">{selectedCompany}</span>
                  </div>
                </div>

                {/* State indicator text */}
                <div className="text-center space-y-2 max-w-sm">
                  <h3 className="text-sm font-black text-neutral-100 uppercase tracking-wider font-sans">
                    {callState === 'starting' && "Connecting to Interviewer..."}
                    {callState === 'speaking' && "Interviewer is Speaking..."}
                    {callState === 'listening' && (isMuted ? "Microphone Muted" : "Listening to you...")}
                    {callState === 'assessing' && "Assessing response..."}
                  </h3>
                  <p className="text-[11px] text-neutral-400 leading-normal italic px-4 min-h-[40px] flex items-center justify-center">
                    {callState === 'starting' && "Initializing audio and system parameters..."}
                    {callState === 'speaking' && "Pay close attention to the technical/behavioral question."}
                    {callState === 'listening' && (isMuted ? "Unmute to speak your answer." : (input || "Speak your answer clearly..."))}
                    {callState === 'assessing' && "Processing speech transcript and preparing follow-up..."}
                  </p>
                </div>

                {/* Interactive Soundwave */}
                <div className="flex items-center justify-center gap-1.5 h-16 w-full max-w-[200px] border border-neutral-800/30 bg-neutral-950/20 rounded-2xl p-4">
                  {[...Array(10)].map((_, i) => (
                    <div
                      key={i}
                      className="w-1 rounded-full soundwave-bar transition-colors duration-300"
                      style={{
                        height: `${[24, 38, 52, 45, 28, 48, 58, 35, 24, 40][i]}px`,
                        animationDelay: `${(i % 3) * 0.15}s`,
                        animationPlayState: (callState === 'speaking' || (callState === 'listening' && !isMuted)) ? 'running' : 'paused',
                        backgroundColor: callState === 'speaking' 
                          ? '#10b981' 
                          : callState === 'listening'
                            ? (isMuted ? '#4b5563' : '#10b981') 
                            : '#3b82f6', 
                        opacity: (callState === 'speaking' || (callState === 'listening' && !isMuted)) ? 1 : 0.25
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-4 z-10 shrink-0 border-t border-neutral-850 pt-4">
                {/* Mute Button */}
                <button
                  type="button"
                  onClick={() => setIsMuted(prev => !prev)}
                  disabled={callState === 'starting' || callState === 'assessing'}
                  className={`w-11 h-11 rounded-full flex items-center justify-center cursor-pointer transition-all border ${
                    isMuted
                      ? "bg-rose-600/20 border-rose-500/30 text-rose-500 hover:bg-rose-600/30"
                      : "bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-800"
                  }`}
                  title={isMuted ? "Unmute Microphone" : "Mute Microphone"}
                >
                  {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>

                {/* Hangup button */}
                <button
                  type="button"
                  onClick={handleEndCall}
                  className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 border border-rose-500/30 text-white font-bold text-xs uppercase tracking-wider rounded-full shadow-lg shadow-rose-600/20 flex items-center gap-2 cursor-pointer transition-all active:scale-95"
                >
                  <VolumeX className="w-4 h-4" />
                  <span>End Call</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar text-xs md:text-sm select-text">
                {messages.map((msg, index) => {
                  const isUser = msg.role === "user";
                  return (
                    <div 
                      key={index}
                      className={`flex gap-2.5 max-w-[85%] animate-fade-in ${
                        isUser ? "ml-auto flex-row-reverse" : "mr-auto"
                      }`}
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                        isUser 
                          ? "bg-brand-accent-muted border-brand-accent-border text-brand-text" 
                          : "bg-neutral-800 border-neutral-700 text-neutral-300"
                      }`}>
                        {isUser ? <User className="w-4 h-4" /> : <Building2 className="w-4 h-4" />}
                      </div>

                      <div className={`p-3.5 rounded-xl leading-relaxed space-y-2 relative border text-xs ${
                        isUser 
                          ? "bg-brand-accent-muted border-brand-accent-border text-neutral-200 rounded-tr-none" 
                          : "bg-bg-workspace border-border-main text-text-desc rounded-tl-none"
                      }`}>
                        <div className="markdown-body">
                          <Markdown>{msg.text}</Markdown>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {loading && (
                  <div className="flex gap-2.5 mr-auto max-w-[80%] animate-pulse">
                    <div className="w-7 h-7 rounded-lg bg-neutral-800 border border-neutral-700 text-neutral-400 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <div className="p-3.5 rounded-xl rounded-tl-none bg-bg-workspace border border-border-main text-text-muted text-xs flex items-center gap-2 font-mono">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-text" />
                      <span>Evaluating answer & formulating follow-up...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Form Input */}
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage(input);
                }}
                className="p-3 border-t border-border-main bg-bg-side flex gap-2 shrink-0 items-center"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={loading ? "Interviewer is assessing..." : isListening ? "Listening... Speak now!" : "Type or speak your technical or behavioral answer..."}
                  disabled={loading}
                  className="flex-1 bg-bg-workspace border border-border-main hover:border-neutral-700 focus:border-brand-accent text-neutral-200 text-xs px-4 py-3 rounded-xl outline-none transition-all disabled:opacity-50"
                />

                <button
                  type="button"
                  onClick={toggleListening}
                  disabled={loading}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-all border ${
                    isListening 
                      ? "bg-rose-600 border-rose-500 text-white animate-pulse shadow-md shadow-rose-600/50 hover:bg-rose-500" 
                      : "bg-neutral-850 border-neutral-750 text-neutral-400 hover:text-white hover:bg-neutral-750"
                  }`}
                  title={isListening ? "Stop listening" : "Speak your answer"}
                >
                  {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="w-10 h-10 bg-brand-accent hover:bg-brand-accent-hover disabled:bg-neutral-800 text-neutral-950 disabled:text-neutral-600 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-all"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>

        {/* RIGHT PANEL: Recruiter Guidelines (5/12 width) */}
        <div className="lg:col-span-5 flex flex-col bg-bg-card border border-border-main rounded-2xl overflow-hidden shadow-sm h-[580px]">
          <div className="bg-bg-side border-b border-border-main px-4 py-3 flex items-center gap-2 shrink-0">
            <Lightbulb className="w-4.5 h-4.5 text-brand-text animate-pulse" />
            <span className="font-bold text-neutral-200 text-xs uppercase tracking-wider">Recruitment Guidelines</span>
          </div>

          <div className="flex-1 p-5 overflow-y-auto no-scrollbar space-y-6">
            
            {/* Candidate info summary */}
            <div className="space-y-2.5">
              <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider block border-b border-border-main pb-1">
                Active Interview Context
              </span>
              <div className="text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-neutral-400">Target Role:</span>
                  <span className="font-bold text-neutral-200">{profile.dreamRole}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Languages:</span>
                  <span className="font-mono text-[10px] text-brand-text font-bold">
                    {profile.programmingLanguages.join(", ")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">DSA Level:</span>
                  <span className="font-bold text-neutral-200">{profile.currentDsaLevel}</span>
                </div>
              </div>
            </div>

            {/* Target company details tips */}
            <div className="space-y-3">
              <span className="text-[9px] font-bold text-brand-text uppercase tracking-wider block border-b border-brand-accent-border pb-1">
                {selectedCompany} Interview Tips
              </span>
              <ul className="space-y-2 text-[11px] text-neutral-300">
                {currentTips.map((tip, idx) => (
                  <li key={idx} className="flex gap-2 items-start leading-snug bg-neutral-900/30 p-2.5 border border-neutral-850 rounded-xl">
                    <span className="text-brand-text font-black shrink-0">✓</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Motivational warning */}
            <div className="p-3 bg-yellow-500/5 border border-yellow-500/10 rounded-xl flex gap-3 items-start text-[10px] text-yellow-500 leading-normal">
              <Bot className="w-5 h-5 text-yellow-500 shrink-0" />
              <div>
                <span className="font-bold block">Adaptive Interview Mode:</span>
                The mock interviewer will ask clarifying questions about your projects and certifications. Be detailed and show active reasoning!
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
