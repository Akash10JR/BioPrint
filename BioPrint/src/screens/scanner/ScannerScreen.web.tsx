import React, {
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Image,
  Alert,
  ScrollView,
} from "react-native";

import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { ThemeContext } from "../../context/ThemeContext";
import AmbientBackground from "../../components/AmbientBackground";

export default function ScannerScreenWeb({ navigation, route }: any) {
  const { theme, darkMode } = useContext(ThemeContext);
  const isDark = darkMode;

  const [imageUri, setImageUri] = useState<string | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (route?.params?.capturedImage) {
      setImageUri(route.params.capturedImage);
    }
  }, [route?.params?.capturedImage]);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1500,
          useNativeDriver: false,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: false,
        }),
      ])
    ).start();
  }, []);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Permission Required", "Gallery access is needed.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const startScan = () => {
    if (!imageUri) {
      Alert.alert(
        "No Fingerprint",
        "Please upload or capture a fingerprint image first."
      );
      return;
    }

    navigation.navigate("ScanLoading", {
      imageUri,
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <AmbientBackground />
      <ScrollView
        style={{ flex: 1, backgroundColor: 'transparent' }}
        contentContainerStyle={{
          padding: 40,
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100%",
        }}
        showsVerticalScrollIndicator={false}
      >
      <View style={{ width: '100%', maxWidth: 1200, flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', alignItems: 'center' }}>
        
        {/* LEFT COLUMN: Instructions and Actions */}
        <View style={{ width: '45%', minWidth: 400, marginBottom: 40 }}>
          <Text
            style={{
              color: theme.text,
              fontSize: 54,
              fontWeight: "900",
              lineHeight: 64,
            }}
          >
            AI Biometric Scanner
          </Text>

          <Text
            style={{
              color: theme.subText,
              marginTop: 24,
              fontSize: 18,
              lineHeight: 30,
            }}
          >
            Welcome to the BioPrint scanning station. Securely upload a high-resolution fingerprint image to initiate the deep learning blood group prediction process. Our convolutional neural networks will analyze the unique ridge patterns instantly.
          </Text>

          <View style={{ marginTop: 40, backgroundColor: theme.card, padding: 30, borderRadius: 24, elevation: 2 }}>
            <Text
              style={{
                color: imageUri ? theme.primary : theme.text,
                fontSize: 22,
                fontWeight: "900",
                marginBottom: 24
              }}
            >
              {imageUri ? "✓ Fingerprint Ready for Analysis" : "1. Select Fingerprint"}
            </Text>

            <TouchableOpacity
              onPress={pickImage}
              activeOpacity={0.8}
              style={{ marginBottom: 16 }}
            >
              <View
                style={{
                  backgroundColor: theme.background,
                  paddingVertical: 20,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"
                }}
              >
                <Text
                  style={{
                    color: theme.text,
                    textAlign: "center",
                    fontSize: 18,
                    fontWeight: "bold",
                  }}
                >
                  Upload File from Computer
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={startScan}
            activeOpacity={0.8}
            style={{ marginTop: 24 }}
          >
            <LinearGradient
              colors={[theme.primary, theme.secondary]}
              style={{
                paddingVertical: 24,
                borderRadius: 24,
                elevation: 4
              }}
            >
              <Text
                style={{
                  color: "#FFFFFF",
                  textAlign: "center",
                  fontSize: 22,
                  fontWeight: "900",
                }}
              >
                Start Deep AI Scan
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* RIGHT COLUMN: Interactive Scanner View */}
        <View style={{ width: '45%', minWidth: 400, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View
            style={{
              transform: [{ scale: pulseAnim }],
              shadowColor: theme.primary,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: imageUri ? 0.8 : 0.3,
              shadowRadius: 40,
              elevation: 20,
              borderRadius: 240,
              backgroundColor: 'transparent'
            }}
          >
            <LinearGradient
              colors={[theme.primary, theme.secondary]}
              style={{
                width: 480,
                height: 480,
                borderRadius: 240,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <View
                style={{
                  width: 440,
                  height: 440,
                  borderRadius: 220,
                  backgroundColor: theme.background,
                  justifyContent: "center",
                  alignItems: "center",
                  overflow: "hidden",
                }}
              >
                {imageUri ? (
                  <Image
                    source={{ uri: imageUri }}
                    style={{ width: "100%", height: "100%", opacity: 0.9 }}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={{ fontSize: 180 }}>🖐️</Text>
                )}
              </View>
            </LinearGradient>
          </Animated.View>
        </View>

      </View>
      </ScrollView>
    </View>
  );
}
