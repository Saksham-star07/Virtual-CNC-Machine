import { create } from "zustand";
import {
  DEFAULT_GCODE,
  ZERO_POSITION,
  DEFAULT_LIMITS,
  type AxisName,
  type AxisPosition,
  type MotionBlock,
} from "../types/cnc";
import { parseGCode } from "../cnc/gcode/parser";
import { createVoxelStock, removeToolSweep, type VoxelStock } from "../simulation/stock/voxelStock";

type RunState = "idle" | "running" | "paused" | "stopped";
const DEFAULT_STOCK = { x: 120, y: 80, z: 30 };
const initialProgram = parseGCode(DEFAULT_GCODE);
const initialStock = createVoxelStock(DEFAULT_STOCK);

interface CncState {
  position: AxisPosition;
  gcode: string;
  blocks: MotionBlock[];
  diagnostics: ReturnType<typeof parseGCode>["diagnostics"];
  currentBlock: number;
  runState: RunState;
  feedOverride: number;
  stock: { x: number; y: number; z: number };
  stockGrid: VoxelStock;
  stockRevision: number;
  removedVoxels: number;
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

function cutBlock(grid: VoxelStock, block: MotionBlock): number {
  if (block.code !== "G01" || block.spindleSpeed <= 0) return 0;
  return removeToolSweep(
    grid,
    block.from,
    block.to,
    { diameter: 8, fluteLength: 18 },
  );
}

export const useCncStore = create<CncState>((set, get) => ({
  position: { ...ZERO_POSITION },
  gcode: DEFAULT_GCODE,
  blocks: initialProgram.blocks,
  diagnostics: initialProgram.diagnostics,
  currentBlock: 0,
  runState: "idle",
  feedOverride: 100,
  stock: DEFAULT_STOCK,
  stockGrid: initialStock,
  stockRevision: 0,
  removedVoxels: 0,

  setGCode: (gcode) => {
    const result = parseGCode(gcode);
    set({ gcode, blocks: result.blocks, diagnostics: result.diagnostics, currentBlock: 0, runState: "idle" });
  },

  jog: (axis, delta) => {
    const current = get().position;
    const next = { ...current, [axis]: current[axis] + delta };
    const [minimum, maximum] = DEFAULT_LIMITS[axis];
    if (next[axis] < minimum || next[axis] > maximum) return;
    set({ position: next, runState: "idle" });
  },

  reset: () => {
    const { stock } = get();
    set({
      position: { ...ZERO_POSITION },
      currentBlock: 0,
      runState: "idle",
      stockGrid: createVoxelStock(stock),
      stockRevision: get().stockRevision + 1,
      removedVoxels: 0,
    });
  },

  start: () => {
    const result = parseGCode(get().gcode);
    if (result.diagnostics.some((item) => item.severity === "error")) {
      set({ diagnostics: result.diagnostics, runState: "idle" });
      return;
    }
    const { stock } = get();
    set({
      blocks: result.blocks,
      diagnostics: result.diagnostics,
      currentBlock: 0,
      position: result.blocks[0]?.from ?? { ...ZERO_POSITION },
      runState: result.blocks.length ? "running" : "idle",
      stockGrid: createVoxelStock(stock),
      stockRevision: get().stockRevision + 1,
      removedVoxels: 0,
    });
  },

  pause: () => {
    const state = get().runState;
    if (state === "running") set({ runState: "paused" });
    else if (state === "paused") set({ runState: "running" });
  },
  stop: () => set({ runState: "stopped" }),
  step: () => {
    const state = get();
    const block = state.blocks[state.currentBlock];
    if (!block) return;
    const removed = cutBlock(state.stockGrid, block);
    set({
      position: { ...block.to },
      currentBlock: state.currentBlock + 1,
      runState: "paused",
      stockRevision: state.stockRevision + (removed > 0 ? 1 : 0),
      removedVoxels: state.removedVoxels + removed,
    });
  },
  tick: () => {
    const state = get();
    if (state.runState !== "running") return;
    const block = state.blocks[state.currentBlock];
    if (!block) {
      set({ runState: "idle" });
      return;
    }
    const removed = cutBlock(state.stockGrid, block);
    set({
      position: { ...block.to },
      currentBlock: state.currentBlock + 1,
      runState: state.currentBlock + 1 >= state.blocks.length ? "idle" : "running",
      stockRevision: state.stockRevision + (removed > 0 ? 1 : 0),
      removedVoxels: state.removedVoxels + removed,
    });
  },
  setFeedOverride: (feedOverride) => set({ feedOverride: Math.min(150, Math.max(10, feedOverride)) }),
  setStock: (stock) => {
    if (![stock.x, stock.y, stock.z].every((value) => Number.isFinite(value) && value > 0)) return;
    set({
      stock,
      stockGrid: createVoxelStock(stock),
      stockRevision: get().stockRevision + 1,
      removedVoxels: 0,
    });
  },
}));
