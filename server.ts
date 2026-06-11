import express, { Request, Response } from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase JSON body limits for parsing large study texts
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// Initialize Gemini SDK with telemetry header requested by standard instructions
const genaiApiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (genaiApiKey) {
  ai = new GoogleGenAI({
    apiKey: genaiApiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Helper functions for dynamic high-fidelity sandbox fallback generation
function cleanText(text: string): string[] {
  return text
    .split("\n")
    .map(line => line.trim())
    .filter(line => line.length > 25);
}

function getKeywords(text: string): string[] {
  const commonWords = new Set(["the", "and", "a", "of", "to", "in", "is", "that", "it", "for", "on", "with", "as", "at", "by", "an", "be", "this", "are", "from", "which", "or", "but", "not", "has", "have", "been", "was", "were", "biological", "physical", "chemical"]);
  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(w => w.length > 5 && !commonWords.has(w));
  
  return Array.from(new Set(words)).slice(0, 8);
}

function generateFallbackSummary(title: string, content: string): string {
  const cleaned = cleanText(content);
  const keywords = getKeywords(content);
  const keyTermsStr = keywords.map(kw => `\`${kw.toUpperCase()}\``).join(", ");

  const section1 = cleaned[0] || "No background text was parsed. Please provide additional study transcripts.";
  const section2 = cleaned[1] || "Core academic relationships focus on structural elements described in uploaded notes.";
  const section3 = cleaned[2] || "Refer to terminology reviews and topic questions to refine performance retention.";

  return `### Study Guide: **${title || "Dynamic Topic"}**
*(Note: Sandbox Simulation Mode Active)*

---

#### 🌟 Executive Summary
Based on the customized materials uploaded for **${title || "this study track"}**, this guide maps out essential learning vectors. The primary emphasis is on clarifying core theories and creating memorable semantic structures around key dimensions such as: ${keyTermsStr || "fundamental concepts"}.

---

#### 📘 Core Foundational Concepts

1. **Primary Thesis / Overview**
   > ${section1}

2. **Structural Mechanisms & Interactions**
   ${section2}

3. **Practical Context & Applications**
   ${section3}

---

#### 💡 Suggested Active Learning Tips
- **Spaced Active Recall**: Revisit the customized flashcards generated below in 12-hour increments to trigger long-term synaptic memory formation.
- **Feynman Technique**: Try to write out a 3-sentence explanation of ${keywords[0] || "this topic"} for a 5-year-old without reading from your references.
- **Analogical Linkage**: Connect the concepts of **${title}** with everyday physical analogies (e.g., comparing network routers to postal couriers, or cellular respiration to a rotary machine).
`;
}

function generateFallbackFlashcards(title: string, content: string, count: number = 6) {
  const cleaned = cleanText(content);
  const keywords = getKeywords(content);
  const cards = [];

  const limit = Math.min(count, cleaned.length > 0 ? cleaned.length : 6);
  
  for (let i = 0; i < limit; i++) {
    const contextText = cleaned[i % cleaned.length] || "Key concept covering core materials and structural terminology.";
    const kw = keywords[i % keywords.length] || "concept";
    const capitalizeKw = kw.charAt(0).toUpperCase() + kw.slice(1);
    
    cards.push({
      front: `What is the core definition or operational mechanism of "${capitalizeKw}" within ${title || "the subject"}?`,
      back: contextText,
      mnemonic: `Remember it relates closely to: ${keywords[(i + 1) % keywords.length] || "the main study guide"}.`
    });
  }

  while (cards.length < count) {
    cards.push({
      front: `What is the primary objective of studying ${title || "this document"}?`,
      back: `To master definitions, connect key theories, and perform successfully on technical assessments.`,
      mnemonic: `Think about active synthesis and retention metrics.`
    });
  }

  return cards.slice(0, count);
}

function generateFallbackQuiz(title: string, content: string, count: number = 5) {
  const cleaned = cleanText(content);
  const keywords = getKeywords(content);
  const questions = [];

  const limit = Math.min(count, cleaned.length > 0 ? cleaned.length : 5);
  
  for (let i = 0; i < limit; i++) {
    const originalText = cleaned[i % cleaned.length] || "Active recall workflows ensure long term cognitive retention.";
    const kw = keywords[i % keywords.length] || "concept";
    const capitalizeKw = kw.charAt(0).toUpperCase() + kw.slice(1);
    
    const questionText = `Based on the active material review for "${title || "this topic"}", which option best describes the significance of "${capitalizeKw}"?`;
    
    const options = [
      originalText, 
      `It is purely a secondary observation that lacks empirical support under the standard framework of ${title || "this study"}.`,
      `It is historically defined as a static contradiction, contrary to the dynamic claims made in your notes.`,
      `It represents an outdated hypothesis that has been completely superseded by modern academic research.`
    ];

    const correctIndex = i % 4;
    const shuffledOptions = [...options];
    shuffledOptions[0] = options[correctIndex];
    shuffledOptions[correctIndex] = options[0];

    questions.push({
      id: `q_fb_${i + 1}`,
      questionText,
      options: shuffledOptions,
      correctAnswerIndex: correctIndex,
      explanation: `The textbook definition states: "${originalText}"`
    });
  }

  while (questions.length < count) {
    const i = questions.length;
    questions.push({
      id: `q_fb_${i + 1}`,
      questionText: `Which active study technique is strongly recommended for ${title || "this material"}?`,
      options: [
        `Ignoring flashcards and passively re-reading the textbook.`,
        `Doing multiple-choice quizzes followed by reviewing explanation logs.`,
        `Memorizing entire lines of text without asking follow-up questions.`,
        `Skipping conceptual analogies entirely.`
      ],
      correctAnswerIndex: 1,
      explanation: `Dynamic assessments paired with detailed correction logs significantly outperform passive reading techniques.`
    });
  }

  return {
    title: `${title || "Custom"} Self-Assessment`,
    questions: questions.slice(0, count)
  };
}

function generateFallbackRecommendations(attempts: any[], materials: any[]) {
  const subjectList = (materials || []).map(m => m.title).slice(0, 3);
  const focusAreas = [...subjectList, "Dynamic terminology", "Error explanation logs"];
  if (focusAreas.length < 3) {
    focusAreas.push("Active Recall Techniques", "Structured Reading Guides");
  }

  return {
    focusAreas: focusAreas.slice(0, 3),
    suggestedActions: [
      `Complete a review session for "${materials[0]?.title || "your first topic"}" using the mnemonic tips.`,
      `Attempt the practice quiz and carefully read the explanation logs for incorrect answers.`,
      `Draft a 100-word summary of key terms to test your own active recall limits.`
    ],
    reasoning: "Your current study pattern relies heavily on uploads. Combining structured summaries with flashcard retention will boost your overall test-recap performance!"
  };
}

// PLACEX AI Copilot Endpoints

// Helper: fallback generator for Digital Twin
function generateFallbackDigitalTwin(profile: any) {
  const cgpa = parseFloat(profile.cgpa) || 8.0;
  const dsa = profile.currentDsaLevel || "Intermediate";
  const languages = profile.programmingLanguages || ["Java", "C++"];
  const projectsStr = profile.projects || "None";
  const timeline = profile.placementTimeline || "3 months";

  const strengths = [
    languages[0] || "Java/C++",
    projectsStr.length > 5 ? "Project Implementation" : "CS Fundamentals",
    cgpa >= 8.5 ? "High Academics" : "Good Aptitude Foundations"
  ];
  const weaknesses = [
    dsa === "Beginner" ? "Advanced DSA & Optimization" : "System Design concepts",
    "Quantitative Aptitude speed drills",
    "Mock Interview communication under pressure"
  ];
  const riskAreas = [
    dsa === "Beginner" ? "Low coding solve count (DSA behind schedule)" : "Needs Dynamic Programming practice",
    cgpa < 8.0 ? "CGPA under 8.0 (Tougher shortlisting filters)" : "No formal mock interviews logged",
    "Time crunch (Placement season is " + timeline + " away)"
  ];

  const leetcodeSolved = dsa === "Beginner" ? 25 : dsa === "Intermediate" ? 85 : 210;
  const accuracy = dsa === "Beginner" ? 48 : dsa === "Intermediate" ? 64 : 81;
  const aptitudeScore = cgpa >= 8.5 ? "Strong" : "Medium";
  const dbmsScore = "Medium";

  const riskLevel = (cgpa < 7.5 || dsa === "Beginner" || timeline.includes("2 weeks") || timeline.includes("1 month")) ? "HIGH" : "MEDIUM";
  const reasons = [
    dsa === "Beginner" ? "DSA coding progress is behind target." : "Requires graphs & DP problem counts.",
    "Aptitude accuracy score needs speed improvement.",
    "No mock interview sessions completed yet."
  ];

  let daysRemaining = 90;
  if (timeline.includes("month")) {
    daysRemaining = parseInt(timeline) * 30;
  } else if (timeline.includes("week")) {
    daysRemaining = parseInt(timeline) * 7;
  }

  return {
    strengths,
    weaknesses,
    riskAreas,
    stats: {
      leetcodeSolved,
      accuracy,
      aptitudeScore,
      dbmsScore
    },
    riskLevel,
    reasons,
    daysRemaining
  };
}

// Helper: fallback generator for Roadmap
function generateFallbackRoadmap(profile: any, twin: any): string {
  const role = profile.dreamRole || "Software Developer";
  const companies = (profile.dreamCompanies || ["Amazon"]).join(", ");
  const dsa = profile.currentDsaLevel || "Intermediate";
  const timeline = profile.placementTimeline || "3 months";

  return `## 🗓️ PLACEX Custom Placement Preparation Roadmap
**Target:** ${role} at **${companies}**
**Current DSA:** ${dsa} | **Timeline:** ${timeline}

---

### ⏱️ Block 1: Quantitative & Logical Aptitude (Start)
*   **Aptitude Focus:** Percentage, Profit & Loss, Ratios, Averages, Number Systems.
*   **Logical Reasoning:** Coding-Decoding, Blood Relations, Syllogism.
*   **Resource Link:** [IndiaBIX Quantitative Aptitude Questions](https://www.indiabix.com/quantitative-aptitude/questions-and-answers/)

### ⏱️ Block 2: Coding DSA Foundations to Advanced
*   **Coding Foundations:** Arrays, Strings, Hashmaps, Two Pointers (solve 40 problems).
*   **Practice Link:** [Solve Array Practice Questions on Leetcode](https://leetcode.com/tag/array/)
*   **Advanced Structures:** Linked Lists, Stacks, Queues, Binary Trees, Graphs, Dynamic Programming.
*   **Practice Link:** [Solve Tree Questions on Leetcode](https://leetcode.com/tag/tree/)

### ⏱️ Block 3: Domain-Based Coding & CS Theory
*   **Domain Coding:** Specific drills for target role: *${role}*.
*   **CS Subjects:** Database Management Systems (DBMS), SQL Joins, Operating Systems, Computer Networks.
*   **Practice Link:** [HackerRank SQL Database Drills](https://www.hackerrank.com/domains/sql)
*   **Projects Optimization:** Optimize and document: *${profile.projects.split(',')[0] || "Main Project"}*.

### ⏱️ Block 4: Group Discussion (GD) Tactics
*   **Guidance:** Learn how to start, structure arguments, and speak with impact.
*   **GD Strategy Guide:** [GeeksforGeeks Group Discussion Preparation](https://www.geeksforgeeks.org/group-discussion-tips/)
*   **Hot Topics:** Tech trends, social essays, business case studies.

### ⏱️ Block 5: Technical Mock Interviews & Timed OAs
*   **Mock OAs:** Practice online assessments simulating the test environments of **${profile.dreamCompanies[0] || "Amazon"}**.
*   **System Design:** Master caching, load balancers, database scaling.
*   **Tech Drills Guide:** [GeeksforGeeks Top Interview Coding Problems](https://www.geeksforgeeks.org/must-do-coding-questions-for-companies-like-amazon-microsoft-google/)

### ⏱️ Block 6: HR Mock Rounds & Behavioral Prep (End)
*   **Mock Rounds:** Focus on Leadership Principles and behavioral scenarios.
*   **Behavioral Method:** Answer using the **STAR Method** (Situation, Task, Action, Result).
*   **HR Question Bank:** [Common HR Interview Questions and Answers Guide](https://www.geeksforgeeks.org/hr-interview-questions/)
`;
}

// Helper: Extract LeetCode username from URL or raw text
function extractLeetCodeUsername(profileUrlOrUsername: string): string {
  if (!profileUrlOrUsername) return "";
  let clean = profileUrlOrUsername.trim();
  if (clean.endsWith("/")) {
    clean = clean.slice(0, -1);
  }
  try {
    if (clean.includes("leetcode.com")) {
      const parts = clean.split("leetcode.com/");
      if (parts.length > 1) {
        const subParts = parts[1].split("/");
        if (subParts[0] === "u" && subParts.length > 1) {
          return subParts[1];
        }
        return subParts[0];
      }
    }
  } catch (e) {
    // ignore
  }
  if (clean.includes("/")) {
    const parts = clean.split("/");
    return parts[parts.length - 1];
  }
  return clean;
}

// Helper: Query LeetCode stats from official GraphQL / public APIs
async function fetchLeetCodeStats(username: string) {
  if (!username) return null;
  // 1. Try public GraphQL query first
  try {
    const query = `
      query userProblemsSolved($username: String!) {
        allQuestionsCount {
          difficulty
          count
        }
        matchedUser(username: $username) {
          submitStatsGlobal {
            acSubmissionNum {
              difficulty
              count
              submissions
            }
          }
        }
      }
    `;
    
    const response = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
      },
      body: JSON.stringify({
        query,
        variables: { username }
      })
    });
    
    if (response.ok) {
      const data: any = await response.json();
      if (data?.data?.matchedUser) {
        const stats = data.data.matchedUser.submitStatsGlobal.acSubmissionNum;
        const allStats = stats.find((s: any) => s.difficulty === "All");
        const totalSolved = allStats?.count || 0;
        const totalSubmissions = allStats?.submissions || 0;
        const accuracy = totalSubmissions > 0 ? Math.round((totalSolved / totalSubmissions) * 100) : 60;
        return { totalSolved, accuracy };
      }
    }
  } catch (err: any) {
    console.warn("GraphQL LeetCode fetch failed:", err.message);
  }
  
  // 2. Fallbacks
  try {
    const response = await fetch(`https://leetcode-api-faisal.vercel.app/${username}`);
    if (response.ok) {
      const data: any = await response.json();
      if (data?.totalSolved !== undefined) {
        const totalSolved = data.totalSolved;
        const accuracy = data.acceptanceRate ? Math.round(parseFloat(data.acceptanceRate)) : 60;
        return { totalSolved, accuracy };
      }
    }
  } catch (err: any) {
    console.warn("Faisal API LeetCode fetch failed:", err.message);
  }

  try {
    const response = await fetch(`https://alfa-leetcode-api.onrender.com/${username}/solved`);
    if (response.ok) {
      const data: any = await response.json();
      if (data?.solvedProblem !== undefined) {
        return { totalSolved: data.solvedProblem, accuracy: 60 };
      }
    }
  } catch (err: any) {
    console.warn("Alfa API LeetCode fetch failed:", err.message);
  }

  return null;
}

