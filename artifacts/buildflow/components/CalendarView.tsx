import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useAppData, type CalendarEvent, type CalendarEventType } from "@/context/AppDataContext";

// ── Constants ──────────────────────────────────────────────────────────────────

const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

export const EVENT_TYPES: { key: CalendarEventType; label: string; color: string; icon: string }[] = [
  { key: "milestone",    label: "Milestone",    color: "#22c55e", icon: "trophy-outline" },
  { key: "site_visit",   label: "Site Visit",   color: "#f97316", icon: "walk-outline" },
  { key: "inspection",   label: "Inspection",   color: "#8b5cf6", icon: "shield-checkmark-outline" },
  { key: "delivery",     label: "Delivery",     color: "#f59e0b", icon: "cube-outline" },
  { key: "meeting",      label: "Meeting",      color: "#0ea5e9", icon: "people-outline" },
  { key: "personal_note",label: "Personal Note",color: "#3b82f6", icon: "create-outline" },
];

function getDotColor(event: CalendarEvent): string {
  if (event.type === "milestone") return "#22c55e";
  if (event.createdByRole === "client") return "#0ea5e9";
  return "#f97316";
}

function getEventTypeConfig(type: CalendarEventType) {
  return EVENT_TYPES.find((e) => e.key === type) ?? EVENT_TYPES[0];
}

