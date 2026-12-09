import React, { useContext } from "react";
import { View, StyleSheet, useWindowDimensions, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ThemeContext } from "../context/ThemeContext";

const getBioPrintSvgPattern = (isDark: boolean) => {
  const strokeColor = isDark ? "%23FCA5A5" : "%23DC2626";
  const accentColor = isDark ? "%2394A3B8" : "%23475569";
  const opacity = isDark ? "0.13" : "0.11";

  // Bespoke tileable SVG: Blood droplet, fingerprint concentric arcs, medical cross, & ECG pulse
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220' viewBox='0 0 220 220'>
    <g fill='none' stroke='${strokeColor}' stroke-width='1.4' opacity='${opacity}' stroke-linecap='round' stroke-linejoin='round'>
      <!-- Fingerprint Whorl Arcs (Top Left) -->
      <path d='M32 52 C32 34, 62 34, 62 52' />
      <path d='M37 54 C37 40, 57 40, 57 54' />
      <path d='M42 56 C42 46, 52 46, 52 56' />
      <path d='M27 50 C27 26, 67 26, 67 50 C67 62, 58 70, 47 70' />

      <!-- Blood Droplet (Top Right) -->
      <path d='M165 32 C165 32, 180 50, 180 60 A15 15 0 1 1 150 60 C150 50, 165 32, 165 32 Z' />
      <path d='M158 60 A7 7 0 0 0 165 67' />

      <!-- Medical Cross (Center) -->
      <path d='M105 95 H115 V105 H125 V115 H115 V125 H105 V115 H95 V105 H105 Z' stroke='${accentColor}' />

      <!-- ECG Pulse Line (Bottom Left) -->
      <path d='M20 165 H42 L48 150 L56 180 L64 158 L70 165 H92' stroke='${accentColor}' />

      <!-- Secondary Fingerprint Loop (Bottom Right) -->
      <path d='M155 170 C155 155, 182 155, 182 170' />
      <path d='M161 172 C161 162, 176 162, 176 172' />
      <circle cx='168.5' cy='173' r='2' />
    </g>
  </svg>`;

  return `url("data:image/svg+xml,${svg.replace(/\s+/g, " ").trim()}")`;
};

export default function AmbientBackground() {
  const { theme, darkMode } = useContext(ThemeContext);
  const { width, height } = useWindowDimensions();
  const isDark =
    darkMode === true ||
    theme.background === "#121212" ||
    theme.background === "#0F172A";

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          position: (Platform.OS === "web" ? "fixed" : "absolute") as any,
          overflow: "hidden",
          backgroundColor: isDark ? "#0B1120" : "#F8FAFC",
          zIndex: -1,
        },
      ]}
      pointerEvents="none"
    >
      {/* Subtle Crimson & Clinical Slate Atmospheric Glows */}
      <LinearGradient
        colors={[
          isDark ? "rgba(220, 38, 38, 0.22)" : "rgba(220, 38, 38, 0.14)",
          "transparent",
        ]}
        start={{ x: 0.5, y: 0.2 }}
        end={{ x: 0.5, y: 1 }}
        style={{
          position: "absolute",
          top: -height * 0.35,
          right: -width * 0.25,
          width: width * 0.9,
          height: width * 0.9,
          borderRadius: width,
        }}
      />

      <LinearGradient
        colors={[
          isDark ? "rgba(2, 132, 199, 0.18)" : "rgba(186, 230, 253, 0.85)",
          "transparent",
        ]}
        start={{ x: 0.5, y: 0.8 }}
        end={{ x: 0.5, y: 0 }}
        style={{
          position: "absolute",
          bottom: -height * 0.45,
          left: -width * 0.3,
          width: width * 0.85,
          height: width * 0.85,
          borderRadius: width,
        }}
      />

      {/* Repeating BioPrint Medical & Biometric Watermark Pattern on Web */}
      {Platform.OS === "web" && (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              // @ts-ignore - web CSS backgroundImage
              backgroundImage: getBioPrintSvgPattern(isDark),
              backgroundRepeat: "repeat",
            },
          ]}
        />
      )}

      {/* Subtle Biometric Concentric Rings Accent (Native & Web) */}
      <View
        style={{
          position: "absolute",
          right: -120,
          bottom: -120,
          width: 360,
          height: 360,
          borderRadius: 180,
          borderWidth: 1.5,
          borderColor: isDark
            ? "rgba(220, 38, 38, 0.20)"
            : "rgba(220, 38, 38, 0.14)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 260,
            height: 260,
            borderRadius: 130,
            borderWidth: 1.5,
            borderColor: isDark
              ? "rgba(220, 38, 38, 0.16)"
              : "rgba(220, 38, 38, 0.11)",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <View
            style={{
              width: 160,
              height: 160,
              borderRadius: 80,
              borderWidth: 1.5,
              borderColor: isDark
                ? "rgba(220, 38, 38, 0.12)"
                : "rgba(220, 38, 38, 0.08)",
            }}
          />
        </View>
      </View>
    </View>
  );
}