// 1. Digital Twin Generator
app.post("/api/placex/profile", async (req: Request, res: Response) => {
  const { profile } = req.body;
  if (!profile) {
    return res.status(400).json({ error: "Profile details are required." });
  }

  // Fetch live LeetCode stats if profile is provided
  let leetcodeStats = null;
  if (profile.leetcodeProfile) {
    const username = extractLeetCodeUsername(profile.leetcodeProfile);
    if (username) {
      leetcodeStats = await fetchLeetCodeStats(username);
      console.log(`Live LeetCode Stats fetched for username: ${username}`, leetcodeStats);
    }
  }

  if (!ai) {
    console.log("No Gemini API key - returning fallback digital twin.");
    const twin = generateFallbackDigitalTwin(profile);
    if (leetcodeStats) {
      twin.stats.leetcodeSolved = leetcodeStats.totalSolved;
      twin.stats.accuracy = leetcodeStats.accuracy;
      
      const cgpa = parseFloat(profile.cgpa) || 8.0;
      twin.riskLevel = (cgpa < 7.5 || leetcodeStats.totalSolved < 40 || leetcodeStats.accuracy < 45) ? "HIGH" : (cgpa < 8.2 || leetcodeStats.totalSolved < 100) ? "MEDIUM" : "LOW";
      
      const newReasons = [];
      if (leetcodeStats.totalSolved < 120) {
        newReasons.push(`Low LeetCode count (${leetcodeStats.totalSolved} solved). Solve at least 120+ to unlock tier-1 product offers.`);
      }
      if (leetcodeStats.accuracy < 60) {
        newReasons.push(`Solve accuracy is below 60% (${leetcodeStats.accuracy}%). Study explanations carefully.`);
      }
      if (cgpa < 8.0) {
        newReasons.push("CGPA under 8.0 (Tougher shortlisting filters).");
      }
      
      twin.reasons = newReasons;
      if (twin.reasons.length === 0) {
        twin.reasons.push("Prepare optimally. Complete regular mock simulation rounds.");
      }
    }
    return res.json(twin);
  }

  try {
    const prompt = `Analyze this student's placement preparation profile:
${JSON.stringify(profile)}

Identify specific:
1. "strengths": 3 concrete technical/academic strengths based on their programming languages, cgpa, and projects.
2. "weaknesses": 3 specific concepts or skills they need to improve (e.g. quant aptitude speed, specific DSA areas).
3. "riskAreas": 3 critical risks to their placement success (e.g. low LeetCode count, CGPA bottlenecks, or timeline constraint).
4. "stats": Estimate their current performance:
   - "leetcodeSolved": (Beginner: 15-30, Intermediate: 60-110, Advanced: 180-300+)
   - "accuracy": percentage (e.g. 45 to 88)
   - "aptitudeScore": "Weak" | "Medium" | "Strong"
   - "dbmsScore": "Weak" | "Medium" | "Strong"
5. "riskLevel": Overall risk of not getting placed in their dream company ("LOW" | "MEDIUM" | "HIGH").
6. "reasons": 2 to 3 bullet reasons for this risk level.
7. "daysRemaining": Est. days remaining based on timeline "${profile.placementTimeline}".

Output must strictly match the JSON schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
            riskAreas: { type: Type.ARRAY, items: { type: Type.STRING } },
            stats: {
              type: Type.OBJECT,
              properties: {
                leetcodeSolved: { type: Type.INTEGER },
                accuracy: { type: Type.INTEGER },
                aptitudeScore: { type: Type.STRING },
                dbmsScore: { type: Type.STRING }
              },
              required: ["leetcodeSolved", "accuracy", "aptitudeScore", "dbmsScore"]
            },
            riskLevel: { type: Type.STRING },
            reasons: { type: Type.ARRAY, items: { type: Type.STRING } },
            daysRemaining: { type: Type.INTEGER }
          },
          required: ["strengths", "weaknesses", "riskAreas", "stats", "riskLevel", "reasons", "daysRemaining"]
        }
      }
    });

    const twin = JSON.parse(response.text?.trim() || "{}");
    if (leetcodeStats) {
      twin.stats.leetcodeSolved = leetcodeStats.totalSolved;
      twin.stats.accuracy = leetcodeStats.accuracy;
      
      const cgpa = parseFloat(profile.cgpa) || 8.0;
      twin.riskLevel = (cgpa < 7.5 || leetcodeStats.totalSolved < 40 || leetcodeStats.accuracy < 45) ? "HIGH" : (cgpa < 8.2 || leetcodeStats.totalSolved < 100) ? "MEDIUM" : "LOW";
      
      const newReasons = [];
      if (leetcodeStats.totalSolved < 120) {
        newReasons.push(`Low LeetCode count (${leetcodeStats.totalSolved} solved). Solve at least 120+ to unlock tier-1 product offers.`);
      }
      if (leetcodeStats.accuracy < 60) {
        newReasons.push(`Solve accuracy is below 60% (${leetcodeStats.accuracy}%). Study explanations carefully.`);
      }
      if (cgpa < 8.0) {
        newReasons.push("CGPA under 8.0 (Tougher shortlisting filters).");
      }
      
      const otherReasons = (twin.reasons || []).filter((r: string) => !r.toLowerCase().includes("leetcode") && !r.toLowerCase().includes("accuracy") && !r.toLowerCase().includes("cgpa"));
      twin.reasons = [...newReasons, ...otherReasons].slice(0, 3);
      if (twin.reasons.length === 0) {
        twin.reasons.push("Prepare optimally. Complete regular mock simulation rounds.");
      }
    }
    return res.json(twin);
  } catch (error: any) {
    console.warn("Digital Twin generation failed (Gemini failed, using fallback):", error);
    const twin = generateFallbackDigitalTwin(profile);
    if (leetcodeStats) {
      twin.stats.leetcodeSolved = leetcodeStats.totalSolved;
      twin.stats.accuracy = leetcodeStats.accuracy;
      
      const cgpa = parseFloat(profile.cgpa) || 8.0;
      twin.riskLevel = (cgpa < 7.5 || leetcodeStats.totalSolved < 40 || leetcodeStats.accuracy < 45) ? "HIGH" : (cgpa < 8.2 || leetcodeStats.totalSolved < 100) ? "MEDIUM" : "LOW";
      
      const newReasons = [];
      if (leetcodeStats.totalSolved < 120) {
        newReasons.push(`Low LeetCode count (${leetcodeStats.totalSolved} solved). Solve at least 120+ to unlock tier-1 product offers.`);
      }
      if (leetcodeStats.accuracy < 60) {
        newReasons.push(`Solve accuracy is below 60% (${leetcodeStats.accuracy}%). Study explanations carefully.`);
      }
      if (cgpa < 8.0) {
        newReasons.push("CGPA under 8.0 (Tougher shortlisting filters).");
      }
      twin.reasons = newReasons;
      if (twin.reasons.length === 0) {
        twin.reasons.push("Prepare optimally. Complete regular mock simulation rounds.");
      }
    }
    return res.json(twin);
  }
});

app.post("/api/placex/leetcode-stats", async (req: Request, res: Response) => {
  const { leetcodeProfile } = req.body;
  if (!leetcodeProfile) {
    return res.status(400).json({ error: "LeetCode profile is required." });
  }
  const username = extractLeetCodeUsername(leetcodeProfile);
  if (!username) {
    return res.status(400).json({ error: "Could not parse LeetCode username." });
  }
  const stats = await fetchLeetCodeStats(username);
  if (stats) {
    return res.json(stats);
  } else {
    return res.status(404).json({ error: "Could not retrieve statistics. Make sure the profile username is correct and public." });
  }
});

// 2. Roadmap Generator
app.post("/api/placex/roadmap", async (req: Request, res: Response) => {
  const { profile, twin } = req.body;
  if (!profile) {
    return res.status(400).json({ error: "Profile details are required." });
  }

  if (!ai) {
    const roadmap = generateFallbackRoadmap(profile, twin);
    return res.json({ roadmap });
  }

  try {
    const prompt = `You are an expert Placement Officer and Career Strategist.
Create a highly personalized, structured placement preparation study plan and roadmap for this student covering the entire syllabus from start to end in 6 distinct blocks:
1. Aptitude (Quantitative and Logical Reasoning)
2. Coding DSA (Foundations to Advanced)
3. Domain-Based Coding (tailored to targeted role ${profile.dreamRole})
4. Group Discussion (GD) Prep
5. Tech Mock & Online Assessment Timed Prep
6. HR Mock Rounds & STAR Method Behavioral Prep

Student Profile:
${JSON.stringify(profile)}

Digital Twin details:
- Strengths: ${(twin?.strengths || []).join(", ")}
- Weaknesses: ${(twin?.weaknesses || []).join(", ")}
- Risks: ${(twin?.riskAreas || []).join(", ")}

Generate a detailed roadmap in Markdown format. Make sure to keep the tone encouraging, structured, and extremely practical.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt
    });

    return res.json({ roadmap: response.text || "No roadmap generated." });
  } catch (error: any) {
    console.warn("Roadmap generation failed (Gemini failed, using fallback):", error);
    const roadmap = generateFallbackRoadmap(profile, twin);
    return res.json({ roadmap });
  }
});

