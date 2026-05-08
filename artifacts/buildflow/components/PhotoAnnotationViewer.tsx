import React, { useCallback, useRef, useState } from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Platform,
  Image,
  PanResponder,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Line, Circle, Text as SvgText, G } from "react-native-svg";

// ── Types ─────────────────────────────────────────────────────────────────────

type Tool = "arrow" | "circle" | "text";
type Color = "#ef4444" | "#fbbf24" | "#ffffff";

interface Point { x: number; y: number }

interface Annotation {
  id: string;
  tool: Tool;
  color: Color;
  start: Point;
  end: Point;
  label?: string;
}

interface PhotoAnnotationViewerProps {
  visible: boolean;
  photoUri?: string | null;
  photoColor?: string;
  userRole: string;
  onClose: () => void;
  onSaveAnnotated?: (annotations: Annotation[]) => void;
}

const COLORS: Color[] = ["#ef4444", "#fbbf24", "#ffffff"];
const COLOR_LABELS: Record<Color, string> = { "#ef4444": "Red", "#fbbf24": "Yellow", "#ffffff": "White" };

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const CANVAS_W = SCREEN_W;
const CANVAS_H = SCREEN_H * 0.62;

function ArrowHead({ x1, y1, x2, y2, color }: { x1: number; y1: number; x2: number; y2: number; color: string }) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const len = 14;
  const spread = 0.45;
  const x3 = x2 - len * Math.cos(angle - spread);
  const y3 = y2 - len * Math.sin(angle - spread);
  const x4 = x2 - len * Math.cos(angle + spread);
  const y4 = y2 - len * Math.sin(angle + spread);
  return (
    <G>
      <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      <Line x1={x2} y1={y2} x2={x3} y2={y3} stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      <Line x1={x2} y1={y2} x2={x4} y2={y4} stroke={color} strokeWidth={2.5} strokeLinecap="round" />
    </G>
  );
}

function AnnotationOverlay({ annotations, draft }: { annotations: Annotation[]; draft: Annotation | null }) {
  const all = draft ? [...annotations, draft] : annotations;
  return (
    <Svg width={CANVAS_W} height={CANVAS_H} style={StyleSheet.absoluteFill} pointerEvents="none">
      {all.map((ann) => {
        if (ann.tool === "arrow") {
          return <ArrowHead key={ann.id} x1={ann.start.x} y1={ann.start.y} x2={ann.end.x} y2={ann.end.y} color={ann.color} />;
        }
        if (ann.tool === "circle") {
          const cx = (ann.start.x + ann.end.x) / 2;
          const cy = (ann.start.y + ann.end.y) / 2;
          const rx = Math.abs(ann.end.x - ann.start.x) / 2;
          const ry = Math.abs(ann.end.y - ann.start.y) / 2;
          const r = Math.max(rx, ry, 8);
          return <Circle key={ann.id} cx={cx} cy={cy} r={r} stroke={ann.color} strokeWidth={2.5} fill="none" />;
        }
        if (ann.tool === "text" && ann.label) {
          return (
            <SvgText key={ann.id} x={ann.start.x} y={ann.start.y} fill={ann.color} fontSize={16} fontWeight="bold">
              {ann.label}
            </SvgText>
          );
        }
        return null;
      })}
    </Svg>
  );
}

