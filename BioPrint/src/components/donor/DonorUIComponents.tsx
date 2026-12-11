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

function buildQrMatrix(payload: string): boolean[][] {
  const size = 21;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isEdge = r === 0 || r === 6 || c === 0 || c === 6;
        const isCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = isEdge || isCore;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Deterministic data cells seeded from payload characters
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }
      hash ^= (r * 31 + c * 17) & 0xff;
      hash = Math.imul(hash, 16777619);
      grid[r][c] = ((hash >>> 16) & 1) === 1;
    }
  }
  return grid;
}

export function DonorQrPassCard({
  donor,
}: {
  donor: {
    id: string;
    fullName: string;
    confirmedBloodGroup?: string;
    predictedBloodGroup?: string;
    isLabVerified?: boolean;
    eligibilityStatus?: string;
  };
}) {
  const group = donor.confirmedBloodGroup || donor.predictedBloodGroup || "PENDING";
  const verified = Boolean(donor.isLabVerified && donor.confirmedBloodGroup);
  const payload = `BIOPRINT-DONOR:${donor.id}:${group}:${verified ? "VERIFIED" : "UNVERIFIED"}`;
  const matrix = buildQrMatrix(payload);
  const cellSize = 5;

  return (
    <View
      style={{
        backgroundColor: "rgba(255, 255, 255, 0.34)",
        borderRadius: 16,
        padding: 18,
        borderWidth: 1,
        borderColor: "rgba(148, 163, 184, 0.22)",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 16,
      }}
    >
      <View style={{ flex: 1, minWidth: 200, gap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Badge label="DIGITAL DONOR PASS" variant="primary" size="sm" />
          <Badge
            label={verified ? "LAB VERIFIED" : "UNVERIFIED"}
            variant={verified ? "success" : "warning"}
            size="sm"
          />
        </View>
        <Text style={{ fontSize: 18, fontWeight: "600", color: "#0F172A", marginTop: 2 }}>
          {donor.fullName}
        </Text>
        <Text style={{ fontSize: 13, color: "#475569" }}>
          Donor ID: <Text style={{ fontWeight: "600", color: "#0F172A" }}>{donor.id}</Text> · Group:{" "}
          <Text style={{ fontWeight: "600", color: "#DC2626" }}>{group}</Text>
        </Text>
        <Text style={{ fontSize: 11.5, color: "#64748B", fontFamily: "monospace" }}>
          {payload}
        </Text>
      </View>

      <View
        style={{
          backgroundColor: "#FFFFFF",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: "#E2E8F0",
        }}
      >
        {matrix.map((row, rIdx) => (
          <View key={rIdx} style={{ flexDirection: "row" }}>
            {row.map((filled, cIdx) => (
              <View
                key={cIdx}
                style={{
                  width: cellSize,
                  height: cellSize,
                  backgroundColor: filled ? "#0F172A" : "#FFFFFF",
                }}
              />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}
