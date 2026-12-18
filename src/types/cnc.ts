export type AxisName = "X" | "Y" | "Z" | "A";
export type MotionMode = "G00" | "G01" | "G02" | "G03";
export type UnitMode = "mm" | "inch";

export interface AxisPosition {
  X: number;
  Y: number;
  Z: number;
  A: number;
}

export interface MachineLimits {
  X: readonly [number, number];
  Y: readonly [number, number];
  Z: readonly [number, number];
  A: readonly [number, number];
}

export interface MotionBlock {
  line: number;
  code: MotionMode;
  from: AxisPosition;
  to: AxisPosition;
  feedRate: number;
  spindleSpeed: number;
  toolNumber: number;
  clockwise?: boolean;
  center?: { I: number; J: number; K: number };
}

export interface GCodeDiagnostic {
  line: number;
  severity: "error" | "warning";
  message: string;
}

export interface ParseResult {
  blocks: MotionBlock[];
  diagnostics: GCodeDiagnostic[];
  finalPosition: AxisPosition;
}

export const ZERO_POSITION: AxisPosition = { X: 0, Y: 0, Z: 0, A: 0 };

export const DEFAULT_LIMITS: MachineLimits = {
  X: [0, 500],
  Y: [0, 400],
  // Positive Z is clearance above the stock top (Z=0).
  Z: [-250, 150],
  A: [-99999, 99999],
};

export const DEFAULT_GCODE = `%
(PROGRAM: FOUR AXIS DEMO)
G21 G17 G90 G94
T1 M06
S2400 M03
G00 X0 Y0 Z20 A0
G00 X20 Y20
G01 Z-2 F120
G01 X120 F300
G01 Y60
G00 Z20
G00 A90
G00 X20 Y20
G01 Z-2 F120
G01 X120 F300
G00 Z20
M05
M30
%`;
