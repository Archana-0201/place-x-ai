export interface StudyTheme {
  id: string;
  name: string;
  description: string;
  colors: {
    accent: string;       // HEX/RGB main color
    accentHover: string;  // HEX/RGB interactive hover representation
    accentMuted: string;  // HEX/RGB high-transparency container color
    accentBorder: string; // HEX/RGB bordered subtle lines
    accentGlow: string;   // HEX/RGB shadow element highlight
    text: string;         // HEX text labels contrast (e.g., green-400 / amber-400)
  };
}

export const STUDY_THEMES: StudyTheme[] = [
  {
    id: "emerald",
    name: "Emerald Oasis",
    description: "Classic scholarly green for maximum executive focus and memory organization.",
    colors: {
      accent: "#10b981",
      accentHover: "#059669",
      accentMuted: "rgba(16, 185, 129, 0.1)",
      accentBorder: "rgba(16, 185, 129, 0.25)",
      accentGlow: "rgba(16, 185, 129, 0.20)",
      text: "#34d399",
    }
  },
  {
    id: "violet",
    name: "Cyber Violet",
    description: "Ambient violet-purple aura ideal for creative flow-states and coding logic.",
    colors: {
      accent: "#8b5cf6",
      accentHover: "#7c3aed",
      accentMuted: "rgba(139, 92, 246, 0.1)",
      accentBorder: "rgba(139, 92, 246, 0.25)",
      accentGlow: "rgba(139, 92, 246, 0.20)",
      text: "#a78bfa",
    }
  },
  {
    id: "gold",
    name: "Sunset Amber",
    description: "Warm golden glow that boosts cognitive clarity and morning motivation.",
    colors: {
      accent: "#f59e0b",
      accentHover: "#d97706",
      accentMuted: "rgba(245, 158, 11, 0.1)",
      accentBorder: "rgba(245, 158, 11, 0.25)",
      accentGlow: "rgba(245, 158, 11, 0.20)",
      text: "#fbbf24",
    }
  },
  {
    id: "ruby",
    name: "Cherry Ruby",
    description: "Bold crimson energizer for fast-paced study sprints and exam preparation.",
    colors: {
      accent: "#f43f5e",
      accentHover: "#e11d48",
      accentMuted: "rgba(244, 63, 94, 0.1)",
      accentBorder: "rgba(244, 63, 94, 0.25)",
      accentGlow: "rgba(244, 63, 94, 0.20)",
      text: "#fb7185",
    }
  },
  {
    id: "sky",
    name: "Serene Sky",
    description: "Cool ocean breezes that lower stress and support deep reading comprehension.",
    colors: {
      accent: "#0ea5e9",
      accentHover: "#0284c7",
      accentMuted: "rgba(14, 165, 233, 0.1)",
      accentBorder: "rgba(14, 165, 233, 0.25)",
      accentGlow: "rgba(14, 165, 233, 0.20)",
      text: "#38bdf8",
    }
  },
  {
    id: "aurora",
    name: "Nordic Aurora",
    description: "Luminous polar seafoam that is highly legible and relaxing on the eyes.",
    colors: {
      accent: "#14b8a6",
      accentHover: "#0d9488",
      accentMuted: "rgba(20, 184, 166, 0.1)",
      accentBorder: "rgba(20, 184, 166, 0.25)",
      accentGlow: "rgba(20, 184, 166, 0.20)",
      text: "#2dd4bf",
    }
  }
];

export const applyStudyTheme = (theme: StudyTheme) => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.setProperty("--brand-accent", theme.colors.accent);
  root.style.setProperty("--brand-accent-hover", theme.colors.accentHover);
  root.style.setProperty("--brand-accent-muted", theme.colors.accentMuted);
  root.style.setProperty("--brand-accent-border", theme.colors.accentBorder);
  root.style.setProperty("--brand-accent-glow", theme.colors.accentGlow);
  root.style.setProperty("--brand-text", theme.colors.text);
  localStorage.setItem("study_app_active_theme_id", theme.id);
};

export const getStoredTheme = (): StudyTheme => {
  if (typeof localStorage === "undefined") return STUDY_THEMES[0];
  const storedId = localStorage.getItem("study_app_active_theme_id");
  return STUDY_THEMES.find(t => t.id === storedId) || STUDY_THEMES[0];
};
