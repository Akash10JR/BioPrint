import React, { createContext, useState } from "react";

export const ThemeContext = createContext<any>(null);

/* --- COLOR PALETTES --- */

const lightPalette = {
  background: "#F8FAFC",
  card: "#FFFFFF",
  text: "#0F172A",
  subText: "#64748B",
  primary: "#3B82F6",
  secondary: "#8B5CF6",
};

const darkPalette = {
  background: "#0F172A",
  card: "#1E293B",
  text: "#F8FAFC",
  subText: "#94A3B8",
  primary: "#3B82F6",
  secondary: "#8B5CF6",
};

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [darkMode, setDarkMode] = useState(false);

  const theme = darkMode ? darkPalette : lightPalette;

  return (
    <ThemeContext.Provider value={{ theme, darkMode, setDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
}