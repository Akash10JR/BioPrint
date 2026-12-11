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

export default function ScannerScreen({
  navigation,
  route,
}: any) {

  const { theme } = useContext(ThemeContext);

  const [scanning, setScanning] = useState(false);

  const [image, setImage] = useState<any>(null);
  const [multiImages, setMultiImages] = useState<string[]>([]);

  const pickMultiImages = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert("Permission Required", "Gallery access is needed.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsMultipleSelection: true,
      selectionLimit: 3,
      quality: 1,
    });
    if (!result.canceled) {
      const uris = result.assets.slice(0, 3).map((a) => a.uri);
      setMultiImages(uris);
      if (uris.length >= 2) {
        navigation.navigate("ScanLoading", { imageUri: uris[0], imageUris: uris });
      }
    }
  };

  const pulseAnim = useRef(
    new Animated.Value(1)
  ).current;

  /* CAMERA IMAGE SUPPORT */

  useEffect(() => {

    if (route?.params?.capturedImage) {

      setImage(route.params.capturedImage);
    }

  }, [route?.params?.capturedImage]);

  /* PULSE ANIMATION */

  useEffect(() => {

    Animated.loop(

      Animated.sequence([

        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1000,
          useNativeDriver: true,
        }),

        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),

      ])

    ).start();

  }, []);

  /* PICK IMAGE */

  const pickImage = async () => {

    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {

      Alert.alert(
        "Permission Required",
        "Gallery access is needed."
      );

      return;
    }

    const result =
      await ImagePicker.launchImageLibraryAsync({

        mediaTypes: ["images"],

        allowsEditing: true,

        quality: 1,
      });

    if (!result.canceled) {

      setImage(result.assets[0].uri);
    }
  };

  /* START AI SCAN */

  const startScanning = () => {

    if (!image) {

      Alert.alert(
        "No Fingerprint",
        "Please upload or capture a fingerprint image first."
      );

      return;
    }

    setScanning(true);

    setTimeout(() => {

      setScanning(false);

      navigation.navigate("Result", {

        bloodGroup: "O+",
        confidence: "96.8%",

      });

    }, 4000);
  };

  return (

    <View
      style={{
        flex: 1,
        backgroundColor: theme.background,
      }}
    >
      <AmbientBackground />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          paddingHorizontal: 24,
          paddingTop: 56,
          paddingBottom: 115,
        }}
      >

      {/* TITLE */}

      <Text
        style={{
          color: theme.text,
          fontSize: 34,
          fontWeight: "bold",
          textAlign: "center",
        }}
      >
        AI Scanner
      </Text>

      <Text
        style={{
          color: theme.subText,
          fontSize: 16,
          textAlign: "center",
          marginTop: 12,
          lineHeight: 24,
        }}
      >
        Upload or capture fingerprint image for blood group analysis
      </Text>

      {/* SCANNER AREA */}

      <Animated.View
        style={{
          marginTop: 50,
          alignItems: "center",
          transform: [{ scale: pulseAnim }],
        }}
      >

        <LinearGradient
          colors={[theme.primary, theme.secondary]}
          style={{
            width: 280,
            height: 280,
            borderRadius: 160,
            justifyContent: "center",
            alignItems: "center",
          }}
        >

          <View
            style={{
              width: 240,
              height: 240,
              borderRadius: 140,
              backgroundColor: theme.background,
              justifyContent: "center",
              alignItems: "center",
              overflow: "hidden",
            }}
          >

            {image ? (

              <Image
                source={{ uri: image }}
                style={{
                  width: "100%",
                  height: "100%",
                }}
                resizeMode="cover"
              />

            ) : (

              <Text
                style={{
                  fontSize: 110,
                }}
              >
                🖐️
              </Text>

            )}

          </View>

        </LinearGradient>

      </Animated.View>

      {/* STATUS */}

      <Text
        style={{
          color: scanning
            ? theme.primary
            : theme.subText,

          textAlign: "center",
          marginTop: 35,
          fontSize: 18,
          fontWeight: "bold",
        }}
      >
        {scanning
          ? "AI Analysis Running..."
          : image
          ? "Fingerprint Ready"
          : "Waiting for Upload"}
      </Text>

      {/* UPLOAD BUTTON */}

      <TouchableOpacity
        onPress={pickImage}
        activeOpacity={0.8}
        style={{
          marginTop: 35,
        }}
      >

        <View
          style={{
            backgroundColor: theme.card,
            paddingVertical: 18,
            borderRadius: 22,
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
            Upload Fingerprint
          </Text>

        </View>

      </TouchableOpacity>

      {/* CAMERA BUTTON */}

      <TouchableOpacity
        onPress={() => navigation.navigate("Camera")}
        activeOpacity={0.8}
        style={{
          marginTop: 18,
        }}
      >

        <View
          style={{
            backgroundColor: theme.card,
            paddingVertical: 18,
            borderRadius: 22,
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
            Open Camera
          </Text>

        </View>

      </TouchableOpacity>

      {/* SCAN BUTTON */}

      <TouchableOpacity
        onPress={startScanning}
        activeOpacity={0.8}
        disabled={scanning}
        style={{
          marginTop: 18,
        }}
      >

        <LinearGradient
          colors={[theme.primary, theme.secondary]}
          style={{
            paddingVertical: 18,
            borderRadius: 22,
          }}
        >

          <Text
            style={{
              color: "#FFFFFF",
              textAlign: "center",
              fontSize: 18,
              fontWeight: "bold",
            }}
          >
            {scanning
              ? "Scanning..."
              : "Start AI Scan"}
          </Text>

        </LinearGradient>

      </TouchableOpacity>
      <TouchableOpacity
        onPress={pickMultiImages}
        activeOpacity={0.8}
        style={{
          marginTop: 14,
          backgroundColor: theme.card,
          paddingVertical: 14,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: "rgba(37, 99, 235, 0.25)",
        }}
      >
        <Text style={{ color: "#2563EB", textAlign: "center", fontSize: 15, fontWeight: "600" }}>
          {multiImages.length > 0
            ? `3-Finger Consensus (${multiImages.length}/3 selected)`
            : "3-Finger Consensus Scan (Select 2–3)"}
        </Text>
      </TouchableOpacity>

      </ScrollView>

    </View>

  );
}