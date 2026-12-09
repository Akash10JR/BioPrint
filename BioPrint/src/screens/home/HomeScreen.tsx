import React, {
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  LayoutAnimation,
} from "react-native";

import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { doc, getDoc } from "firebase/firestore";

import { ThemeContext } from "../../context/ThemeContext";
import { auth, db } from "../../config/firebase";
import { getUserScanHistory } from "../../services/scanService";
import AmbientBackground from "../../components/AmbientBackground";

export default function HomeScreen({ navigation }: any) {
  const { theme, darkMode } = useContext(ThemeContext);

  const isDark = darkMode;
  const textColor = theme.text;
  const subTextColor = theme.subText;
  const cardColor = theme.card;

  const lastOffset = useRef(0);

  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("User");
  const [totalScans, setTotalScans] = useState(0);
  const [latestResult, setLatestResult] = useState("N/A");
  const [latestConfidence, setLatestConfidence] = useState("N/A");

  const showTabBar = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    navigation.getParent()?.setOptions({
      tabBarStyle: {
        position: "absolute",
        bottom: 20,
        left: Platform.OS === 'web' ? undefined : '5%',
        right: Platform.OS === 'web' ? undefined : '5%',
        alignSelf: "center",
        width: Platform.OS === 'web' ? "90%" : undefined,
        maxWidth: 600,
        height: 70,
        borderRadius: 35,
        backgroundColor: cardColor,
        borderTopWidth: 0,
        elevation: 10,
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        paddingTop: 8,
        paddingBottom: 8,
        paddingHorizontal: 10,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.05)",
        transform: [{ translateY: 0 }],
        opacity: 1
      },
    });
  };

  const hideTabBar = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    navigation.getParent()?.setOptions({
      tabBarStyle: {
        position: "absolute",
        bottom: 20,
        left: Platform.OS === 'web' ? undefined : '5%',
        right: Platform.OS === 'web' ? undefined : '5%',
        alignSelf: "center",
        width: Platform.OS === 'web' ? "90%" : undefined,
        maxWidth: 600,
        height: 70,
        borderRadius: 35,
        backgroundColor: cardColor,
        borderTopWidth: 0,
        elevation: 10,
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        paddingTop: 8,
        paddingBottom: 8,
        paddingHorizontal: 10,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.05)",
        transform: [{ translateY: 150 }],
        opacity: 0
      },
    });
  };

  const handleScroll = (event: any) => {
    const currentOffset = event.nativeEvent.contentOffset.y;

    if (currentOffset > lastOffset.current + 12) {
      hideTabBar();
    }

    if (currentOffset < lastOffset.current - 12) {
      showTabBar();
    }

    lastOffset.current = currentOffset;
  };

  const loadHomeData = async () => {
    try {
      setLoading(true);

      const user = auth.currentUser;

      if (!user) {
        setLoading(false);
        return;
      }

      const userDoc = await getDoc(doc(db, "users", user.uid));

      if (userDoc.exists()) {
        const data = userDoc.data();

        setName(
          data.name ||
            user.displayName ||
            user.email?.split("@")[0] ||
            "User"
        );
      } else {
        setName(user.displayName || user.email?.split("@")[0] || "User");
      }

      const scans = await getUserScanHistory(user.uid);

      setTotalScans(scans.length);

      if (scans.length > 0) {
        setLatestResult(scans[0].bloodGroup || "N/A");
        setLatestConfidence(scans[0].confidence || "N/A");
      } else {
        setLatestResult("N/A");
        setLatestConfidence("N/A");
      }
    } catch (error: any) {
      if (error?.code !== "permission-denied") {
        console.log("Home data loading failed:", error);
      }
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      showTabBar();
      loadHomeData();
    }, [theme])
  );

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.background,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color={textColor} />

        <Text style={{ color: textColor, marginTop: 16 }}>
          Loading dashboard...
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <AmbientBackground />
      <ScrollView
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={{ flex: 1, backgroundColor: theme.background }}
        contentContainerStyle={{
          padding: 24,
          paddingTop: 90,
          paddingBottom: 150,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center' }}>
        <Text
          style={{
            color: subTextColor,
            fontSize: 16,
            fontWeight: "600",
          }}
        >
          Welcome Back 👋
        </Text>

        <Text
          style={{
            color: textColor,
            fontSize: 34,
            fontWeight: "bold",
            marginTop: 8,
            paddingRight: 60,
          }}
        >
          {name}
        </Text>

        <LinearGradient
          colors={["#111827", "#374151"]}
          style={{
            borderRadius: 36,
            padding: 28,
            marginTop: 30,
          }}
        >
          <Text
            style={{
              color: "#FFFFFF",
              fontSize: 18,
              fontWeight: "700",
            }}
          >
            AI Blood Group Result
          </Text>

          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: 20,
            }}
          >
            <View>
              <Text
                style={{
                  color: "#FFFFFF",
                  fontSize: 72,
                  fontWeight: "bold",
                }}
              >
                {latestResult}
              </Text>

              <Text
                style={{
                  color: "#E5E7EB",
                  fontSize: 15,
                  fontWeight: "600",
                }}
              >
                Confidence: {latestConfidence}
              </Text>
            </View>

            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: 48,
                backgroundColor: isDark ? "#334155" : "#FFFFFF",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Text style={{ fontSize: 48 }}>🧬</Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={() =>
              navigation.navigate("Main", {
                screen: "Scanner",
              })
            }
            activeOpacity={0.85}
            style={{
              marginTop: 24,
              backgroundColor: theme.primary,
              paddingVertical: 15,
              borderRadius: 22,
            }}
          >
            <Text
              style={{
                textAlign: "center",
                color: "#FFFFFF",
                fontSize: 16,
                fontWeight: "bold",
              }}
            >
              Start New AI Scan
            </Text>
          </TouchableOpacity>
        </LinearGradient>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            marginTop: 24,
          }}
        >
          <View
            style={{
              width: "31%",
              backgroundColor: cardColor,
              borderRadius: 24,
              paddingVertical: 22,
              alignItems: "center",
              elevation: 4,
            }}
          >
            <Text
              style={{
                color: textColor,
                fontSize: 30,
                fontWeight: "bold",
              }}
            >
              {totalScans}
            </Text>

            <Text
              style={{
                color: subTextColor,
                fontSize: 12,
                fontWeight: "700",
                marginTop: 8,
              }}
            >
              Scans
            </Text>
          </View>

          <View
            style={{
              width: "31%",
              backgroundColor: cardColor,
              borderRadius: 24,
              paddingVertical: 22,
              alignItems: "center",
              elevation: 4,
            }}
          >
            <Text
              style={{
                color: textColor,
                fontSize: 30,
                fontWeight: "bold",
              }}
            >
              91%
            </Text>

            <Text
              style={{
                color: subTextColor,
                fontSize: 12,
                fontWeight: "700",
                marginTop: 8,
              }}
            >
              Accuracy
            </Text>
          </View>

          <View
            style={{
              width: "31%",
              backgroundColor: cardColor,
              borderRadius: 24,
              paddingVertical: 22,
              alignItems: "center",
              elevation: 4,
            }}
          >
            <Text
              style={{
                color: textColor,
                fontSize: 30,
                fontWeight: "bold",
              }}
            >
              2.1s
            </Text>

            <Text
              style={{
                color: subTextColor,
                fontSize: 12,
                fontWeight: "700",
                marginTop: 8,
              }}
            >
              Speed
            </Text>
          </View>
        </View>

        <Text
          style={{
            color: textColor,
            fontSize: 24,
            fontWeight: "bold",
            marginTop: 34,
          }}
        >
          Smart Actions
        </Text>

        <View style={{ marginTop: 18, gap: 14 }}>
          <TouchableOpacity
            onPress={() =>
              navigation.navigate("Main", {
                screen: "Scanner",
              })
            }
            activeOpacity={0.85}
            style={{
              backgroundColor: cardColor,
              borderRadius: 26,
              padding: 22,
              flexDirection: "row",
              alignItems: "center",
              elevation: 4,
            }}
          >
            <Text style={{ fontSize: 38, marginRight: 18 }}>🖐️</Text>

            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: textColor,
                  fontSize: 18,
                  fontWeight: "bold",
                }}
              >
                Upload Fingerprint
              </Text>

              <Text
                style={{
                  color: subTextColor,
                  marginTop: 6,
                  lineHeight: 22,
                }}
              >
                Scan a fingerprint image and predict blood group instantly.
              </Text>
            </View>

            <Text style={{ fontSize: 24, color: textColor }}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              navigation.navigate("Main", {
                screen: "Donor Hub",
              })
            }
            activeOpacity={0.8}
            style={{
              backgroundColor: cardColor,
              borderRadius: 30,
              padding: 24,
              flexDirection: "row",
              alignItems: "center",
              elevation: 4,
              borderWidth: 1.5,
              borderColor: "rgba(220, 38, 38, 0.3)",
            }}
          >
            <Text style={{ fontSize: 34, marginRight: 18 }}>🩸</Text>

            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: "#DC2626",
                  fontSize: 18,
                  fontWeight: "bold",
                }}
              >
                Blood Donor Hub
              </Text>

              <Text
                style={{
                  color: subTextColor,
                  marginTop: 6,
                  lineHeight: 22,
                }}
              >
                Register donors, check inventory, and view emergency requests.
              </Text>
            </View>

            <Text style={{ fontSize: 24, color: "#DC2626" }}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() =>
              navigation.navigate("Main", {
                screen: "History",
              })
            }
            activeOpacity={0.85}
            style={{
              backgroundColor: cardColor,
              borderRadius: 26,
              padding: 22,
              flexDirection: "row",
              alignItems: "center",
              elevation: 4,
            }}
          >
            <Text style={{ fontSize: 38, marginRight: 18 }}>📊</Text>

            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: textColor,
                  fontSize: 18,
                  fontWeight: "bold",
                }}
              >
                View Reports
              </Text>

              <Text
                style={{
                  color: subTextColor,
                  marginTop: 6,
                  lineHeight: 22,
                }}
              >
                Check previous scan results and saved predictions.
              </Text>
            </View>

            <Text style={{ fontSize: 24, color: textColor }}>›</Text>
          </TouchableOpacity>
        </View>

        <Text
          style={{
            color: textColor,
            fontSize: 24,
            fontWeight: "bold",
            marginTop: 34,
          }}
        >
          Health Insight
        </Text>

        <View
          style={{
            backgroundColor: cardColor,
            borderRadius: 30,
            padding: 24,
            marginTop: 18,
            elevation: 4,
          }}
        >
          <Text
            style={{
              color: textColor,
              fontSize: 17,
              fontWeight: "bold",
            }}
          >
            Experimental AI Prediction
          </Text>

          <Text
            style={{
              color: subTextColor,
              marginTop: 12,
              lineHeight: 26,
            }}
          >
            BioPrint uses fingerprint image analysis and deep learning to
            estimate blood group. Results are for academic and experimental
            purposes.
          </Text>
        </View>
        </View>
      </ScrollView>
    </View>
  );
}