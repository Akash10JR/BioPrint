import React, {
  useCallback,
  useContext,
  useState,
} from "react";

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from "react-native";

import {
  useFocusEffect,
} from "@react-navigation/native";

import { LinearGradient } from "expo-linear-gradient";

import { ThemeContext } from "../../context/ThemeContext";

import { auth } from "../../config/firebase";
import AmbientBackground from "../../components/AmbientBackground";

import {
  deleteScanResult,
  getUserScanHistory,
} from "../../services/scanService";

export default function HistoryScreen({
  navigation,
}: any) {
  const { theme } = useContext(ThemeContext);

  const [history, setHistory] =
    useState<any[]>([]);

  const [loading, setLoading] =
    useState(true);

  const loadHistory = async () => {
    try {
      setLoading(true);

      const user = auth.currentUser;

      if (!user) {
        setHistory([]);
        return;
      }

      const data =
        await getUserScanHistory(
          user.uid
        );

      setHistory(data);
    } catch (error) {
      Alert.alert(
        "History Failed",
        "Unable to load scan history."
      );
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const handleDelete =
    async (scanId: string) => {
      try {
        await deleteScanResult(
          scanId
        );

        await loadHistory();
      } catch (error) {
        Alert.alert(
          "Delete Failed",
          "Unable to delete scan."
        );
      }
    };

  const formatDate =
    (createdAt: any) => {
      if (!createdAt) {
        return "Unknown date";
      }

      const date =
        createdAt.toDate
          ? createdAt.toDate()
          : new Date();

      return date.toLocaleDateString();
    };

  const formatTime =
    (createdAt: any) => {
      if (!createdAt) {
        return "Unknown time";
      }

      const date =
        createdAt.toDate
          ? createdAt.toDate()
          : new Date();

      return date.toLocaleTimeString();
    };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <AmbientBackground />
      <ScrollView
        style={{ flex: 1, backgroundColor: "transparent" }}
        contentContainerStyle={{
          padding: 24,
          paddingTop: 70,
          paddingBottom: 50,
        }}
        showsVerticalScrollIndicator={false}
      >
      <Text
        style={{
          color: theme.text,
          fontSize: 34,
          fontWeight: "bold",
        }}
      >
        Scan History
      </Text>

      <Text
        style={{
          color: theme.subText,
          marginTop: 12,
          fontSize: 16,
          lineHeight: 28,
        }}
      >
        Tap any scan record to view complete report details.
      </Text>

      {loading ? (
        <View
          style={{
            marginTop: 80,
            alignItems: "center",
          }}
        >
          <ActivityIndicator
            size="large"
            color={theme.primary}
          />

          <Text
            style={{
              color: theme.subText,
              marginTop: 18,
            }}
          >
            Loading history...
          </Text>
        </View>
      ) : history.length === 0 ? (
        <View
          style={{
            marginTop: 80,
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: 70,
            }}
          >
            📂
          </Text>

          <Text
            style={{
              color: theme.text,
              fontSize: 22,
              fontWeight: "bold",
              marginTop: 20,
            }}
          >
            No Scan History
          </Text>

          <Text
            style={{
              color: theme.subText,
              marginTop: 12,
              textAlign: "center",
              lineHeight: 26,
            }}
          >
            Your scan records will appear here after uploading a fingerprint.
          </Text>
        </View>
      ) : (
        history.map((item: any) => (
          <LinearGradient
            key={item.id}
            colors={[
              theme.primary,
              theme.secondary,
            ]}
            style={{
              borderRadius: 30,
              padding: 24,
              marginTop: 28,
            }}
          >
            <TouchableOpacity
              onPress={() =>
                navigation.navigate(
                  "ScanDetail",
                  {
                    scan: item,
                  }
                )
              }
              activeOpacity={0.85}
            >
              {item.imageUrl ? (
                <Image
                  source={{
                    uri: item.imageUrl,
                  }}
                  style={{
                    width: "100%",
                    height: 180,
                    borderRadius: 22,
                    marginBottom: 20,
                  }}
                  resizeMode="cover"
                />
              ) : null}

              <Text
                style={{
                  color: "#000",
                  fontSize: 20,
                  fontWeight: "bold",
                }}
              >
                Blood Group
              </Text>

              <Text
                style={{
                  color: "#000",
                  fontSize: 54,
                  fontWeight: "bold",
                  marginTop: 12,
                }}
              >
                {item.bloodGroup}
              </Text>

              <Text
                style={{
                  color: "#111",
                  marginTop: 20,
                  fontWeight: "600",
                }}
              >
                Confidence: {item.confidence}
              </Text>

              <Text
                style={{
                  color: "#111",
                  marginTop: 10,
                  fontWeight: "600",
                }}
              >
                Date: {formatDate(
                  item.createdAt
                )}
              </Text>

              <Text
                style={{
                  color: "#111",
                  marginTop: 10,
                  fontWeight: "600",
                }}
              >
                Time: {formatTime(
                  item.createdAt
                )}
              </Text>

              <Text
                style={{
                  color: "#000",
                  marginTop: 18,
                  fontWeight: "bold",
                }}
              >
                Tap to view full report →
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                handleDelete(item.id)
              }
              activeOpacity={0.8}
              style={{
                marginTop: 22,
              }}
            >
              <View
                style={{
                  backgroundColor:
                    "#000",
                  paddingVertical: 14,
                  borderRadius: 18,
                }}
              >
                <Text
                  style={{
                    color: "#fff",
                    textAlign: "center",
                    fontWeight: "bold",
                  }}
                >
                  Delete Record
                </Text>
              </View>
            </TouchableOpacity>
          </LinearGradient>
        ))
      )}
      </ScrollView>
    </View>
  );
}