import React, { useRef, useState } from "react";
import { Platform, PanResponder, View, Pressable, Text, StyleSheet } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useColors } from "@/hooks/useColors";

interface Point { x: number; y: number }
type Stroke = Point[];

export interface SignaturePadHandle {
  clear: () => void;
  isEmpty: () => boolean;
}

interface Props {
  width: number;
  height: number;
  strokeColor?: string;
  onChangeEmpty?: (isEmpty: boolean) => void;
  padRef?: React.MutableRefObject<SignaturePadHandle>;
}

function pointsToPath(pts: Point[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0].x},${pts[0].y} l0.1,0`;
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i].x + pts[i + 1].x) / 2;
    const my = (pts[i].y + pts[i + 1].y) / 2;
    d += ` Q${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L${last.x.toFixed(1)},${last.y.toFixed(1)}`;
  return d;
}

export function SignaturePad({ width, height, strokeColor, onChangeEmpty, padRef }: Props) {
  const colors = useColors();
  const pen = strokeColor ?? "#f97316";

  if (Platform.OS === "web") {
    return (
      <WebPad
        width={width}
        height={height}
        pen={pen}
        colors={colors}
        onChangeEmpty={onChangeEmpty}
        padRef={padRef}
      />
    );
  }
  return (
    <NativePad
      width={width}
      height={height}
      pen={pen}
      colors={colors}
      onChangeEmpty={onChangeEmpty}
      padRef={padRef}
    />
  );
}

function NativePad({ width, height, pen, colors, onChangeEmpty, padRef }: {
  width: number; height: number; pen: string;
  colors: ReturnType<typeof useColors>;
  onChangeEmpty?: Props["onChangeEmpty"];
  padRef?: Props["padRef"];
}) {
  const [completedStrokes, setCompletedStrokes] = useState<Stroke[]>([]);
  const [liveStroke, setLiveStroke] = useState<Stroke>([]);
  const liveRef = useRef<Stroke>([]);

  const clear = () => {
    setCompletedStrokes([]);
    setLiveStroke([]);
    liveRef.current = [];
    onChangeEmpty?.(true);
  };

  const isEmpty = () => completedStrokes.length === 0 && liveRef.current.length === 0;

  if (padRef) padRef.current = { clear, isEmpty };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        liveRef.current = [{ x: locationX, y: locationY }];
        setLiveStroke([{ x: locationX, y: locationY }]);
        onChangeEmpty?.(false);
      },
      onPanResponderMove: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        liveRef.current = [...liveRef.current, { x: locationX, y: locationY }];
        setLiveStroke([...liveRef.current]);
      },
      onPanResponderRelease: () => {
        if (liveRef.current.length > 0) {
          setCompletedStrokes((prev) => [...prev, [...liveRef.current]]);
          onChangeEmpty?.(false);
        }
        liveRef.current = [];
        setLiveStroke([]);
      },
    })
  ).current;

  const allStrokes = [...completedStrokes, ...(liveStroke.length > 0 ? [liveStroke] : [])];

  return (
    <View style={[s.pad, { width, height, backgroundColor: colors.background }]}>
      <View style={StyleSheet.absoluteFill} {...panResponder.panHandlers}>
        <Svg width={width} height={height}>
          {allStrokes.map((stroke, i) => (
            <Path
              key={i}
              d={pointsToPath(stroke)}
              stroke={pen}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          ))}
        </Svg>
      </View>
      <View style={s.baseline} />
      {allStrokes.length === 0 && (
        <Text style={[s.hint, { color: colors.border }]} pointerEvents="none">Sign here</Text>
      )}
      {allStrokes.length > 0 && (
        <Pressable style={s.clearBtn} onPress={clear} hitSlop={10}>
          <Text style={[s.clearText, { color: colors.mutedForeground }]}>Clear</Text>
        </Pressable>
      )}
    </View>
  );
}

function WebPad({ width, height, pen, colors, onChangeEmpty, padRef }: {
  width: number; height: number; pen: string;
  colors: ReturnType<typeof useColors>;
  onChangeEmpty?: Props["onChangeEmpty"];
  padRef?: Props["padRef"];
}) {
  const canvasRef = useRef<any>(null);
  const drawing = useRef(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const [hasStrokes, setHasStrokes] = useState(false);

  const getCtx = (): CanvasRenderingContext2D | null => {
    const c = canvasRef.current as HTMLCanvasElement | null;
    if (!c) return null;
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.strokeStyle = pen;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    return ctx;
  };

  const toPos = (e: React.PointerEvent) => {
    const rect = (canvasRef.current as HTMLCanvasElement).getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  };

  const clear = () => {
    const c = canvasRef.current as HTMLCanvasElement | null;
    if (c) c.getContext("2d")?.clearRect(0, 0, c.width, c.height);
    setHasStrokes(false);
    lastPos.current = null;
    onChangeEmpty?.(true);
  };

  const isEmpty = () => !hasStrokes;

  if (padRef) padRef.current = { clear, isEmpty };

  const onPointerDown = (e: React.PointerEvent) => {
    drawing.current = true;
    const pos = toPos(e);
    lastPos.current = pos;
    const ctx = getCtx();
    if (ctx) { ctx.beginPath(); ctx.moveTo(pos.x, pos.y); }
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drawing.current || !lastPos.current) return;
    const ctx = getCtx();
    if (!ctx) return;
    const pos = toPos(e);
    ctx.quadraticCurveTo(lastPos.current.x, lastPos.current.y, (lastPos.current.x + pos.x) / 2, (lastPos.current.y + pos.y) / 2);
    ctx.stroke();
    lastPos.current = pos;
    if (!hasStrokes) { setHasStrokes(true); onChangeEmpty?.(false); }
  };

  const onPointerUp = () => {
    drawing.current = false;
    lastPos.current = null;
  };

  return (
    <View style={[s.pad, { width, height, backgroundColor: colors.background }]}>
      {/* @ts-ignore — web canvas element */}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", touchAction: "none", cursor: "crosshair" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      />
      <View style={s.baseline} pointerEvents="none" />
      {!hasStrokes && (
        <Text style={[s.hint, { color: colors.border }]} pointerEvents="none">Sign here</Text>
      )}
      {hasStrokes && (
        <Pressable style={s.clearBtn} onPress={clear} hitSlop={10}>
          <Text style={[s.clearText, { color: colors.mutedForeground }]}>Clear</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  pad: {
    borderRadius: 0,
    overflow: "hidden",
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  baseline: {
    position: "absolute",
    bottom: "28%",
    left: 16,
    right: 16,
    height: 1,
    backgroundColor: "#475569",
    opacity: 0.4,
    pointerEvents: "none",
  },
  hint: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    position: "absolute",
    pointerEvents: "none",
  },
  clearBtn: {
    position: "absolute",
    top: 6,
    right: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: "rgba(0,0,0,0.18)",
  },
  clearText: { fontSize: 11, fontFamily: "Inter_500Medium" },
});