// 3. Daily Planner Agent
app.post("/api/placex/daily-tasks", async (req: Request, res: Response) => {
  const { profile, twin } = req.body;
  if (!profile) {
    return res.status(400).json({ error: "Profile details are required." });
  }

  const defaultTasks = [
    { text: `Solve 3 graph/tree problems on [LeetCode Problems Tag](https://leetcode.com/tag/tree/)`, completed: false },
    { text: `Complete database query drills on [HackerRank SQL Domain](https://www.hackerrank.com/domains/sql)`, completed: false },
    { text: `Master Group Discussion tactics on [GeeksforGeeks GD Prep Guide](https://www.geeksforgeeks.org/group-discussion-tips/)`, completed: false },
    { text: `Practice Aptitude speed drills on [IndiaBIX Quantitative Aptitude](https://www.indiabix.com/quantitative-aptitude/questions-and-answers/)`, completed: false }
  ];

  if (!ai) {
    return res.json({ tasks: defaultTasks });
  }

  try {
    const prompt = `You are a Placement Coach Daily Planner Agent.
Based on the student's details, create exactly 4 highly specific daily tasks they should complete today to stay on track.
Review their profile and digital twin:
- Targeted Role: ${profile.dreamRole}
- Daily Available Hours: ${profile.dailyAvailableHours}
- DSA level: ${profile.currentDsaLevel}
- Strengths: ${(twin?.strengths || []).join(", ")}
- Weaknesses: ${(twin?.weaknesses || []).join(", ")}

Task criteria:
- Each task should estimate how long it will take, fitting within the user's available ${profile.dailyAvailableHours} hours.
- EVERY task text MUST include a valid clickable Markdown link (e.g., [Solve Arrays on LeetCode](https://leetcode.com/tag/array/) or [Practice SQL Joins on HackerRank](https://www.hackerrank.com/domains/sql) or [Read GD strategy tips on GeeksforGeeks](https://www.geeksforgeeks.org/group-discussion-tips/)) pointing to external online practice or reading resources. Do NOT output plain-text tasks without links.
- Output must match the requested JSON array schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING, description: "Detailed task description containing a Markdown link" },
              completed: { type: Type.BOOLEAN, description: "Default false" }
            },
            required: ["text", "completed"]
          }
        }
      }
    });

    const result = JSON.parse(response.text?.trim() || "[]");
    return res.json({ tasks: result.length === 4 ? result : defaultTasks });
  } catch (error: any) {
    console.warn("Daily tasks failed (using default):", error);
    return res.json({ tasks: defaultTasks });
  }
});

// 4. Company Predictor
app.post("/api/placex/predict-readiness", async (req: Request, res: Response) => {
  const { resumeText, profile } = req.body;
  if (!resumeText) {
    return res.status(400).json({ error: "Resume text is required." });
  }

  const defaultPredictions = [
    { company: "TCS", readiness: 92, explanation: "Excellent academic record and foundational coding skills. Highly ready for standard onboarding tests." },
    { company: "Infosys", readiness: 88, explanation: "Strong alignment with programming core, but should practice quantitative logical speed drills." },
    { company: "Amazon", readiness: 48, explanation: "Requires advanced DSA problem-solving. Need to build stronger projects in backend architectures and solve LeetCode medium/hard levels." },
    { company: "Google", readiness: 32, explanation: "Competitive coding is a bottleneck. Recommend mastering advanced structures (graphs, trees, DP) and dynamic complexity optimization." }
  ];

  if (!ai) {
    return res.json({ predictions: defaultPredictions });
  }

  try {
    const prompt = `You are a Career Readiness Predictor AI.
Analyze the following student resume text alongside their target profile details:
Resume:
${resumeText}

Profile Details:
${JSON.stringify(profile)}

Assess and predict their placement readiness (0% to 100%) for these four companies:
1. TCS (Service)
2. Infosys (Service)
3. Amazon (Product SDE)
4. Google (Product SDE)

Provide a constructive explanation (2-3 sentences) detailing why they received that score and what critical skill/gap they must solve to increase their chances.
Output must match the JSON schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            predictions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  company: { type: Type.STRING },
                  readiness: { type: Type.INTEGER },
                  explanation: { type: Type.STRING }
                },
                required: ["company", "readiness", "explanation"]
              }
            }
          },
          required: ["predictions"]
        }
      }
    });

    const result = JSON.parse(response.text?.trim() || "{}");
    return res.json(result);
  } catch (error: any) {
    console.warn("Readiness prediction failed (using fallback):", error);
    return res.json({ predictions: defaultPredictions });
  }
});

