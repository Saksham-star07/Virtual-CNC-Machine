import { create } from "zustand";
import {
  DEFAULT_GCODE,
  ZERO_POSITION,
  type AxisName,
  type AxisPosition,
  type MotionBlock,
} from "../types/cnc";
import { parseGCode } from "../cnc/gcode/parser";

type RunState = "idle" | "running" | "paused" | "stopped";

interface CncState {
  position: AxisPosition;
  gcode: string;
  blocks: MotionBlock[];
  diagnostics: ReturnType<typeof parseGCode>["diagnostics"];
  currentBlock: number;
  runState: RunState;
  feedOverride: number;
  stock: { x: number; y: number; z: number };
  setGCode: (gcode: string) => void;
  jog: (axis: AxisName, delta: number) => void;
  reset: () => void;
  start: () => void;
  pause: () => void;
  stop: () => void;
  step: () => void;
  tick: () => void;
  setFeedOverride: (value: number) => void;
  setStock: (stock: { x: number; y: number; z: number }) => void;
}

export const useCncStore = create<CncState>((set, get) => ({
  position: { ...ZERO_POSITION },
  gcode: DEFAULT_GCODE,
  blocks: [],
  diagnostics: [],
  currentBlock: 0,
  runState: "idle",
  feedOverride: 100,
  stock: { x: 120, y: 80, z: 30 },

  setGCode: (gcode) => {
    const result = parseGCode(gcode);
    set({ gcode, blocks: result.blocks, diagnostics: result.diagnostics, currentBlock: 0, runState: "idle" });
  },

  jog: (axis, delta) => {
    const current = get().position;
    const next = { ...current, [axis]: current[axis] + delta };
    if (axis !== "A" && Math.abs(next[axis]) > 1000) return;
    set({ position: next, runState: "idle" });
  },

  reset: () => set({ position: { ...ZERO_POSITION }, currentBlock: 0, runState: "idle" }),

  start: () => {
    const result = parseGCode(get().gcode);
    if (result.diagnostics.some((item) => item.severity === "error")) {
      set({ diagnostics: result.diagnostics, runState: "idle" });
      return;
    }
    set({
      blocks: result.blocks,
      diagnostics: result.diagnostics,
      currentBlock: 0,
      position: result.blocks[0]?.from ?? { ...ZERO_POSITION },
      runState: result.blocks.length ? "running" : "idle",
    });
  },

  pause: () => set({ runState: get().runState === "running" ? "paused" : "running" }),
  stop: () => set({ runState: "stopped" }),
  step: () => {
    const { blocks, currentBlock } = get();
    const block = blocks[currentBlock];
    if (!block) return;
    set({ position: { ...block.to }, currentBlock: currentBlock + 1, runState: "paused" });
  },
  tick: () => {
    const { blocks, currentBlock, runState } = get();
    if (runState !== "running") return;
    const block = blocks[currentBlock];
    if (!block) {
      set({ runState: "idle" });
      return;
    }
    set({
      position: { ...block.to },
      currentBlock: currentBlock + 1,
      runState: currentBlock + 1 >= blocks.length ? "idle" : "running",
    });
  },
  setFeedOverride: (feedOverride) => set({ feedOverride: Math.min(150, Math.max(10, feedOverride)) }),
  setStock: (stock) => set({ stock }),
}));
