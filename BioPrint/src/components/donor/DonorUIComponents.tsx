import React from "react";
import { View, Text, StyleSheet } from "react-native";

export const MedicalTheme = {
  primary: "#DC2626", // Medical Crimson Red
  primaryDark: "#991B1B",
  primaryLight: "#FEE2E2",
  primaryGlow: "rgba(220, 38, 38, 0.12)",
  secondary: "#0284C7", // Medical Blue
  accent: "#10B981", // Success Green
  warning: "#F59E0B", // Caution Amber
  danger: "#EF4444", // High Alert Red
  darkBg: "#0F172A",
  cardBg: "rgba(255, 255, 255, 0.28)",
  pageBg: "transparent",
  border: "rgba(148, 163, 184, 0.16)",
  borderDark: "#1E293B",
  textPrimary: "#0F172A",
  textSecondary: "#64748B",
  textMuted: "#94A3B8",
};

export function Badge({
  label,
  variant = "default",
  size = "md",
}: {
  label: string;
  variant?: "primary" | "success" | "warning" | "danger" | "info" | "default";
  size?: "sm" | "md";
}) {
  const stylesByVariant: Record<string, { bg: string; text: string; border: string }> = {
    primary: { bg: "#FEF2F2", text: "#DC2626", border: "#FCA5A5" },
    success: { bg: "#ECFDF5", text: "#059669", border: "#A7F3D0" },
    warning: { bg: "#FFFBEB", text: "#D97706", border: "#FDE68A" },
    danger: { bg: "#FEF2F2", text: "#B91C1C", border: "#F87171" },
    info: { bg: "#F0F9FF", text: "#0284C7", border: "#BAE6FD" },
    default: { bg: "#F1F5F9", text: "#475569", border: "#CBD5E1" },
  };

  const current = stylesByVariant[variant] || stylesByVariant.default;

  return (
    <View
      style={{
        backgroundColor: current.bg,
        borderWidth: 1,
        borderColor: current.border,
        paddingHorizontal: size === "sm" ? 7 : 10,
        paddingVertical: size === "sm" ? 2 : 4,
        borderRadius: 20,
        alignSelf: "flex-start",
      }}
    >
      <Text
        style={{
          color: current.text,
          fontSize: size === "sm" ? 12 : 13,
          fontWeight: "500",
          letterSpacing: 0.2,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

export function StatCard({
  title,
  value,
  subtext,
  icon,
  badgeText,
  badgeVariant = "default",
  urgent = false,
}: {
  title: string;
  value: string | number;
  subtext?: string;
  icon?: string;
  badgeText?: string;
  badgeVariant?: any;
  urgent?: boolean;
}) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: 145,
        backgroundColor: urgent ? "rgba(254, 242, 242, 0.45)" : "rgba(255, 255, 255, 0.28)",
        borderRadius: 16,
        padding: 20,
        borderWidth: urgent ? 1.5 : 0,
        borderColor: urgent ? "rgba(220, 38, 38, 0.45)" : "transparent",
        // @ts-ignore
        backdropFilter: "blur(8px)",
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <Text style={{ fontSize: 14, fontWeight: "500", color: "#64748B", textTransform: "uppercase", letterSpacing: 0.5 }}>
          {title}
        </Text>
        {icon && <Text style={{ fontSize: 24 }}>{icon}</Text>}
      </View>

      <Text style={{ fontSize: 36, fontWeight: "500", color: urgent ? "#DC2626" : "#0F172A", letterSpacing: -0.5 }}>
        {value}
      </Text>

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
        {subtext && <Text style={{ fontSize: 13.5, color: "#94A3B8" }}>{subtext}</Text>}
        {badgeText && <Badge label={badgeText} variant={badgeVariant} size="sm" />}
      </View>
    </View>
  );
}
