import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Alert, Linking, Platform } from "react-native";
import { useAuth } from "./AuthContext";
import { useAppData } from "./AppDataContext";
import type { CalendarEventType, UpdateCategory } from "./AppDataContext";

export type VoicePhase =
  | "idle"
  | "listening"
  | "processing"
  | "confirming"
  | "unknown_result";

export type PermissionStatus = "undetermined" | "granted" | "denied";

export interface VoiceResult {
  intent: "calendar" | "update" | "approval" | "unknown";
  confidence: "high" | "low";
  data: {
    title?: string;
    date?: string;
    time?: string | null;
    type?: string;
    description?: string;
    caption?: string;
    category?: UpdateCategory;
    amount?: number | null;
  };
  confirmationMessage: string;
  transcript: string;
}

interface VoiceAssistantContextValue {
  phase: VoicePhase;
  result: VoiceResult | null;
  permissionStatus: PermissionStatus;
  activeProjectId: string | null;
  startListening: (projectId: string) => Promise<void>;
  stopListening: () => void;
  handleConfirm: () => void;
  handleCancel: () => void;
  handleRetry: () => void;
  newCalendarDate: string | null;
  clearNewCalendarDate: () => void;
}

const VoiceAssistantContext = createContext<VoiceAssistantContextValue | null>(null);

function getApiBase(): string {
  if (Platform.OS !== "web") {
    return "http://localhost:8080/api";
  }
  const domain = process.env.EXPO_PUBLIC_DOMAIN ?? "";
  return domain ? `https://${domain}:8080/api` : "/api";
}

