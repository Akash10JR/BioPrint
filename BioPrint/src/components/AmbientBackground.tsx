import React, { useContext } from 'react';
import { View, StyleSheet, useWindowDimensions, Image, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemeContext } from '../context/ThemeContext';

export default function AmbientBackground() {
  const { theme, darkMode } = useContext(ThemeContext);
  const { width, height } = useWindowDimensions();
  // Ensure we detect dark mode correctly, defaulting to theme properties if darkMode is undefined
  const isDark = darkMode === true || theme.background === '#121212' || theme.background === '#0F172A';
  const opacity = isDark ? 0.15 : 0.08;

  return (
    <View style={[StyleSheet.absoluteFill, { position: (Platform.OS === 'web' ? 'fixed' : 'absolute') as any, overflow: 'hidden', backgroundColor: theme.background, zIndex: -1 }]} pointerEvents="none">
      {/* Top right primary glow */}
      <LinearGradient
        colors={[theme.primary, 'transparent']}
        start={{ x: 0.5, y: 0.2 }}
        end={{ x: 0.5, y: 1 }}
        style={{
          position: 'absolute',
          top: -height * 0.3,
          right: -width * 0.2,
          width: width * 1.2,
          height: width * 1.2,
          borderRadius: width * 0.6,
          opacity: opacity,
        }}
      />

      {/* Bottom left secondary glow */}
      <LinearGradient
        colors={[theme.secondary, 'transparent']}
        start={{ x: 0.5, y: 0.8 }}
        end={{ x: 0.5, y: 0 }}
        style={{
          position: 'absolute',
          bottom: -height * 0.3,
          left: -width * 0.2,
          width: width * 1.2,
          height: width * 1.2,
          borderRadius: width * 0.6,
          opacity: opacity,
        }}
      />

      {/* WhatsApp-like subtle doodle texture (light / dark specific) */}
      <Image
        source={isDark
          ? require('../../assets/whatsapp-doodle-dark.png')
          : require('../../assets/whatsapp-doodle-light.png')
        }
        style={[
          StyleSheet.absoluteFill,
          {
            width: '100%',
            height: '100%',
            opacity: isDark ? 0.11 : 0.08,
          }
        ]}
        resizeMode="repeat"
      />

      {/* Very subtle tech grid pattern representing scanning / data */}
      <View style={[StyleSheet.absoluteFill, { opacity: isDark ? 0.02 : 0.01 }]}>
         {/* Vertical lines */}
         <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-evenly' }}>
            {Array.from({ length: Math.floor(width / 40) }).map((_, i) => (
              <View key={`v-${i}`} style={{ width: 1, height: '100%', backgroundColor: theme.text }} />
            ))}
         </View>
         {/* Horizontal lines */}
         <View style={[StyleSheet.absoluteFill, { flexDirection: 'column', justifyContent: 'space-evenly' }]}>
            {Array.from({ length: Math.floor(height / 40) }).map((_, i) => (
              <View key={`h-${i}`} style={{ width: '100%', height: 1, backgroundColor: theme.text }} />
            ))}
         </View>
      </View>
    </View>
  );
}