// 4.5 Document Parser
app.post("/api/placex/parse-resume", async (req: Request, res: Response) => {
  const { fileData, fileName } = req.body;
  if (!fileData) {
    return res.status(400).json({ error: "No file data provided." });
  }

  try {
    const buffer = Buffer.from(fileData, "base64");
    let text = "";

    if (fileName.toLowerCase().endsWith(".pdf")) {
      const parser = new PDFParse({ data: buffer });
      const parsed = await parser.getText();
      text = parsed.text;
    } else if (fileName.toLowerCase().endsWith(".docx")) {
      const parsed = await mammoth.extractRawText({ buffer });
      text = parsed.value;
    } else if (fileName.toLowerCase().endsWith(".txt")) {
      text = buffer.toString("utf8");
    } else {
      return res.status(400).json({ error: "Unsupported file format. Please upload PDF, DOCX, or TXT." });
    }

    return res.json({ text });
  } catch (err: any) {
    console.error("Error parsing document:", err);
    return res.status(500).json({ error: "Failed to parse document: " + err.message });
  }
});

// 4.6 Custom Company Predictor (Grounding with Web Search)
app.post("/api/placex/predict-company", async (req: Request, res: Response) => {
  const { resumeText, profile, companyName } = req.body;
  if (!resumeText || !companyName) {
    return res.status(400).json({ error: "Resume text and company name are required." });
  }

  const defaultExplanation = `Based on your profile, you have strong core coding foundations, but targeting ${companyName} requires specializing in their typical tech stack and solving medium-to-hard coding problems.`;
  const defaultPrediction = {
    company: companyName,
    readiness: 65,
    explanation: defaultExplanation
  };

  if (!ai) {
    return res.json(defaultPrediction);
  }

  try {
    const prompt = `You are a Career Readiness Predictor AI.
We want to evaluate the student's hiring readiness for the company: "${companyName}".
First, search the web to understand "${companyName}"'s typical interview process, software engineer hiring bar, tech stack, and standard online assessment difficulty (e.g., LeetCode medium/hard, SQL requirements, system design expectations).

Analyze the student's resume and target profile:
Resume:
${resumeText}

Profile Details:
${JSON.stringify(profile)}

Based on this web search and their profile details, assess and predict their placement readiness (0% to 100%) for "${companyName}".
Provide a constructive explanation (3-4 sentences) detailing why they received that score, citing typical ${companyName} hiring requirements from your web search, and listing the critical skills/gaps they must solve to increase their chances.

Output must match the JSON schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            company: { type: Type.STRING },
            readiness: { type: Type.INTEGER },
            explanation: { type: Type.STRING }
          },
          required: ["company", "readiness", "explanation"]
        }
      }
    });

    const result = JSON.parse(response.text?.trim() || "{}");
    return res.json(result);
  } catch (error: any) {
    console.warn(`Readiness prediction failed for ${companyName} (using fallback):`, error);
    return res.json(defaultPrediction);
  }
});

// 5. Adaptive Interview Simulator
app.post("/api/placex/interview/chat", async (req: Request, res: Response) => {
  const { selectedCompany, profile, twin, message, history } = req.body;

  if (!profile) {
    return res.status(400).json({ error: "Profile details are required." });
  }

  if (!ai) {
    // Basic fallback interview simulator chat
    const name = profile.displayName || "Candidate";
    if (!history || history.length === 0) {
      return res.json({
        text: `### ${selectedCompany} Mock Interview
Hello ${name}! I'm your mock interviewer representing **${selectedCompany}**. 
Based on your profile, you are targeting the **${profile.dreamRole}** role. I see you have worked on: *${profile.projects || "Projects"}* using *${profile.programmingLanguages.join(", ") || "Coding languages"}*.

Let's begin. **Can you explain the architecture of your primary project, specifically detailing what database optimizations or data flow structures you implemented?**`
      });
    }

    const lowerMsg = (message || "").trim().toLowerCase();
    const isDonotKnow = lowerMsg.length < 2 || lowerMsg === "i dont know" || lowerMsg === "i don't know" || lowerMsg.includes("don't know") || lowerMsg.includes("dont know") || lowerMsg.includes("no idea") || lowerMsg === "skip" || lowerMsg === "pass";
    const histLen = history.length;
    let text = "";

    if (histLen === 1 || histLen === 2) {
      // User just answered the first question (Project Architecture)
      if (isDonotKnow) {
        text = `No worries, project architecture can get complex. Let's pivot to check your database management systems (DBMS) foundations instead.
Can you explain the difference between a **Left Join** and an **Inner Join** in SQL, and when you would use each?`;
      } else if (lowerMsg.length < 15) {
        text = `That answer is a bit brief. Could you elaborate on the specific steps, database optimizations, or data flow structures you introduced?`;
      } else {
        text = `Got it. That sounds like a solid starting point.
Let's follow up on database performance: Can you describe your familiarity with **normalization (1NF, 2NF, 3NF)** and explain why we normalize tables?`;
      }
    } else if (histLen === 3 || histLen === 4) {
      // User answered the second question (DBMS/elaboration)
      if (isDonotKnow) {
        text = `Understood. Let's move on to coding and data structures.
Suppose you are asked to design an algorithm to find duplicate elements in an array of size $N$ with elements from $1$ to $N$.
How would you solve it? Explain your approach.`;
      } else if (lowerMsg.length < 15) {
        text = `Could you explain that concept in a bit more detail, perhaps with a quick example of a query or schema?`;
      } else {
        text = `Great! Now let's move on to coding problem-solving.
Suppose you are asked to design an algorithm to find duplicates in an array of size $N$ with elements from $1$ to $N$.
How would you solve it in **$O(N)$ time complexity** and **$O(1)$ space complexity**? Explain your approach.`;
      }
    } else if (histLen === 5 || histLen === 6) {
      // User answered the third question (DSA)
      if (isDonotKnow) {
        text = `Coding under pressure is challenging. Let's transition to a behavioral scenario instead.
Describe a scenario in your project work where you faced a significant technical conflict or blockade.
What was the **Situation**, what **Action** did you take, and what was the **Result** (using the **STAR method**)?`;
      } else if (lowerMsg.length < 15) {
        text = `That approach needs a bit more detail. Can you analyze the time and space complexity (Big O notation) of your proposed solution?`;
      } else if (lowerMsg.includes("array") || lowerMsg.includes("complexity") || lowerMsg.includes("time") || lowerMsg.includes("space") || lowerMsg.includes("big o") || lowerMsg.includes("loop") || lowerMsg.includes("hash")) {
        text = `Good analysis of the complexities. From a behavioral standpoint:
Describe a scenario in your project work where you faced a significant technical conflict or blockade.
What was the **Situation**, what **Action** did you take, and what was the **Result** (using the **STAR method**)?`;
      } else {
        text = `Interesting approach. How would you handle edge cases such as empty arrays or invalid inputs? Once you explain that, we will pivot to behavioral questions.`;
      }
    } else if (histLen === 7 || histLen === 8) {
      // User answered the behavioral question
      if (isDonotKnow) {
        text = `That is fine. Mock interviews are meant for learning and practice!
Let's conclude. Based on our discussion, you should focus on coding algorithms and database normalization concepts. Revise these areas and feel free to start another round!`;
      } else if (lowerMsg.length < 25) {
        text = `A professional behavioral answer should be more detailed. Can you explain the specific actions you took to resolve the issue, and what the final outcome was?`;
      } else {
        text = `Excellent. You structured that answer very well using the STAR method.
That concludes our technical mock interview today! We will evaluate your performance and update your readiness metrics. Excellent effort!`;
      }
    } else {
      // Wrap up / completed state
      text = `This mock interview is complete.
You can reset the session using the **Reset Interview** button above to try another company or practice again.`;
    }

    return res.json({ text });
  }

  try {
    const name = profile.displayName || "Scholar";
    const systemInstruction = `You are a PLACEX AI Adaptive Mock Interviewer representing the company: ${selectedCompany}.
Your job is to conduct a realistic, high-bar technical and behavioral mock interview for a student named ${name} who is targeting the role: ${profile.dreamRole}.

Student Profile:
- Branch: ${profile.branch}
- CGPA: ${profile.cgpa}
- DSA Level: ${profile.currentDsaLevel}
- Programming Languages: ${(profile.programmingLanguages || []).join(", ")}
- Projects: ${profile.projects}
- Certifications: ${profile.certifications}

Digital Twin Gaps/Risks:
- Strengths: ${(twin?.strengths || []).join(", ")}
- Weaknesses: ${(twin?.weaknesses || []).join(", ")}
- Risks: ${(twin?.riskAreas || []).join(", ")}

Mock Interview Rules:
1. Conduct the interview strictly one question at a time. Do NOT list multiple questions.
2. If this is the start (no history), welcome the student, introduce yourself as the recruitment engineer for ${selectedCompany}, and ask them to briefly walk you through the core technical challenges of their projects.
3. Review their responses dynamically. Do not give generic compliments. Be a real interviewer:
   - If they describe a project, ask them how they would optimize its speed, handle caching, scale the DB, or handle concurrency.
   - If they outline a coding algorithm, ask them to analyze its Time & Space Complexity using Big O notation, or handle specific edge cases (e.g. null inputs, array overflows).
   - If they respond to a behavioral question, evaluate their answer against the STAR Method (Situation, Task, Action, Result) and push for deeper details on their individual role.
4. Keep the questions tailored to the company's hiring bar. Search the web to understand ${selectedCompany}'s actual software engineer/developer interview practices, tech stacks, and requirements to ask highly tailored context-based questions.
5. Render all math, complex code blocks, and analysis in clean Markdown.
6. CRITICAL - CONTEXTUAL REASONING & HANDLING NON-ANSWERS:
   - If the candidate says "I don't know", "no idea", "skip", "pass", or gives an extremely short/vague response (less than 10-15 words):
     - DO NOT say "Excellent", "Great", "Good", "Excellent explanation", or give ANY compliments or praises whatsoever. Saying "Excellent explanation" to "I don't know" is absurd and strictly forbidden.
     - Acknowledge their lack of knowledge or brief response professionally (e.g. "I understand. Let's pivot to a different topic." or "That is a very brief answer. Can you elaborate further?").
     - Pivot to a simpler question, ask a follow-up to guide them, or check a different technical foundation (e.g. basic DSA, SQL joins, or language fundamentals) or behavioral context.
     - Note the gap in their profile/knowledge for the final assessment.
7. CRITICAL - ANSWER VALIDATION:
   - Read the candidate's answer carefully. If their technical explanation is incorrect, incomplete, or contains logical errors, call out the specific mistake politely and ask them to correct or explain it. Do not let incorrect answers pass with generic praises.`;

    const chatContents = [...(history || [])];
    if (message) {
      chatContents.push({
        role: "user",
        parts: [{ text: message }]
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: chatContents,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }]
      }
    });

    return res.json({ text: response.text || "Interview connection timed out. Let's try that answer again." });
  } catch (error: any) {
    console.warn("Interview simulator chat failed (using fallback):", error);
    return res.json({ text: `Connection issue. Let's continue. Can you describe how you handle database normalization or optimization in your SQL applications?` });
  }
});

