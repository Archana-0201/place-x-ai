import React from "react";
import Markdown from "react-markdown";
import { 
  Calendar, 
  CheckSquare, 
  Clock, 
  Sparkles, 
  Loader2, 
  CheckCircle2, 
  BookOpen,
  RefreshCw,
  ListTodo
} from "lucide-react";
import { StudentPlacementProfile, DigitalTwin, DailyTask } from "../types";

interface WorkspaceArenaProps {
  profile: StudentPlacementProfile | null;
  digitalTwin: DigitalTwin | null;
  roadmap: string;
  dailyTasks: DailyTask[];
  onToggleTask: (taskId: string) => Promise<void>;
  onGenerateDailyTasks: () => Promise<void>;
  generatingTasks: boolean;
}

export default function WorkspaceArena({
  profile,
  digitalTwin,
  roadmap,
  dailyTasks,
  onToggleTask,
  onGenerateDailyTasks,
  generatingTasks
}: WorkspaceArenaProps) {
  
  // Calculate checklist progress metrics
  const totalTasks = dailyTasks.length;
  const completedTasksCount = dailyTasks.filter(t => t.completed).length;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasksCount / totalTasks) * 100) : 0;

  if (!profile) {
    return (
      <div className="bg-bg-card border border-border-main rounded-3xl p-8 text-center space-y-5 max-w-md mx-auto my-12 animate-fade-in">
        <div className="w-14 h-14 bg-brand-accent-muted border border-brand-accent-border rounded-2xl flex items-center justify-center mx-auto text-brand-text">
          <Calendar className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h3 className="text-base font-black text-text-main tracking-tight">No active roadmap available</h3>
          <p className="text-xs text-text-muted leading-relaxed">
            Please configure your career parameters in the Placement Strategist tab to generate your study roadmap and daily schedule.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in h-full flex flex-col" id="roadmap-planner-root">
      
      {/* Header Panel */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-border-main pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-brand-text uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-brand-text animate-pulse" />
            <span>Placement Roadmap & Daily Study Planner</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black text-text-main font-sans tracking-tight">
            Schedule & Action Tasks
          </h2>
        </div>
        
        {/* Availability tag */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-neutral-300">
          <Clock className="w-4 h-4 text-brand-text" />
          <span>Commitment: <span className="font-bold text-neutral-100">{profile.dailyAvailableHours} hrs/day</span></span>
        </div>
      </div>

      {/* Split-Screen: Roadmap on left, Daily Checklist on right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* LEFT COLUMN: Customized Placement Roadmap (7/12 width) */}
        <div className="lg:col-span-7 flex flex-col bg-bg-card border border-border-main rounded-2xl overflow-hidden shadow-sm h-[580px]">
          <div className="bg-bg-side border-b border-border-main px-4 py-3 flex items-center gap-2 shrink-0">
            <BookOpen className="w-4.5 h-4.5 text-brand-text" />
            <span className="font-bold text-neutral-200 text-xs uppercase tracking-wider">Placement Timeline Roadmap</span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-5 no-scrollbar markdown-body select-text">
            {roadmap ? (
              <Markdown>{roadmap}</Markdown>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-text-muted space-y-3">
                <Loader2 className="w-8 h-8 text-brand-text animate-spin" />
                <p className="text-xs">Generating your personalized roadmap details...</p>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Daily Planner & Checklist (5/12 width) */}
        <div className="lg:col-span-5 flex flex-col bg-bg-card border border-border-main rounded-2xl overflow-hidden shadow-sm h-[580px]">
          <div className="bg-bg-side border-b border-border-main px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <ListTodo className="w-4.5 h-4.5 text-brand-text" />
              <span className="font-bold text-neutral-200 text-xs uppercase tracking-wider">Today's Daily Tasks</span>
            </div>
            
            {totalTasks > 0 && (
              <button
                onClick={onGenerateDailyTasks}
                disabled={generatingTasks}
                className="text-[10px] text-brand-text hover:underline flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${generatingTasks ? 'animate-spin' : ''}`} />
                <span>Re-plan Tasks</span>
              </button>
            )}
          </div>

          <div className="p-4 bg-bg-workspace/30 border-b border-border-main shrink-0 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-neutral-300">Daily Study Goal Progress</span>
              <span className="font-mono font-bold text-brand-text">{progressPercent}%</span>
            </div>
            <div className="w-full h-2 bg-neutral-900 rounded-full overflow-hidden">
              <div 
                className="h-full bg-brand-accent transition-all duration-500 shadow-sm shadow-brand-accent-glow" 
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Checklist Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 no-scrollbar">
            {generatingTasks ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-3 text-text-muted">
                <Loader2 className="w-8 h-8 text-brand-text animate-spin" />
                <p className="text-xs font-mono">Formulating daily goals based on availability...</p>
              </div>
            ) : totalTasks > 0 ? (
              <div className="space-y-3">
                {dailyTasks.map((task) => (
                  <div
                    key={task.taskId}
                    onClick={() => onToggleTask(task.taskId)}
                    className={`p-3.5 border rounded-xl flex items-start gap-3 cursor-pointer transition-all select-none hover:bg-neutral-900/30 ${
                      task.completed
                        ? "bg-brand-accent-muted/5 border-brand-accent-border text-neutral-400 line-through"
                        : "bg-bg-workspace/60 border-border-main text-neutral-200 hover:border-neutral-750"
                    }`}
                  >
                    <div className="shrink-0 mt-0.5">
                      <input
                        type="checkbox"
                        checked={task.completed}
                        readOnly
                        className="w-4 h-4 rounded border-neutral-700 bg-neutral-900 text-brand-accent focus:ring-0 focus:ring-offset-0 cursor-pointer"
                      />
                    </div>
                    <span className="text-xs leading-normal select-text">
                      <Markdown
                        components={{
                          a: ({ node, ...props }) => (
                            <a
                              {...props}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => {
                                e.stopPropagation();
                              }}
                              className="text-brand-text hover:underline font-bold transition-all"
                            />
                          ),
                          p: ({ children }) => <span className="inline">{children}</span>,
                        }}
                      >
                        {task.text}
                      </Markdown>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <CheckCircle2 className="w-10 h-10 text-brand-text/40" />
                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-neutral-200">No active daily tasks generated</h4>
                  <p className="text-[10px] text-text-muted max-w-[200px] mx-auto leading-relaxed">
                    Set your goals for today! Fetch personalized study checks based on your available {profile.dailyAvailableHours} hours.
                  </p>
                </div>
                <button
                  onClick={onGenerateDailyTasks}
                  className="px-4 py-2 bg-brand-accent hover:bg-brand-accent-hover text-neutral-950 font-bold rounded-lg text-xs transition-colors cursor-pointer shadow-md shadow-brand-accent-glow"
                >
                  Generate Daily Schedule
                </button>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
