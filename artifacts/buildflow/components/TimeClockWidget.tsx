import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";

interface TimeClock {
  id: string;
  projectId: string;
  clockInAt: string;
  locationLabel?: string | null;
}

interface TimeClockWidgetProps {
  projectId: string;
  projectName: string;
}

function pad(n: number) { return n.toString().padStart(2, "0"); }

function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

export function TimeClockWidget({ projectId, projectName }: TimeClockWidgetProps) {
  const colors = useColors();
  const [activeEntry, setActiveEntry] = useState<TimeClock | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchActive = useCallback(async () => {
    try {
      const res = await apiFetch("/timeclock/active");
      if (res.ok) {
        const entry = (await res.json()) as TimeClock | null;
        if (entry && entry.projectId === projectId) {
          setActiveEntry(entry);
          const ms = Date.now() - new Date(entry.clockInAt).getTime();
          setElapsed(ms);
        } else {
          setActiveEntry(null);
        }
      }
    } catch {
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchActive();
  }, [fetchActive]);

  useEffect(() => {
    if (activeEntry) {
      timerRef.current = setInterval(() => {
        const ms = Date.now() - new Date(activeEntry.clockInAt).getTime();
        setElapsed(ms);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [activeEntry]);

  const handleClockIn = async () => {
    setBusy(true);
    try {
      let locationLat: number | undefined;
      let locationLng: number | undefined;
      let locationLabel: string | undefined;

      if (Platform.OS !== "web") {
        try {
          const Location = await import("expo-location");
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === "granted") {
            const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            locationLat = loc.coords.latitude;
            locationLng = loc.coords.longitude;
            try {
              const [geo] = await Location.reverseGeocodeAsync({ latitude: locationLat, longitude: locationLng });
              if (geo) {
                locationLabel = [geo.streetNumber, geo.street, geo.city].filter(Boolean).join(" ");
              }
            } catch { }
          }
        } catch { }
      }

      const res = await apiFetch("/timeclock/clock-in", {
        method: "POST",
        body: JSON.stringify({ projectId, locationLat, locationLng, locationLabel }),
      });

      if (res.ok) {
        const entry = (await res.json()) as TimeClock;
        setActiveEntry(entry);
        setElapsed(0);
      } else {
        const body = (await res.json()) as { error?: string };
        Alert.alert("Clock In Failed", body.error ?? "Could not clock in");
      }
    } catch (e) {
      Alert.alert("Error", "Failed to clock in. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleClockOut = async () => {
    if (!activeEntry) return;
    setBusy(true);
    try {
      const res = await apiFetch("/timeclock/clock-out", {
        method: "POST",
        body: JSON.stringify({ entryId: activeEntry.id }),
      });

      if (res.ok) {
        const completed = (await res.json()) as { durationMinutes: number };
        const durText = formatMinutes(completed.durationMinutes ?? 0);
        setActiveEntry(null);
        setElapsed(0);
        Alert.alert("Clocked Out", `Logged ${durText} on ${projectName}`);
      } else {
        const body = (await res.json()) as { error?: string };
        Alert.alert("Clock Out Failed", body.error ?? "Could not clock out");
      }
    } catch {
      Alert.alert("Error", "Failed to clock out. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return null;

  return (
    <View style={[s.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={s.headerRow}>
        <Ionicons name="time-outline" size={16} color={colors.primary} />
        <Text style={[s.title, { color: colors.foreground }]}>Time Clock</Text>
        {activeEntry && (
          <View style={s.liveDot} />
        )}
      </View>

      {activeEntry ? (
        <>
          <Text style={[s.timer, { color: colors.foreground }]}>{formatElapsed(elapsed)}</Text>
          <Text style={[s.sinceText, { color: colors.mutedForeground }]}>
            Since {formatTime(activeEntry.clockInAt)}
          </Text>
          {activeEntry.locationLabel && (
            <View style={s.locationRow}>
              <Ionicons name="location-outline" size={12} color={colors.mutedForeground} />
              <Text style={[s.locationText, { color: colors.mutedForeground }]} numberOfLines={1}>
                {activeEntry.locationLabel}
              </Text>
            </View>
          )}
          <TouchableOpacity
            style={[s.clockOutBtn, { borderColor: "#ef4444" }]}
            onPress={handleClockOut}
            disabled={busy}
            activeOpacity={0.8}
          >
            <Ionicons name="stop-circle-outline" size={16} color="#ef4444" />
            <Text style={[s.clockOutText, { color: "#ef4444" }]}>Clock Out</Text>
          </TouchableOpacity>
        </>
      ) : (
        <TouchableOpacity
          style={[s.clockInBtn, { backgroundColor: colors.primary }]}
          onPress={handleClockIn}
          disabled={busy}
          activeOpacity={0.85}
        >
          <Ionicons name="play-circle-outline" size={18} color="#fff" />
          <Text style={s.clockInText}>Clock In</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  title: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
    flex: 1,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#22c55e",
  },
  timer: {
    fontSize: 34,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
    letterSpacing: 2,
    textAlign: "center",
  },
  sinceText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "center",
  },
  locationText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  clockInBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 4,
  },
  clockInText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    fontWeight: "700",
  },
  clockOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    marginTop: 4,
  },
  clockOutText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    fontWeight: "600",
  },
});