// --- Simple JSON File-Based Database for Offline/Sandbox Auth ---
const USERS_FILE_PATH = path.join(process.cwd(), "data", "users.json");

interface DBUser {
  userId: string;
  email: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
  learningPreferences: {
    pace: "slow" | "medium" | "fast";
    style: "visual" | "textual" | "interactive";
    interests: string;
  };
  streakCount: number;
  lastActiveAt: string;
}

function initUsersDB() {
  const dir = path.dirname(USERS_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(USERS_FILE_PATH)) {
    const seedUsers: DBUser[] = [
      {
        userId: "recruiter_id_101",
        email: "demo@gmail.com",
        displayName: "Guest",
        passwordHash: "demo123",
        createdAt: new Date().toISOString(),
        learningPreferences: {
          pace: "medium",
          style: "interactive",
          interests: "Assessing AI study tools"
        },
        streakCount: 7,
        lastActiveAt: new Date().toISOString()
      }
    ];
    fs.writeFileSync(USERS_FILE_PATH, JSON.stringify(seedUsers, null, 2), "utf8");
  }
}

function readUsersFromDB(): DBUser[] {
  try {
    initUsersDB();
    const dataTxt = fs.readFileSync(USERS_FILE_PATH, "utf8");
    return JSON.parse(dataTxt) || [];
  } catch (err) {
    console.error("Failed to read user database:", err);
    return [];
  }
}