export function VoiceAssistantProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { addCalendarEvent, addDailyUpdate, addChangeOrder } = useAppData();

  const [phase, setPhase] = useState<VoicePhase>("idle");
  const [result, setResult] = useState<VoiceResult | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>("undetermined");
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [newCalendarDate, setNewCalendarDate] = useState<string | null>(null);

  const phaseRef = useRef<VoicePhase>("idle");
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const clearNewCalendarDate = useCallback(() => setNewCalendarDate(null), []);

  const callVoiceAPI = useCallback(async (transcript: string, projectId: string) => {
    try {
      const base = getApiBase();
      const response = await fetch(`${base}/voice-command`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transcript,
          projectId,
          currentDate: new Date().toISOString().split("T")[0],
        }),
      });
      const json = await response.json();
      if (json.success && json.result) {
        const aiResult: VoiceResult = { ...json.result, transcript };
        setResult(aiResult);
        setPhase(aiResult.intent === "unknown" ? "unknown_result" : "confirming");
      } else {
        setPhase("unknown_result");
        setResult({
          intent: "unknown",
          confidence: "low",
          data: {},
          confirmationMessage: "I didn't catch that — try again",
          transcript,
        });
      }
    } catch {
      setPhase("unknown_result");
      setResult({
        intent: "unknown",
        confidence: "low",
        data: {},
        confirmationMessage: "Network error — try again",
        transcript,
      });
    }
  }, []);

  const requestNativePermission = useCallback(async (): Promise<boolean> => {
    try {
      const { Audio } = await import("expo-av");
      const { status } = await Audio.requestPermissionsAsync();
      if (status === "granted") {
        setPermissionStatus("granted");
        return true;
      } else {
        setPermissionStatus("denied");
        Alert.alert(
          "Microphone Required",
          "Microphone access is required for voice commands. Go to Settings > BuildFlow > Microphone to enable it.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: () => Linking.openSettings() },
          ]
        );
        return false;
      }
    } catch {
      return false;
    }
  }, []);

  const startWebSpeech = useCallback(
    (projectId: string) => {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        Alert.alert(
          "Voice not supported",
          "Voice commands require Chrome or Safari. Please update your browser."
        );
        return;
      }

      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript as string;
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        setPhase("processing");
        callVoiceAPI(transcript, projectId);
      };

      recognition.onerror = (event: any) => {
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        if (event.error === "not-allowed") {
          setPermissionStatus("denied");
          Alert.alert(
            "Microphone blocked",
            "Allow microphone access in your browser settings, then try again."
          );
        }
        setPhase("idle");
      };

      recognition.onend = () => {
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        if (phaseRef.current === "listening") {
          setPhase("idle");
        }
      };

      try {
        recognition.start();
        setPhase("listening");
        silenceTimerRef.current = setTimeout(() => {
          try { recognition.stop(); } catch { /* already stopped */ }
        }, 10000);
      } catch {
        setPhase("idle");
      }
    },
    [callVoiceAPI]
  );

  const startListening = useCallback(
    async (projectId: string) => {
      if (phase !== "idle") {
        if (phase === "listening" && recognitionRef.current) {
          try { recognitionRef.current.stop(); } catch { /* already stopped */ }
          if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
          setPhase("idle");
        }
        return;
      }

      setActiveProjectId(projectId);

      if (Platform.OS === "web") {
        startWebSpeech(projectId);
      } else {
        if (permissionStatus === "denied") {
          Alert.alert(
            "Microphone Required",
            "Microphone access is required for voice commands. Go to Settings > BuildFlow > Microphone to enable it.",
            [
              { text: "Cancel", style: "cancel" },
              { text: "Open Settings", onPress: () => Linking.openSettings() },
            ]
          );
          return;
        }
        if (permissionStatus === "undetermined") {
          const granted = await requestNativePermission();
          if (!granted) return;
        }
        Alert.alert(
          "Voice Commands",
          "Voice recognition is available in the full development build. On this Expo Go build, voice commands work in the web preview.",
          [{ text: "OK" }]
        );
      }
    },
    [phase, permissionStatus, startWebSpeech, requestNativePermission]
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* already stopped */ }
    }
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    setPhase("idle");
  }, []);

  const handleConfirm = useCallback(() => {
    if (!result || !user || !activeProjectId) {
      setPhase("idle");
      return;
    }

    const { intent, data } = result;

    if (intent === "calendar") {
      const typeMap: Record<string, CalendarEventType> = {
        Milestone: "milestone",
        Inspection: "inspection",
        Delivery: "delivery",
        Meeting: "meeting",
        "Site Visit": "site_visit",
      };
      addCalendarEvent({
        projectId: activeProjectId,
        title: data.title || "New Event",
        type: typeMap[data.type || ""] || "meeting",
        description: data.description,
        date: data.date || new Date().toISOString().split("T")[0],
        time: data.time ?? undefined,
        visibility: "everyone",
        createdBy: user.id,
        createdByName: user.fullName,
        createdByRole: user.role as "builder" | "contractor" | "client",
      });
      setNewCalendarDate(data.date || null);
    } else if (intent === "update") {
      const categoryMap: Record<string, UpdateCategory> = {
        Framing: "framing",
        Plumbing: "plumbing",
        Electrical: "electrical",
        HVAC: "hvac",
        Roofing: "roofing",
        Milestone: "milestone",
        General: "general",
      };
      addDailyUpdate({
        projectId: activeProjectId,
        authorId: user.id,
        authorName: user.fullName,
        authorRole: user.role,
        date: new Date().toISOString().split("T")[0],
        content: data.caption || data.title || result.transcript,
        category: categoryMap[data.category || ""] || "general",
        isOfficialUpdate: user.role === "builder",
        photos: [],
        voicePosted: true,
      });
    } else if (intent === "approval") {
      addChangeOrder({
        projectId: activeProjectId,
        title: data.title || "Change Order",
        description: data.description || "",
        costImpact: typeof data.amount === "number" ? data.amount : 0,
        timeImpact: 0,
        status: "submitted",
        submittedBy: user.fullName,
        submittedByRole: user.role,
        createdAt: new Date().toISOString(),
      });
    }

    setPhase("idle");
    setResult(null);
    setActiveProjectId(null);
  }, [result, user, activeProjectId, addCalendarEvent, addDailyUpdate, addChangeOrder]);

  const handleCancel = useCallback(() => {
    setPhase("idle");
    setResult(null);
  }, []);

  const handleRetry = useCallback(() => {
    setResult(null);
    if (activeProjectId) {
      startListening(activeProjectId);
    }
  }, [activeProjectId, startListening]);

  return (
    <VoiceAssistantContext.Provider
      value={{
        phase,
        result,
        permissionStatus,
        activeProjectId,
        startListening,
        stopListening,
        handleConfirm,
        handleCancel,
        handleRetry,
        newCalendarDate,
        clearNewCalendarDate,
      }}
    >
      {children}
    </VoiceAssistantContext.Provider>
  );
}

export function useVoiceAssistant() {
  const ctx = useContext(VoiceAssistantContext);
  if (!ctx) throw new Error("useVoiceAssistant must be used within VoiceAssistantProvider");
  return ctx;
}
