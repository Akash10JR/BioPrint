import React, { useCallback, useContext, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { ThemeContext } from "../../context/ThemeContext";
import { auth } from "../../config/firebase";
import { deleteScanResult, getUserScanHistory } from "../../services/scanService";
import AmbientBackground from "../../components/AmbientBackground";
import { Design, getSurfaceColors } from "../../constants/design";

export default function HistoryScreenWeb({ navigation }: any) {
  const { darkMode } = useContext(ThemeContext);
  const { width } = useWindowDimensions();
  const isDark = darkMode === true;
  const surface = getSurfaceColors(isDark);
  const isCompact = width < 700;
  const cardWidth = width >= 1180 ? "31.8%" : width >= 820 ? "48.6%" : "100%";
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const user = auth.currentUser;
      if (!user) return setHistory([]);
      setHistory(await getUserScanHistory(user.uid));
    } catch (error) {
      Alert.alert("Could not load records", "Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(useCallback(() => { loadHistory(); }, []));
  const handleDelete = async (scanId: string) => {
    try {
      await deleteScanResult(scanId);
      await loadHistory();
    } catch (error) {
      Alert.alert("Could not delete record", "Please try again.");
    }
  };
  const getDate = (createdAt: any) => createdAt?.toDate ? createdAt.toDate() : createdAt ? new Date(createdAt) : null;
  const formatDate = (createdAt: any) => getDate(createdAt)?.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) || "Date unavailable";
  const formatTime = (createdAt: any) => getDate(createdAt)?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) || "Time unavailable";

  return <View style={{ flex: 1, backgroundColor: surface.page }}>
    <AmbientBackground />
    <ScrollView contentContainerStyle={{ paddingHorizontal: isCompact ? 18 : Design.pagePadding, paddingVertical: isCompact ? 24 : 36, alignItems: "center" }} showsVerticalScrollIndicator={false}>
      <View style={{ width: "100%", maxWidth: Design.contentMaxWidth }}>
        <View style={{ flexDirection: isCompact ? "column" : "row", justifyContent: "space-between", alignItems: isCompact ? "flex-start" : "flex-end", gap: 14, marginBottom: 28 }}>
          <View>
            <Text style={{ color: "#2563EB", fontSize: 12, fontWeight: "800", letterSpacing: 0.9, textTransform: "uppercase" }}>Scan records</Text>
            <Text style={{ color: surface.heading, fontSize: isCompact ? 30 : 36, fontWeight: "800", letterSpacing: -0.8, marginTop: 7 }}>Analysis history</Text>
            <Text style={{ color: surface.body, fontSize: 15, marginTop: 8 }}>Saved fingerprint analyses linked to your account.</Text>
          </View>
          {!loading && <View style={{ backgroundColor: surface.surface, borderWidth: 1, borderColor: surface.border, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7, flexDirection: "row", alignItems: "center" }}><Feather name="database" size={14} color="#2563EB" /><Text style={{ color: surface.body, fontSize: 12, fontWeight: "700", marginLeft: 6 }}>{history.length} {history.length === 1 ? "record" : "records"}</Text></View>}
        </View>

        {loading ? <View style={{ minHeight: 300, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color="#2563EB" size="large" /><Text style={{ color: surface.body, fontSize: 14, marginTop: 14 }}>Loading scan records…</Text></View>
        : history.length === 0 ? <View style={{ backgroundColor: surface.surface, borderWidth: 1, borderColor: surface.border, borderRadius: Design.radius.xl, padding: isCompact ? 28 : 48, alignItems: "center", justifyContent: "center", minHeight: 330 }}>
          <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: isDark ? "#172A4D" : "#E8F0FE", alignItems: "center", justifyContent: "center" }}><Feather name="database" size={28} color="#2563EB" /></View>
          <Text style={{ color: surface.heading, fontSize: 20, fontWeight: "800", marginTop: 20 }}>No saved analyses</Text>
          <Text style={{ color: surface.body, fontSize: 14, lineHeight: 21, textAlign: "center", maxWidth: 400, marginTop: 8 }}>Your completed fingerprint analyses will appear here, ready for review.</Text>
          <Pressable onPress={() => navigation.navigate("Main", { screen: "Scanner" })} style={({ pressed }: any) => ({ backgroundColor: "#2563EB", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, marginTop: 22, opacity: pressed ? 0.86 : 1 })}><Text style={{ color: "#FFFFFF", fontSize: 13, fontWeight: "800" }}>Create a new scan</Text></Pressable>
        </View>
        : <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
          {history.map((item: any) => <View key={item.id} style={{ width: cardWidth, minWidth: isCompact ? undefined : 280, backgroundColor: surface.surface, borderWidth: 1, borderColor: surface.border, borderRadius: Design.radius.lg, overflow: "hidden" }}>
            <Pressable onPress={() => navigation.navigate("ScanDetail", { scan: item })} style={({ hovered, pressed }: any) => ({ opacity: pressed ? 0.9 : 1 })}>
              <View style={{ height: 156, backgroundColor: isDark ? "#162338" : "#EEF4FF", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                {item.imageUrl ? <Image source={{ uri: item.imageUrl }} resizeMode="cover" style={{ width: "100%", height: "100%" }} /> : <><View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: isDark ? "#22314A" : "#DCEBFF", alignItems: "center", justifyContent: "center" }}><Feather name="aperture" size={24} color="#2563EB" /></View><Text style={{ color: surface.subdued, fontSize: 12, marginTop: 10 }}>Fingerprint image unavailable</Text></>}
              </View>
              <View style={{ padding: 18 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}><View><Text style={{ color: surface.subdued, fontSize: 11, fontWeight: "800", letterSpacing: 0.7, textTransform: "uppercase" }}>Blood group estimate</Text><Text style={{ color: surface.heading, fontSize: 36, lineHeight: 42, fontWeight: "800", letterSpacing: -1, marginTop: 3 }}>{item.bloodGroup || "—"}</Text></View><View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: isDark ? "#172A4D" : "#E8F0FE", alignItems: "center", justifyContent: "center" }}><Feather name="arrow-up-right" size={16} color="#2563EB" /></View></View>
                <View style={{ backgroundColor: surface.surfaceMuted, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, marginTop: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><Text style={{ color: surface.body, fontSize: 12 }}>Model confidence</Text><Text style={{ color: surface.heading, fontSize: 12, fontWeight: "800" }}>{item.confidence || "Not recorded"}</Text></View>
                <View style={{ flexDirection: "row", marginTop: 14 }}><Feather name="calendar" size={13} color={surface.subdued} /><Text style={{ color: surface.subdued, fontSize: 12, marginLeft: 6 }}>{formatDate(item.createdAt)}</Text><Text style={{ color: surface.subdued, fontSize: 12, marginLeft: 6 }}>· {formatTime(item.createdAt)}</Text></View>
              </View>
            </Pressable>
            <View style={{ paddingHorizontal: 18, paddingBottom: 16 }}><Pressable onPress={() => handleDelete(item.id)} style={({ pressed }: any) => ({ borderWidth: 1, borderColor: isDark ? "#5D2831" : "#FECACA", borderRadius: 10, paddingVertical: 10, flexDirection: "row", alignItems: "center", justifyContent: "center", opacity: pressed ? 0.75 : 1 })}><Feather name="trash-2" size={14} color="#DC2626" /><Text style={{ color: "#DC2626", fontSize: 12, fontWeight: "800", marginLeft: 7 }}>Delete record</Text></Pressable></View>
          </View>)}
        </View>}
      </View>
    </ScrollView>
  </View>;
}