function writeUsersToDB(users: DBUser[]) {
  try {
    fs.writeFileSync(USERS_FILE_PATH, JSON.stringify(users, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write to user database:", err);
  }
}

// 6. User Authentication: Register
app.post("/api/auth/register", (req: Request, res: Response) => {
  const { email, password, displayName, learningPreferences } = req.body;

  if (!email || !password || !displayName) {
    return res.status(400).json({ error: "Email, password, and display name are required." });
  }

  const users = readUsersFromDB();
  const normalizedEmail = email.toLowerCase().trim();

  const exists = users.find(u => u.email.toLowerCase() === normalizedEmail);
  if (exists) {
    return res.status(400).json({ error: "Email address is already registered." });
  }

  const userId = "db_" + Math.random().toString(36).substring(2, 11);
  const newUser: DBUser = {
    userId,
    email: normalizedEmail,
    displayName: displayName.trim(),
    passwordHash: password,
    createdAt: new Date().toISOString(),
    learningPreferences: learningPreferences || { pace: "medium", style: "interactive", interests: "" },
    streakCount: 1,
    lastActiveAt: new Date().toISOString()
  };

  users.push(newUser);
  writeUsersToDB(users);

  const { passwordHash, ...safeUser } = newUser;
  return res.json(safeUser);
});

// 7. User Authentication: Login
app.post("/api/auth/login", (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const users = readUsersFromDB();
  const normalizedEmail = email.toLowerCase().trim();

  const user = users.find(u => u.email.toLowerCase() === normalizedEmail && u.passwordHash === password);
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  user.lastActiveAt = new Date().toISOString();
  writeUsersToDB(users);

  const { passwordHash, ...safeUser } = user;
  return res.json(safeUser);
});

// GET API to retrieve generic JSON storage
app.get("/api/storage/:userId/:key", (req: Request, res: Response) => {
  const { userId, key } = req.params;
  const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, "");
  const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, "");
  
  const storageFilePath = path.join(process.cwd(), "data", "storage", safeUserId, `${safeKey}.json`);
  
  if (!fs.existsSync(storageFilePath)) {
    return res.json([]);
  }
  
  try {
    const dataTxt = fs.readFileSync(storageFilePath, "utf8");
    return res.json(JSON.parse(dataTxt));
  } catch (err) {
    console.error("Failed to read backend storage file:", err);
    return res.status(500).json({ error: "Failed to read storage data." });
  }
});

// POST API to save generic JSON storage
app.post("/api/storage/:userId/:key", (req: Request, res: Response) => {
  const { userId, key } = req.params;
  const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, "");
  const safeKey = key.replace(/[^a-zA-Z0-9_-]/g, "");
  
  const userStorageDir = path.join(process.cwd(), "data", "storage", safeUserId);
  if (!fs.existsSync(userStorageDir)) {
    fs.mkdirSync(userStorageDir, { recursive: true });
  }
  
  const storageFilePath = path.join(userStorageDir, `${safeKey}.json`);
  
  try {
    fs.writeFileSync(storageFilePath, JSON.stringify(req.body, null, 2), "utf8");
    return res.json({ success: true });
  } catch (err) {
    console.error("Failed to write backend storage file:", err);
    return res.status(500).json({ error: "Failed to write storage data." });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve SPA index file
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Full-stack server running on host 0.0.0.0, port ${PORT}`);
  });
}

startServer();
