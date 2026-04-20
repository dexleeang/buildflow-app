import React, { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useVoiceAssistant } from "@/context/VoiceAssistantContext";
import { useAuth } from "@/context/AuthContext";
import { useAppData } from "@/context/AppDataContext";

interface Props {
  projectId?: string;
}

export function VoiceMicButton({ projectId }: Props) {
  const { user } = useAuth();
  const { getUserProjects } = useAppData();
  const { phase, startListening } = useVoiceAssistant();

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const loopRef = useRef<Animated.CompositeAnimation | null>(null);

  const isListening = phase === "listening";

  useEffect(() => {
    if (isListening) {
      loopRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.35,
            duration: 550,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 550,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ])
      );
      loopRef.current.start();
    } else {
      loopRef.current?.stop();
      pulseAnim.setValue(1);
    }
    return () => {
      loopRef.current?.stop();
    };
  }, [isListening, pulseAnim]);

  if (!user || user.role === "client") return null;

  const handlePress = () => {
    const pid =
      projectId ?? getUserProjects(user.id, user.role)[0]?.id ?? "proj-1";
    startListening(pid);
  };

  const iconColor = isListening ? "#f97316" : "#94a3b8";

  return (
    <Pressable
      style={styles.btn}
      onPress={handlePress}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
        <Ionicons name="mic-outline" size={24} color={iconColor} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
});
