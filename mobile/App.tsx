import React from "react";
import { SafeAreaView, StatusBar, StyleSheet, Text, View } from "react-native";

export default function App() {
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.page}>
        <View style={styles.brandRow}>
          <View style={styles.mark}><Text style={styles.heart}>♡</Text></View>
          <Text style={styles.brand}>WITH <Text style={styles.brandAccent}>U</Text></Text>
        </View>
        <View style={styles.hero}>
          <Text style={styles.kicker}>MEET · TALK · CONNECT</Text>
          <Text style={styles.title}>Your people.{"\n"}Your kind of connection.</Text>
          <Text style={styles.description}>
            A space for genuine friendships, meaningful dating and people who share your interests.
          </Text>
        </View>
        <View style={styles.footer}>
          <Text style={styles.age}>A welcoming space for adults 18+</Text>
          <Text style={styles.note}>The WITH U mobile experience</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFFFFF" },
  page: { flex: 1, paddingHorizontal: 28, paddingTop: 22, paddingBottom: 28, justifyContent: "space-between" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  mark: { width: 42, height: 42, borderRadius: 14, backgroundColor: "#F8EAF0", alignItems: "center", justifyContent: "center" },
  heart: { color: "#C84D79", fontSize: 29, lineHeight: 34 },
  brand: { color: "#172033", fontSize: 21, fontWeight: "800", letterSpacing: 1.2 },
  brandAccent: { color: "#C84D79" },
  hero: { marginTop: -30 },
  kicker: { color: "#C84D79", fontSize: 11, fontWeight: "800", letterSpacing: 2.2, marginBottom: 18 },
  title: { color: "#172033", fontSize: 38, lineHeight: 45, fontWeight: "800", letterSpacing: -1.3 },
  description: { color: "#697386", fontSize: 16, lineHeight: 25, marginTop: 18, maxWidth: 330 },
  footer: { alignItems: "center", gap: 8 },
  age: { color: "#4D586B", fontSize: 13, fontWeight: "700" },
  note: { color: "#9AA2AF", fontSize: 12 }
});