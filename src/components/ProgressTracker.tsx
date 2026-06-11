import React from "react";
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip 
} from "recharts";
import { 
  TrendingUp, 
  Award, 
  Calendar, 
  CheckCircle2, 
  Info,
  Clock,
  BrainCircuit,
  PieChart
} from "lucide-react";
import { QuizAttempt } from "../types";

interface ProgressTrackerProps {
  attempts: QuizAttempt[];
}

export default function ProgressTracker({ attempts }: ProgressTrackerProps) {
  // Convert attempts data for recharts
  const chartData = [...attempts]
    .reverse() // show chronological order order
    .map((attempt, index) => {
      const percentage = attempt.totalQuestions > 0 
        ? Math.round((attempt.score / attempt.totalQuestions) * 100)
        : 0;
      return {
        name: `Quiz ${index + 1}`,
        score: percentage,
        title: attempt.quizTitle,
        date: new Date(attempt.completedAt).toLocaleDateString(),
      };
    });

  const totalSessions = attempts.length;
  const bestScore = totalSessions > 0
    ? Math.max(...attempts.map(a => Math.round((a.score / a.totalQuestions) * 100)))
    : 0;
  
  const avgAccuracy = totalSessions > 0
    ? Math.round((attempts.reduce((sum, a) => sum + (a.score / a.totalQuestions), 0) / totalSessions) * 100)
    : 0;

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-bg-card p-3 rounded-lg border border-border-main space-y-1 shadow-2xl">
          <p className="text-[10px] font-bold text-text-muted uppercase">{data.date}</p>
          <p className="text-xs font-bold text-text-main">{data.title}</p>
          <div className="text-xs font-semibold text-brand-text">Accuracy: {data.score}%</div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-fade-in" id="progress-root">
      
      {/* Overview metric panels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-bg-card border border-border-main rounded-2xl p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider">Practice Sessions</span>
            <Clock className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-3xl font-extrabold text-text-main font-sans">{totalSessions} runs</div>
          <p className="text-[10px] text-text-muted">Total practice exams resolved since registration.</p>
        </div>

        <div className="bg-bg-card border border-border-main rounded-2xl p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider">Highest Score</span>
            <Award className="w-4 h-4 text-yellow-500" />
          </div>
          <div className="text-3xl font-extrabold text-text-main font-sans">{bestScore}%</div>
          <p className="text-[10px] text-text-muted">Fast peak test accuracy recorded across topics.</p>
        </div>

        <div className="bg-bg-card border border-border-main rounded-2xl p-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-text-muted uppercase tracking-wider">Aggregate Accuracy</span>
            <TrendingUp className="w-4 h-4 text-brand-text" />
          </div>
          <div className="text-3xl font-extrabold text-text-main font-sans">{avgAccuracy}%</div>
          <p className="text-[10px] text-text-muted">Average historical learning retention rate.</p>
        </div>
      </div>

      {/* Main Graph Chart */}
      <div className="bg-bg-card border border-border-main rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <LineChartIcon className="w-4 h-4 text-brand-text" />
          <h2 className="text-sm font-bold text-text-main uppercase tracking-widest">Historical Accuracy Trajectory</h2>
        </div>

        {totalSessions > 0 ? (
          <div className="h-[240px] w-full" id="chart-panel">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-brand-accent)" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="var(--color-brand-accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-main)" />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={10} tickLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={10} tickLine={false} domain={[0, 100]} />
                <Tooltip content={<CustomTooltip />} />
                <Area 
                  type="monotone" 
                  dataKey="score" 
                  stroke="var(--brand-accent)" 
                  strokeWidth={2.5} 
                  fillOpacity={1} 
                  fill="url(#colorScore)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-[240px] w-full rounded-xl bg-bg-workspace/30 border border-dashed border-border-main flex flex-col items-center justify-center p-6 text-center space-y-3">
            <PieChart className="w-8 h-8 text-text-muted" />
            <div className="text-xs text-text-desc font-medium">No Historical Retentions Plotted Yet</div>
            <p className="text-[11px] text-text-muted max-w-xs leading-relaxed">
              Complete practice tests to build your dynamic visual metric charts and chart analytics tracking.
            </p>
          </div>
        )}
      </div>

      {/* Structured Attempt Log */}
      <div className="bg-bg-card border border-border-main rounded-2xl p-5 md:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-brand-text" />
          <h2 className="text-sm font-bold text-text-main uppercase tracking-widest font-sans">Active Session Ledger Logs</h2>
        </div>

        {totalSessions > 0 ? (
          <div className="overflow-x-auto" id="attempts-ledger-table">
            <table className="w-full text-left text-xs text-text-desc border-collapse">
              <thead>
                <tr className="border-b border-border-main text-text-muted font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-2.5">Topic Material Exam</th>
                  <th className="py-2.5">Result score</th>
                  <th className="py-2.5">Accuracy level</th>
                  <th className="py-2.5">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-main/60 font-medium">
                {attempts.map((att) => {
                  const perc = att.totalQuestions > 0 ? Math.round((att.score / att.totalQuestions) * 100) : 0;
                  return (
                    <tr key={att.attemptId} className="hover:bg-bg-side">
                      <td className="py-3 font-bold text-text-main">{att.quizTitle}</td>
                      <td className="py-3 font-mono text-text-desc">{att.score} / {att.totalQuestions}</td>
                      <td className="py-3">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] uppercase font-bold ${
                          perc >= 75 ? "bg-brand-accent-muted text-brand-text" :
                          perc >= 50 ? "bg-yellow-500/10 text-yellow-500" : "bg-red-500/10 text-red-500"
                        }`}>
                          {perc}% Accuracy
                        </span>
                      </td>
                      <td className="py-3 text-[11px] text-text-muted">{new Date(att.completedAt).toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-text-muted">
            No completed assessments in historical logs.
          </div>
        )}
      </div>

    </div>
  );
}

// Inline fallback LineChart icon
function LineChartIcon({ className }: { className?: string }) {
  return (
    <svg 
      className={className} 
      xmlns="http://www.w3.org/2000/svg" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <path d="m3 3 3 9 4-6 5 11 6-12" />
      <path d="M3 21h18" />
    </svg>
  );
}