function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatDayHeader(dateKey: string): string {
  const d = new Date(dateKey + "T12:00:00");
  return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

function formatTime12(time24: string): string {
  const [h, m] = time24.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}

// ── CalendarView ───────────────────────────────────────────────────────────────

interface Props {
  bottomPad: number;
}

export function CalendarView({ bottomPad }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { getUserProjects, getVisibleCalendarEvents, addCalendarEvent, deleteCalendarEvent } = useAppData();

  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth()); // 0-based
  const [selectedDate, setSelectedDate] = useState<string | null>(null); // "YYYY-MM-DD"
  const [showAddSheet, setShowAddSheet] = useState(false);

  if (!user) return null;

  const userProjects = getUserProjects(user.id, user.role);
  const projectIds = userProjects.map((p) => p.id);
  const allEvents = getVisibleCalendarEvents(user.id, projectIds);

  // Build eventsByDate map
  const eventsByDate: Record<string, CalendarEvent[]> = {};
  allEvents.forEach((e) => {
    if (!eventsByDate[e.date]) eventsByDate[e.date] = [];
    eventsByDate[e.date].push(e);
  });

  // Month navigation
  const goToPrev = () => {
    if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear((y) => y - 1); }
    else setCurrentMonth((m) => m - 1);
  };
  const goToNext = () => {
    if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear((y) => y + 1); }
    else setCurrentMonth((m) => m + 1);
  };

  // Build calendar grid
  const firstDay = new Date(currentYear, currentMonth, 1).getDay(); // 0=Sun
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();

  // Flatten all cells: [prev overflow, current month, next overflow]
  const cells: { day: number; month: "prev" | "current" | "next"; dateKey: string }[] = [];
  for (let i = firstDay - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
    cells.push({ day: d, month: "prev", dateKey: `${prevYear}-${String(prevMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, month: "current", dateKey: `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` });
  }
  const remaining = 42 - cells.length; // always show 6 rows
  for (let d = 1; d <= remaining; d++) {
    const nextMonth = currentMonth === 11 ? 0 : currentMonth + 1;
    const nextYear = currentMonth === 11 ? currentYear + 1 : currentYear;
    cells.push({ day: d, month: "next", dateKey: `${nextYear}-${String(nextMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` });
  }

  const todayKey = toDateKey(today);

  // Day view
  const dayEvents = selectedDate ? (eventsByDate[selectedDate] ?? []) : [];
  const sortedDayEvents = [...dayEvents].sort((a, b) => {
    if (!a.time && !b.time) return 0;
    if (!a.time) return -1;
    if (!b.time) return 1;
    return a.time.localeCompare(b.time);
  });

  return (
    <View style={{ flex: 1 }}>
      {selectedDate ? (
        // ── Day View ──
        <DayView
          dateKey={selectedDate}
          events={sortedDayEvents}
          userId={user.id}
          userRole={user.role}
          userProjects={userProjects}
          colors={colors}
          bottomPad={bottomPad}
          onBack={() => setSelectedDate(null)}
          onAdd={() => setShowAddSheet(true)}
          onDelete={(id) => {
            Alert.alert("Delete Event", "Remove this event from the calendar?", [
              { text: "Cancel", style: "cancel" },
              { text: "Delete", style: "destructive", onPress: () => deleteCalendarEvent(id) },
            ]);
          }}
        />
      ) : (
        // ── Month Grid ──
        <ScrollView
          contentContainerStyle={{ paddingBottom: bottomPad }}
          showsVerticalScrollIndicator={false}
        >
          {/* Month navigation */}
          <View style={[s.monthHeader, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
            <Pressable onPress={goToPrev} hitSlop={12} style={s.navBtn}>
              <Ionicons name="chevron-back" size={22} color={colors.foreground} />
            </Pressable>
            <Text style={[s.monthTitle, { color: colors.foreground }]}>
              {MONTHS[currentMonth]} {currentYear}
            </Text>
            <Pressable onPress={goToNext} hitSlop={12} style={s.navBtn}>
              <Ionicons name="chevron-forward" size={22} color={colors.foreground} />
            </Pressable>
          </View>

          {/* Day-of-week headers */}
          <View style={[s.dowRow, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
            {DAYS_OF_WEEK.map((d) => (
              <Text key={d} style={[s.dowText, { color: colors.mutedForeground }]}>{d}</Text>
            ))}
          </View>

          {/* Grid */}
          <View style={s.gridWrap}>
            {cells.map((cell, idx) => {
              const isCurrentMonth = cell.month === "current";
              const isToday = cell.dateKey === todayKey && isCurrentMonth;
              const cellEvents = eventsByDate[cell.dateKey] ?? [];
              const visibleEvents = isCurrentMonth
                ? cellEvents
                : cellEvents.filter((e) => e.type === "milestone"); // only show milestones in overflow days

              // Build dots (max 2)
              const dotColors = visibleEvents.slice(0, 2).map(getDotColor);
              const extraDots = visibleEvents.length > 2;

              return (
                <Pressable
                  key={`${cell.dateKey}-${idx}`}
                  style={({ pressed }) => [
                    s.cell,
                    { borderBottomColor: colors.border, opacity: pressed && isCurrentMonth ? 0.7 : 1 },
                  ]}
                  onPress={() => isCurrentMonth && setSelectedDate(cell.dateKey)}
                  disabled={!isCurrentMonth}
                >
                  <View style={[s.dayNumWrap, isToday && { backgroundColor: "#f97316", borderRadius: 14 }]}>
                    <Text
                      style={[
                        s.dayNum,
                        {
                          color: isToday ? "#fff" : isCurrentMonth ? colors.foreground : colors.mutedForeground,
                          opacity: isCurrentMonth ? 1 : 0.4,
                        },
                      ]}
                    >
                      {cell.day}
                    </Text>
                  </View>
                  {/* Event dots */}
                  <View style={s.dotsRow}>
                    {dotColors.map((dc, di) => (
                      <View key={di} style={[s.dot, { backgroundColor: dc }]} />
                    ))}
                    {extraDots && <View style={[s.dot, { backgroundColor: dotColors[1] ?? "#f97316" }]} />}
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Legend */}
          <View style={[s.legend, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
            {[
              { color: "#22c55e", label: "Milestone" },
              { color: "#0ea5e9", label: "Client note" },
              { color: "#f97316", label: "Builder / Contractor" },
            ].map(({ color, label }) => (
              <View key={label} style={s.legendItem}>
                <View style={[s.legendDot, { backgroundColor: color }]} />
                <Text style={[s.legendLabel, { color: colors.mutedForeground }]}>{label}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {/* Add Event Sheet */}
      <AddEventSheet
        visible={showAddSheet}
        dateKey={selectedDate ?? todayKey}
        userId={user.id}
        userRole={user.role as "builder" | "contractor" | "client"}
        userName={user.fullName}
        userProjects={userProjects}
        colors={colors}
        onClose={() => setShowAddSheet(false)}
        onSubmit={(event) => {
          addCalendarEvent(event);
          setShowAddSheet(false);
        }}
      />
    </View>
  );
}

// ── Day View ───────────────────────────────────────────────────────────────────

function DayView({
  dateKey, events, userId, userRole, userProjects,
  colors, bottomPad, onBack, onAdd, onDelete,
}: {
  dateKey: string;
  events: CalendarEvent[];
  userId: string;
  userRole: string;
  userProjects: { id: string; name: string }[];
  colors: ReturnType<typeof useColors>;
  bottomPad: number;
  onBack: () => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
}) {
  return (
    <View style={{ flex: 1 }}>
      {/* Day header */}
      <View style={[s.dayHeader, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <Pressable onPress={onBack} hitSlop={12} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[s.dayHeaderTitle, { color: colors.foreground }]} numberOfLines={1}>
          {formatDayHeader(dateKey)}
        </Text>
        <Pressable
          onPress={onAdd}
          hitSlop={12}
          style={[s.addEventBtn, { backgroundColor: "#f97316" }]}
        >
          <Ionicons name="add" size={20} color="#fff" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[s.dayScroll, { paddingBottom: bottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        {events.length === 0 ? (
          <View style={s.emptyDay}>
            <Ionicons name="calendar-outline" size={44} color={colors.mutedForeground} />
            <Text style={[s.emptyDayTitle, { color: colors.foreground }]}>Nothing scheduled</Text>
            <Text style={[s.emptyDayHint, { color: colors.mutedForeground }]}>Tap + to add an event</Text>
          </View>
        ) : (
          events.map((event) => {
            const config = getEventTypeConfig(event.type);
            const project = userProjects.find((p) => p.id === event.projectId);
            const isCreator = event.createdBy === userId;
            const isPrivate = event.visibility === "private";
            const initials = event.createdByName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
            return (
              <View
                key={event.id}
                style={[s.eventCard, {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderLeftColor: config.color,
                }]}
              >
                <View style={s.eventCardTop}>
                  <View style={s.eventCardLeft}>
                    <Text style={[s.eventTitle, { color: colors.foreground }]}>{event.title}</Text>
                    <View style={s.eventMeta}>
                      <View style={[s.typePill, { backgroundColor: `${config.color}18` }]}>
                        <Ionicons name={config.icon as any} size={10} color={config.color} />
                        <Text style={[s.typePillText, { color: config.color }]}>{config.label}</Text>
                      </View>
                      {isPrivate && (
                        <View style={s.lockPill}>
                          <Ionicons name="lock-closed" size={10} color={colors.mutedForeground} />
                          <Text style={[s.lockText, { color: colors.mutedForeground }]}>Private</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <View style={s.eventCardRight}>
                    <Text style={[s.eventTime, { color: colors.mutedForeground }]}>
                      {event.time ? formatTime12(event.time) : "All day"}
                    </Text>
                    {isCreator && (
                      <Pressable onPress={() => onDelete(event.id)} hitSlop={8} style={s.deleteBtn}>
                        <Ionicons name="trash-outline" size={16} color="#ef4444" />
                      </Pressable>
                    )}
                  </View>
                </View>

                {event.description ? (
                  <Text style={[s.eventDesc, { color: colors.mutedForeground }]}>{event.description}</Text>
                ) : null}

                <View style={s.eventFooter}>
                  <View style={[s.authorAvatar, { backgroundColor: `${config.color}18` }]}>
                    <Text style={[s.authorInitials, { color: config.color }]}>{initials}</Text>
                  </View>
                  <Text style={[s.authorName, { color: colors.mutedForeground }]}>{event.createdByName}</Text>
                  <View style={[s.roleBadge, { backgroundColor: colors.muted }]}>
                    <Text style={[s.roleText, { color: colors.mutedForeground }]}>
                      {event.createdByRole.charAt(0).toUpperCase() + event.createdByRole.slice(1)}
                    </Text>
                  </View>
                  {project && (
                    <Text style={[s.projectName, { color: colors.mutedForeground }]} numberOfLines={1}>
                      · {project.name}
                    </Text>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

// ── Add Event Sheet ────────────────────────────────────────────────────────────

function AddEventSheet({
  visible, dateKey, userId, userRole, userName, userProjects,
  colors, onClose, onSubmit,
}: {
  visible: boolean;
  dateKey: string;
  userId: string;
  userRole: "builder" | "contractor" | "client";
  userName: string;
  userProjects: { id: string; name: string }[];
  colors: ReturnType<typeof useColors>;
  onClose: () => void;
  onSubmit: (event: Omit<CalendarEvent, "id">) => void;
}) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<CalendarEventType>("site_visit");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [time, setTime] = useState("");
  const [timeError, setTimeError] = useState("");

  const reset = () => {
    setTitle(""); setType("site_visit"); setDescription("");
    setIsPrivate(false); setTime(""); setTimeError("");
  };

  const handleClose = () => { reset(); onClose(); };

  const validateTime = (raw: string): string | null => {
    if (!raw) return null;
    const match = raw.match(/^(\d{1,2}):?(\d{2})?\s*(am|pm)?$/i);
    if (!match) return null;
    let h = parseInt(match[1]);
    const m = parseInt(match[2] ?? "0");
    const ampm = (match[3] ?? "").toLowerCase();
    if (ampm === "pm" && h < 12) h += 12;
    if (ampm === "am" && h === 12) h = 0;
    if (h > 23 || m > 59) return null;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  };

  const handlePost = () => {
    if (!title.trim()) return;
    let parsedTime: string | undefined;
    if (time.trim()) {
      const validated = validateTime(time.trim());
      if (!validated) { setTimeError("Use format like 9:00 AM or 14:30"); return; }
      parsedTime = validated;
    }
    const projectId = userProjects[0]?.id ?? "proj-1";
    onSubmit({
      projectId,
      title: title.trim(),
      type,
      description: description.trim() || undefined,
      date: dateKey,
      time: parsedTime,
      visibility: isPrivate ? "private" : "everyone",
      createdBy: userId,
      createdByName: userName,
      createdByRole: userRole,
    });
    reset();
  };

  const canPost = title.trim().length > 0;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <Pressable style={s.sheetOverlay} onPress={handleClose}>
        <Pressable style={[s.sheet, { backgroundColor: colors.navBackground }]} onPress={(e) => e.stopPropagation()}>
          <View style={s.sheetHandle} />

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={s.sheetHeader}>
              <View>
                <Text style={[s.sheetTitle, { color: colors.foreground }]}>Add Event</Text>
                <Text style={[s.sheetDate, { color: colors.mutedForeground }]}>{formatDayHeader(dateKey)}</Text>
              </View>
              <Pressable onPress={handleClose} hitSlop={12}>
                <Ionicons name="close" size={22} color={colors.mutedForeground} />
              </Pressable>
            </View>

            {/* Title */}
            <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>TITLE *</Text>
            <TextInput
              style={[s.titleInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              placeholder="Event title"
              placeholderTextColor={colors.mutedForeground}
              value={title}
              onChangeText={setTitle}
              autoFocus
            />

            {/* Event Type */}
            <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>TYPE</Text>
            <View style={s.typePills}>
              {EVENT_TYPES.map((et) => (
                <Pressable
                  key={et.key}
                  style={[
                    s.typeSelPill,
                    { backgroundColor: type === et.key ? `${et.color}22` : colors.muted, borderColor: type === et.key ? et.color : colors.border },
                  ]}
                  onPress={() => setType(et.key)}
                >
                  <Ionicons name={et.icon as any} size={13} color={type === et.key ? et.color : colors.mutedForeground} />
                  <Text style={[s.typeSelText, { color: type === et.key ? et.color : colors.mutedForeground }]}>{et.label}</Text>
                </Pressable>
              ))}
            </View>

            {/* Description */}
            <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>DESCRIPTION</Text>
            <TextInput
              style={[s.descInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              placeholder="Optional description..."
              placeholderTextColor={colors.mutedForeground}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={2}
              textAlignVertical="top"
            />

            {/* Time */}
            <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>TIME (OPTIONAL)</Text>
            <TextInput
              style={[s.timeInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: timeError ? "#ef4444" : colors.border }]}
              placeholder="e.g. 9:00 AM or 14:30"
              placeholderTextColor={colors.mutedForeground}
              value={time}
              onChangeText={(t) => { setTime(t); setTimeError(""); }}
            />
            {timeError ? <Text style={s.timeError}>{timeError}</Text> : null}

            {/* Visibility */}
            <Text style={[s.fieldLabel, { color: colors.mutedForeground }]}>WHO CAN SEE THIS</Text>
            <View style={[s.visRow, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[s.visLabel, { color: colors.foreground }]}>
                  {isPrivate ? "Just me" : "Everyone on project"}
                </Text>
                <Text style={[s.visHint, { color: colors.mutedForeground }]}>
                  {isPrivate ? "Only visible to you" : "All project members can see this"}
                </Text>
              </View>
              <Switch
                value={isPrivate}
                onValueChange={setIsPrivate}
                trackColor={{ true: "#f97316", false: undefined }}
                thumbColor={Platform.OS === "android" ? (isPrivate ? "#f97316" : "#94a3b8") : undefined}
              />
            </View>

            {/* Post */}
            <Pressable
              style={[s.postBtn, { backgroundColor: canPost ? "#f97316" : colors.muted, opacity: 1 }]}
              onPress={handlePost}
              disabled={!canPost}
            >
              <Text style={[s.postBtnText, { color: canPost ? "#fff" : colors.mutedForeground }]}>
                Add to Calendar
              </Text>
            </Pressable>

            <View style={{ height: 40 }} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────

const CELL_BORDER = 1;

const s = StyleSheet.create({
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: CELL_BORDER,
  },
  navBtn: { padding: 4 },
  monthTitle: { fontSize: 17, fontFamily: "Inter_700Bold", fontWeight: "700" },
  dowRow: {
    flexDirection: "row",
    paddingHorizontal: 4,
    paddingVertical: 8,
    borderBottomWidth: CELL_BORDER,
  },
  dowText: {
    flex: 1,
    textAlign: "center",
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  gridWrap: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 4 },
  cell: {
    width: "14.285714%",
    alignItems: "center",
    paddingVertical: 6,
    borderBottomWidth: CELL_BORDER,
    minHeight: 52,
    justifyContent: "flex-start",
  },
  dayNumWrap: { width: 28, height: 28, alignItems: "center", justifyContent: "center" },
  dayNum: { fontSize: 13, fontFamily: "Inter_500Medium" },
  dotsRow: { flexDirection: "row", gap: 3, marginTop: 2, height: 6, alignItems: "center" },
  dot: { width: 5, height: 5, borderRadius: 3 },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
    padding: 16,
    borderTopWidth: 1,
    marginHorizontal: 8,
    marginTop: 8,
    borderRadius: 12,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },

  // Day view
  dayHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: { padding: 2 },
  dayHeaderTitle: { flex: 1, fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
  addEventBtn: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  dayScroll: { padding: 16, gap: 12 },
  emptyDay: { flex: 1, alignItems: "center", paddingTop: 80, gap: 10 },
  emptyDayTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyDayHint: { fontSize: 13, fontFamily: "Inter_400Regular" },

  // Event card
  eventCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
    padding: 12,
    gap: 8,
  },
  eventCardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  eventCardLeft: { flex: 1, gap: 6 },
  eventCardRight: { alignItems: "flex-end", gap: 6, marginLeft: 8 },
  eventTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  eventMeta: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  typePill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  typePillText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  lockPill: { flexDirection: "row", alignItems: "center", gap: 4 },
  lockText: { fontSize: 10, fontFamily: "Inter_400Regular" },
  eventTime: { fontSize: 12, fontFamily: "Inter_500Medium" },
  deleteBtn: { padding: 2 },
  eventDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  eventFooter: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" },
  authorAvatar: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  authorInitials: { fontSize: 9, fontFamily: "Inter_700Bold" },
  authorName: { fontSize: 11, fontFamily: "Inter_400Regular" },
  roleBadge: { borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2 },
  roleText: { fontSize: 9, fontFamily: "Inter_600SemiBold" },
  projectName: { fontSize: 11, fontFamily: "Inter_400Regular", flex: 1 },

  // Add event sheet
  sheetOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8, maxHeight: "92%" },
  sheetHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: "#334155", alignSelf: "center", marginBottom: 10 },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingHorizontal: 20, paddingBottom: 16 },
  sheetTitle: { fontSize: 18, fontFamily: "Inter_700Bold", fontWeight: "700" },
  sheetDate: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  fieldLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginBottom: 8, marginTop: 16, paddingHorizontal: 20 },
  titleInput: { marginHorizontal: 20, borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  typePills: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: 20 },
  typeSelPill: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  typeSelText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  descInput: { marginHorizontal: 20, borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 60 },
  timeInput: { marginHorizontal: 20, borderRadius: 10, borderWidth: 1, padding: 12, fontSize: 14, fontFamily: "Inter_400Regular" },
  timeError: { color: "#ef4444", fontSize: 11, fontFamily: "Inter_400Regular", marginHorizontal: 20, marginTop: 4 },
  visRow: { flexDirection: "row", alignItems: "center", marginHorizontal: 20, borderRadius: 12, borderWidth: 1, padding: 14, gap: 12 },
  visLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  visHint: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  postBtn: { marginHorizontal: 20, borderRadius: 14, paddingVertical: 15, alignItems: "center", marginTop: 20 },
  postBtnText: { fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700" },
});
