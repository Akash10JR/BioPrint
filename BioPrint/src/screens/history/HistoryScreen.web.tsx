import React, { useCallback, useContext, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { ThemeContext } from "../../context/ThemeContext";
import { auth } from "../../config/firebase";
import { deleteScanResult, getUserScanHistory } from "../../services/scanService";
import AmbientBackground from "../../components/AmbientBackground";

export default function HistoryScreenWeb({ navigation }: any) {
  const { theme } = useContext(ThemeContext);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const user = auth.currentUser;
      if (!user) {
        setHistory([]);
        return;
      }
      const data = await getUserScanHistory(user.uid);
      setHistory(data);
    } catch (error) {
      Alert.alert("History Failed", "Unable to load scan history.");
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const handleDelete = async (scanId: string) => {
    try {
      await deleteScanResult(scanId);
      await loadHistory();
    } catch (error) {
      Alert.alert("Delete Failed", "Unable to delete scan.");
    }
  };

  const formatDate = (createdAt: any) => {
    if (!createdAt) return "Unknown date";
    const date = createdAt.toDate ? createdAt.toDate() : new Date();
    return date.toLocaleDateString();
  };

  const formatTime = (createdAt: any) => {
    if (!createdAt) return "Unknown time";
    const date = createdAt.toDate ? createdAt.toDate() : new Date();
    return date.toLocaleTimeString();
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <AmbientBackground />
      <ScrollView
        style={{ flex: 1, backgroundColor: "transparent" }}
        contentContainerStyle={{
          padding: 40,
          alignItems: "center"
        }}
        showsVerticalScrollIndicator={false}
      >
      <View style={{ width: '100%', maxWidth: 1200 }}>
        
        {/* Header */}
        <View style={{ marginBottom: 40 }}>
          <Text
            style={{
              color: theme.text,
              fontSize: 42,
              fontWeight: "900",
            }}
          >
            Patient Database
          </Text>
          <Text
            style={{
              color: theme.subText,
              marginTop: 12,
              fontSize: 18,
            }}
          >
            A complete grid view of your biometric AI predictions.
          </Text>
        </View>

        {loading ? (
          <View style={{ marginTop: 80, alignItems: "center" }}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={{ color: theme.subText, marginTop: 18, fontSize: 18 }}>
              Loading database...
            </Text>
          </View>
        ) : history.length === 0 ? (
          <View style={{ marginTop: 80, alignItems: "center", backgroundColor: theme.card, padding: 60, borderRadius: 30 }}>
            <Text style={{ fontSize: 90 }}>📂</Text>
            <Text style={{ color: theme.text, fontSize: 28, fontWeight: "bold", marginTop: 20 }}>
              Database Empty
            </Text>
            <Text style={{ color: theme.subText, marginTop: 12, textAlign: "center", fontSize: 18, maxWidth: 400 }}>
              Your scan records will automatically populate this grid once you process a fingerprint.
            </Text>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', marginHorizontal: -15 }}>
            {history.map((item: any) => (
              <View key={item.id} style={{ width: '33.33%', minWidth: 320, padding: 15 }}>
                <LinearGradient
                  colors={[theme.primary, theme.secondary]}
                  style={{
                    borderRadius: 30,
                    padding: 30,
                    elevation: 4,
                    height: '100%'
                  }}
                >
                  <TouchableOpacity
                    onPress={() => navigation.navigate("ScanDetail", { scan: item })}
                    activeOpacity={0.85}
                    style={{ flex: 1 }}
                  >
                    {item.imageUrl ? (
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={{
                          width: "100%",
                          height: 200,
                          borderRadius: 22,
                          marginBottom: 20,
                          backgroundColor: 'rgba(0,0,0,0.1)'
                        }}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={{ width: "100%", height: 200, borderRadius: 22, marginBottom: 20, backgroundColor: 'rgba(0,0,0,0.1)', justifyContent: 'center', alignItems: 'center' }}>
                         <Text style={{ fontSize: 60 }}>🖐️</Text>
                      </View>
                    )}

                    <Text style={{ color: "#000", fontSize: 20, fontWeight: "900", textTransform: 'uppercase', letterSpacing: 1 }}>
                      Blood Group
                    </Text>

                    <Text style={{ color: "#000", fontSize: 60, fontWeight: "900", marginTop: 10 }}>
                      {item.bloodGroup}
                    </Text>

                    <View style={{ backgroundColor: 'rgba(0,0,0,0.1)', padding: 12, borderRadius: 12, marginTop: 16 }}>
                      <Text style={{ color: "#000", fontWeight: "bold", fontSize: 16 }}>
                        Confidence: {item.confidence}
                      </Text>
                    </View>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }}>
                      <Text style={{ color: "#111", fontWeight: "bold" }}>{formatDate(item.createdAt)}</Text>
                      <Text style={{ color: "#111", fontWeight: "bold" }}>{formatTime(item.createdAt)}</Text>
                    </View>

                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleDelete(item.id)}
                    activeOpacity={0.8}
                    style={{ marginTop: 24 }}
                  >
                    <View style={{ backgroundColor: "#000", paddingVertical: 16, borderRadius: 20 }}>
                      <Text style={{ color: "#fff", textAlign: "center", fontWeight: "bold", fontSize: 16 }}>
                        Delete Record
                      </Text>
                    </View>
                  </TouchableOpacity>
                </LinearGradient>
              </View>
            ))}
          </View>
        )}
      </View>
      </ScrollView>
    </View>
  );
}