export function PhotoAnnotationViewer({
  visible,
  photoUri,
  photoColor = "#334155",
  userRole,
  onClose,
  onSaveAnnotated,
}: PhotoAnnotationViewerProps) {
  const [annotating, setAnnotating] = useState(false);
  const [tool, setTool] = useState<Tool>("arrow");
  const [color, setColor] = useState<Color>("#ef4444");
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [draft, setDraft] = useState<Annotation | null>(null);
  const [textPrompt, setTextPrompt] = useState(false);
  const [pendingTextPos, setPendingTextPos] = useState<Point | null>(null);
  const [textInput, setTextInput] = useState("");

  const canAnnotate = userRole === "builder" || userRole === "contractor";

  const canvasRef = useRef<View>(null);
  const [canvasOffset, setCanvasOffset] = useState<Point>({ x: 0, y: 0 });

  const measureCanvas = useCallback(() => {
    if (canvasRef.current) {
      canvasRef.current.measure((_fx, _fy, _w, _h, px, py) => {
        setCanvasOffset({ x: px, y: py });
      });
    }
  }, []);

  const getRelativePoint = useCallback((evt: GestureResponderEvent): Point => {
    return {
      x: evt.nativeEvent.pageX - canvasOffset.x,
      y: evt.nativeEvent.pageY - canvasOffset.y,
    };
  }, [canvasOffset]);

  const panResponder = PanResponder.create({
    onStartShouldSetPanResponder: () => annotating && tool !== "text",
    onMoveShouldSetPanResponder: () => annotating && tool !== "text",
    onPanResponderGrant: (evt) => {
      const p = getRelativePoint(evt);
      const id = `ann-${Date.now()}`;
      setDraft({ id, tool, color, start: p, end: p });
    },
    onPanResponderMove: (evt) => {
      const p = getRelativePoint(evt);
      setDraft((d) => d ? { ...d, end: p } : null);
    },
    onPanResponderRelease: () => {
      if (draft) {
        setAnnotations((prev) => [...prev, draft]);
        setDraft(null);
      }
    },
  });

  const handleCanvasTap = useCallback((evt: GestureResponderEvent) => {
    if (!annotating || tool !== "text") return;
    const p = getRelativePoint(evt);
    setPendingTextPos(p);
    setTextPrompt(true);
  }, [annotating, tool, getRelativePoint]);

  const commitText = useCallback(() => {
    if (pendingTextPos && textInput.trim()) {
      const id = `ann-${Date.now()}`;
      setAnnotations((prev) => [...prev, { id, tool: "text", color, start: pendingTextPos, end: pendingTextPos, label: textInput.trim() }]);
    }
    setTextPrompt(false);
    setTextInput("");
    setPendingTextPos(null);
  }, [pendingTextPos, textInput, color]);

  const handleDone = () => {
    if (onSaveAnnotated) onSaveAnnotated(annotations);
    setAnnotating(false);
    setAnnotations([]);
  };

  const handleClose = () => {
    setAnnotating(false);
    setAnnotations([]);
    setDraft(null);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent onRequestClose={handleClose}>
      <View style={v.container}>
        {/* Top bar */}
        <View style={v.topBar}>
          <TouchableOpacity onPress={handleClose} style={v.topBtn} hitSlop={10}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={v.topTitle}>Photo</Text>
          {canAnnotate && !annotating && (
            <TouchableOpacity style={[v.topBtn, v.annotateBtn]} onPress={() => setAnnotating(true)}>
              <Ionicons name="pencil-outline" size={16} color="#fff" />
              <Text style={v.annotateBtnText}>Annotate</Text>
            </TouchableOpacity>
          )}
          {annotating && (
            <TouchableOpacity style={[v.topBtn, v.doneBtn]} onPress={handleDone}>
              <Text style={v.doneBtnText}>Done</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Photo canvas */}
        <View
          ref={canvasRef}
          onLayout={measureCanvas}
          style={[v.canvas, { width: CANVAS_W, height: CANVAS_H }]}
          {...(annotating && tool !== "text" ? panResponder.panHandlers : {})}
          onTouchEnd={tool === "text" && annotating ? handleCanvasTap : undefined}
        >
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={v.photo} resizeMode="contain" />
          ) : (
            <View style={[v.photoPlaceholder, { backgroundColor: photoColor }]} />
          )}
          <AnnotationOverlay annotations={annotations} draft={draft} />

          {annotations.length > 0 && (
            <View style={v.annotatedBadge}>
              <Ionicons name="pencil" size={10} color="#fff" />
              <Text style={v.annotatedBadgeText}>Annotated</Text>
            </View>
          )}
        </View>

        {/* Annotation toolbar */}
        {annotating && (
          <View style={[v.toolbar, { backgroundColor: "#0f172a" }]}>
            {/* Tools */}
            <View style={v.toolRow}>
              {(["arrow", "circle", "text"] as Tool[]).map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setTool(t)}
                  style={[v.toolBtn, tool === t && v.toolBtnActive]}
                >
                  <Ionicons
                    name={t === "arrow" ? "arrow-forward-outline" : t === "circle" ? "ellipse-outline" : "text-outline"}
                    size={20}
                    color={tool === t ? "#f59e0b" : "#94a3b8"}
                  />
                  <Text style={[v.toolBtnLabel, { color: tool === t ? "#f59e0b" : "#94a3b8" }]}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Colors + undo */}
            <View style={v.colorRow}>
              {COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setColor(c)}
                  style={[v.colorBtn, { backgroundColor: c, borderWidth: color === c ? 3 : 1, borderColor: color === c ? "#f59e0b" : "transparent" }]}
                />
              ))}
              <View style={{ flex: 1 }} />
              <TouchableOpacity
                onPress={() => setAnnotations((prev) => prev.slice(0, -1))}
                style={v.undoBtn}
                disabled={annotations.length === 0}
              >
                <Ionicons name="arrow-undo-outline" size={20} color={annotations.length === 0 ? "#334155" : "#94a3b8"} />
                <Text style={[v.toolBtnLabel, { color: annotations.length === 0 ? "#334155" : "#94a3b8" }]}>Undo</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Text input overlay */}
        {textPrompt && (
          <View style={v.textOverlay}>
            <View style={[v.textSheet, { backgroundColor: "#1e293b" }]}>
              <Text style={v.textSheetTitle}>Add Text Label</Text>
              <View style={[v.textInputWrap, { borderColor: "#f59e0b" }]}>
                <Text
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  {...({ editable: true, onChangeText: setTextInput, value: textInput, placeholder: "Type label…", placeholderTextColor: "#64748b", style: { color: "#fff", fontSize: 16, padding: 0, fontFamily: "Inter_400Regular", flex: 1 }, autoFocus: true } as any)}
                />
              </View>
              <View style={v.textBtns}>
                <TouchableOpacity onPress={() => { setTextPrompt(false); setTextInput(""); }} style={v.textCancelBtn}>
                  <Text style={{ color: "#94a3b8", fontFamily: "Inter_400Regular" }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={commitText} style={[v.textConfirmBtn, { backgroundColor: "#f59e0b" }]}>
                  <Text style={{ color: "#000", fontFamily: "Inter_700Bold", fontWeight: "700" }}>Place</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const v = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  topBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingTop: Platform.OS === "ios" ? 56 : 36, paddingBottom: 12,
    backgroundColor: "rgba(0,0,0,0.8)",
  },
  topBtn: { padding: 6, borderRadius: 10 },
  topTitle: { color: "#fff", fontSize: 15, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  annotateBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#1e3a5f", paddingHorizontal: 12, paddingVertical: 7 },
  annotateBtnText: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold", fontWeight: "600" },
  doneBtn: { backgroundColor: "#f59e0b", paddingHorizontal: 16, paddingVertical: 7, borderRadius: 10 },
  doneBtnText: { color: "#000", fontSize: 13, fontFamily: "Inter_700Bold", fontWeight: "700" },
  canvas: { alignSelf: "center", backgroundColor: "#000" },
  photo: { width: "100%", height: "100%" },
  photoPlaceholder: { width: "100%", height: "100%", opacity: 0.7 },
  annotatedBadge: {
    position: "absolute", top: 10, left: 10,
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "rgba(245,158,11,0.9)", borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4,
  },
  annotatedBadgeText: { color: "#fff", fontSize: 10, fontFamily: "Inter_700Bold", fontWeight: "700" },
  toolbar: { flex: 1, paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  toolRow: { flexDirection: "row", justifyContent: "center", gap: 24 },
  toolBtn: { alignItems: "center", gap: 4, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 10 },
  toolBtnActive: { backgroundColor: "#1e293b" },
  toolBtnLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },
  colorRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  colorBtn: { width: 28, height: 28, borderRadius: 14 },
  undoBtn: { alignItems: "center", gap: 4 },
  textOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", alignItems: "center" },
  textSheet: { width: 300, borderRadius: 16, padding: 20, gap: 12 },
  textSheetTitle: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold", fontWeight: "700", textAlign: "center" },
  textInputWrap: { borderWidth: 2, borderRadius: 10, padding: 12 },
  textBtns: { flexDirection: "row", gap: 10, justifyContent: "flex-end" },
  textCancelBtn: { padding: 8 },
  textConfirmBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
});
