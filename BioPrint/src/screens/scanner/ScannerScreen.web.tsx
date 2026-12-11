import React, { useContext, useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import { ThemeContext } from "../../context/ThemeContext";
import AmbientBackground from "../../components/AmbientBackground";
import { Design, getSurfaceColors } from "../../constants/design";

function ProcessStep({ number, title, body, isDark }: { number: string; title: string; body: string; isDark: boolean }) {
  const surface = getSurfaceColors(isDark);
  return <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
    <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: isDark ? "#172A4D" : "#E8F0FE", alignItems: "center", justifyContent: "center", marginRight: 12 }}><Text style={{ color: "#2563EB", fontWeight: "900", fontSize: 12 }}>{number}</Text></View>
    <View style={{ flex: 1 }}>
      <Text style={{ color: surface.heading, fontSize: 14, fontWeight: "800" }}>{title}</Text>
      <Text style={{ color: surface.body, fontSize: 12, lineHeight: 18, marginTop: 3 }}>{body}</Text>
    </View>
  </View>;
}

export default function ScannerScreenWeb({ navigation, route }: any) {
  const { darkMode } = useContext(ThemeContext);
  const { width } = useWindowDimensions();
  const isDark = darkMode === true;
  const surface = getSurfaceColors(isDark);
  const isWide = width >= 930;
  const isCompact = width < 700;
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [multiMode, setMultiMode] = useState(false);
  const [multiImages, setMultiImages] = useState<string[]>([]);

  const pickMultiFingerImages = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Please allow gallery access to select fingerprint images.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 3,
      quality: 1,
    });
    if (!result.canceled) {
      setMultiImages(result.assets.slice(0, 3).map((a) => a.uri));
    }
  };

  useEffect(() => {
    if (route?.params?.capturedImage) setImageUri(route.params.capturedImage);
  }, [route?.params?.capturedImage]);

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission required", "Please allow gallery access to select a fingerprint image.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, quality: 1 });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const startScan = () => {
    if (multiMode) {
      if (multiImages.length < 2) {
        Alert.alert("Select 2–3 fingers", "Please select 2 or 3 fingerprint images for consensus voting.");
        return;
      }
      navigation.navigate("ScanLoading", { imageUri: multiImages[0], imageUris: multiImages });
      return;
    }
    if (!imageUri) {
      Alert.alert("Select an image", "Choose a clear fingerprint image before starting the analysis.");
      return;
    }
    navigation.navigate("ScanLoading", { imageUri });
  };

  return (
    <View style={{ flex: 1, backgroundColor: surface.page }}>
      <AmbientBackground />
      <ScrollView contentContainerStyle={{ paddingHorizontal: isCompact ? 18 : Design.pagePadding, paddingVertical: isCompact ? 24 : 36, alignItems: "center" }} showsVerticalScrollIndicator={false}>
        <View style={{ width: "100%", maxWidth: 1120 }}>
          <View style={{ marginBottom: 28 }}>
            <Text style={{ color: "#2563EB", fontSize: 12, fontWeight: "800", letterSpacing: 0.9, textTransform: "uppercase" }}>Fingerprint analysis</Text>
            <Text style={{ color: surface.heading, fontSize: isCompact ? 30 : 36, lineHeight: isCompact ? 38 : 44, fontWeight: "800", letterSpacing: -0.8, marginTop: 7 }}>Create a new scan</Text>
            <Text style={{ color: surface.body, fontSize: 15, lineHeight: 23, marginTop: 8, maxWidth: 650 }}>Upload a well-lit fingerprint image. BioPrint will prepare it for experimental blood-group estimation.</Text>
          </View>

          <View style={{ flexDirection: isWide ? "row" : "column", gap: 20, alignItems: "stretch" }}>
            <View style={{ flex: 1, backgroundColor: surface.surface, borderRadius: Design.radius.xl, borderWidth: 1, borderColor: surface.border, padding: isCompact ? 20 : 28 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <View><Text style={{ color: surface.heading, fontSize: 18, fontWeight: "800" }}>Upload fingerprint</Text><Text style={{ color: surface.body, fontSize: 13, marginTop: 5 }}>PNG, JPG, or a camera capture</Text></View>
                <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: isDark ? "#172A4D" : "#E8F0FE", alignItems: "center", justifyContent: "center" }}><Feather name="upload-cloud" size={19} color="#2563EB" /></View>
              </View>

              <Pressable onPress={pickImage} style={({ hovered, pressed }: any) => ({ minHeight: 250, borderRadius: 18, borderWidth: 1.5, borderStyle: "dashed", borderColor: hovered || imageUri ? "#2563EB" : surface.border, backgroundColor: imageUri ? surface.surfaceMuted : (isDark ? "rgba(37,99,235,0.06)" : "#F8FAFC"), marginTop: 24, alignItems: "center", justifyContent: "center", overflow: "hidden", opacity: pressed ? 0.9 : 1 })}>
                {imageUri ? <>
                  <Image source={{ uri: imageUri }} resizeMode="cover" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
                  <View style={{ position: "absolute", left: 14, right: 14, bottom: 14, backgroundColor: "rgba(15,23,42,0.82)", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, flexDirection: "row", alignItems: "center" }}><Feather name="check-circle" size={16} color="#86EFAC" /><Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "800", marginLeft: 8 }}>Image selected · click to replace</Text></View>
                </> : <>
                  <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: isDark ? "#172A4D" : "#E8F0FE", alignItems: "center", justifyContent: "center" }}><Feather name="image" size={23} color="#2563EB" /></View>
                  <Text style={{ color: surface.heading, fontSize: 15, fontWeight: "800", marginTop: 14 }}>Choose an image</Text>
                  <Text style={{ color: surface.body, fontSize: 12, marginTop: 5 }}>Select a sharp, high-contrast fingerprint photo</Text>
                </>}
              </Pressable>

              <Pressable onPress={startScan} style={({ pressed }: any) => ({ backgroundColor: (multiMode ? multiImages.length >= 2 : Boolean(imageUri)) ? "#2563EB" : (isDark ? "#27364D" : "#CBD5E1"), borderRadius: 12, paddingVertical: 15, alignItems: "center", justifyContent: "center", flexDirection: "row", marginTop: 16, opacity: pressed ? 0.86 : 1 })}>
                <Feather name="aperture" size={18} color={(multiMode ? multiImages.length >= 2 : Boolean(imageUri)) ? "#FFFFFF" : surface.subdued} />
                <Text style={{ color: (multiMode ? multiImages.length >= 2 : Boolean(imageUri)) ? "#FFFFFF" : surface.subdued, fontSize: 14, fontWeight: "800", marginLeft: 8 }}>
                  {multiMode ? `Run ${multiImages.length || 3}-Finger Consensus` : "Start analysis"}
                </Text>
              </Pressable>

              <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
                <Pressable
                  onPress={() => setMultiMode(!multiMode)}
                  style={{ flex: 1, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: multiMode ? "#2563EB" : surface.border, backgroundColor: multiMode ? "rgba(37,99,235,0.08)" : "transparent", alignItems: "center" }}
                >
                  <Text style={{ color: multiMode ? "#2563EB" : surface.body, fontSize: 12, fontWeight: "700" }}>
                    {multiMode ? "✓ 3-Finger Consensus Mode" : "Switch to 3-Finger Consensus (2–3 Scans)"}
                  </Text>
                </Pressable>
                {multiMode && (
                  <Pressable
                    onPress={pickMultiFingerImages}
                    style={{ borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: "#0F172A", alignItems: "center", justifyContent: "center" }}
                  >
                    <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                      Pick 2–3 ({multiImages.length}/3)
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>

            <View style={{ width: isWide ? 360 : undefined, backgroundColor: surface.surface, borderRadius: Design.radius.xl, borderWidth: 1, borderColor: surface.border, padding: isCompact ? 20 : 24 }}>
              <Text style={{ color: surface.heading, fontSize: 17, fontWeight: "800" }}>Before you begin</Text>
              <Text style={{ color: surface.body, fontSize: 13, lineHeight: 20, marginTop: 7 }}>A clean source image improves the quality checks that run before the model is called.</Text>
              <View style={{ height: 1, backgroundColor: surface.border, marginVertical: 22 }} />
              <View style={{ gap: 20 }}>
                <ProcessStep number="1" title="Use a clear image" body="Keep the fingertip in focus with the ridge pattern fully visible." isDark={isDark} />
                <ProcessStep number="2" title="Avoid reflections" body="Use even light and avoid glare, blur, or heavy shadows." isDark={isDark} />
                <ProcessStep number="3" title="Review the result" body="Treat the prediction as an AI estimate, not a clinical blood test." isDark={isDark} />
              </View>
              <View style={{ marginTop: 24, padding: 14, borderRadius: 14, backgroundColor: isDark ? "#1A2D3C" : "#ECFEFF", flexDirection: "row" }}><Feather name="lock" size={16} color="#0F766E" /><Text style={{ color: isDark ? "#BAE6FD" : "#0F766E", fontSize: 12, lineHeight: 18, marginLeft: 9, flex: 1 }}>Your scan is processed as part of your signed-in workspace.</Text></View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
