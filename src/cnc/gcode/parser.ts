import {
  DEFAULT_LIMITS,
  ZERO_POSITION,
  type AxisName,
  type AxisPosition,
  type GCodeDiagnostic,
  type MotionBlock,
  type ParseResult,
} from "../../types/cnc";

const WORD = /([A-Z])\s*([-+]?(?:\d+\.?\d*|\.\d+))/gi;

function stripComments(line: string): string {
  return line.replace(/\([^)]*\)/g, "").replace(/;.*$/, "").trim().toUpperCase();
}

export function parseGCode(source: string): ParseResult {
  const position: AxisPosition = { ...ZERO_POSITION };
  const blocks: MotionBlock[] = [];
  const diagnostics: GCodeDiagnostic[] = [];

  let motion: MotionBlock["code"] = "G00";
  let absolute = true;
  let unitScale = 1;
  let feedRate = 300;
  let spindleSpeed = 0;
  let toolNumber = 1;
  let spindleOn = false;

  source.split(/\r?\n/).forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const line = stripComments(rawLine);
    if (!line || line === "%" || /^O\d+\b/.test(line)) return;

    const words = [...line.matchAll(WORD)].map((match) => ({
      letter: match[1].toUpperCase(),
      value: Number(match[2]),
    }));
    if (!words.length) return;

    const values = new Map<string, number[]>();
    for (const word of words) {
      const list = values.get(word.letter) ?? [];
      list.push(word.value);
      values.set(word.letter, list);
    }

    const last = (letter: string) => values.get(letter)?.at(-1);
    const gCodes = values.get("G") ?? [];
    const mCodes = values.get("M") ?? [];

    for (const code of gCodes) {
      if (code === 0) motion = "G00";
      else if (code === 1) motion = "G01";
      else if (code === 2) motion = "G02";
      else if (code === 3) motion = "G03";
      else if (code === 20) unitScale = 25.4;
      else if (code === 21) unitScale = 1;
      else if (code === 90) absolute = true;
      else if (code === 91) absolute = false;
      else if ([17, 94, 54].includes(code)) {
        // Plane, feed mode and work-offset selection are accepted as scaffold metadata.
      } else {
        diagnostics.push({
          line: lineNumber,
          severity: "warning",
          message: `G${code} is not implemented in this simulator scaffold.`,
        });
      }
    }

    const newFeed = last("F");
    if (newFeed !== undefined) feedRate = newFeed * unitScale;
    const newSpindle = last("S");
    if (newSpindle !== undefined) spindleSpeed = newSpindle;
    const newTool = last("T");
    if (newTool !== undefined) toolNumber = newTool;

    for (const code of mCodes) {
      if ([3, 4].includes(code)) spindleOn = true;
      if (code === 5) spindleOn = false;
    }

    const axes: AxisName[] = ["X", "Y", "Z", "A"];
    const target = { ...position };
    let hasAxis = false;

    for (const axis of axes) {
      const value = last(axis);
      if (value === undefined) continue;
      const scaled = axis === "A" ? value : value * unitScale;
      target[axis] = absolute ? scaled : position[axis] + scaled;
      hasAxis = true;
    }
    if (!hasAxis) return;

    for (const axis of axes) {
      const [min, max] = DEFAULT_LIMITS[axis];
      if (target[axis] < min || target[axis] > max) {
        diagnostics.push({
          line: lineNumber,
          severity: "error",
          message: `${axis} target ${target[axis]} exceeds configured soft limits [${min}, ${max}].`,
        });
      }
    }

    const center = {
      I: (last("I") ?? 0) * unitScale,
      J: (last("J") ?? 0) * unitScale,
      K: (last("K") ?? 0) * unitScale,
    };

    if ((motion === "G02" || motion === "G03") && !["I", "J", "K"].some((key) => last(key) !== undefined)) {
      diagnostics.push({
        line: lineNumber,
        severity: "error",
        message: "Arc move requires at least one I, J or K centre offset in this starter parser.",
      });
      return;
    }

    if (motion === "G02" || motion === "G03") {
      diagnostics.push({
        line: lineNumber,
        severity: "warning",
        message: "Arc motion is parsed but not yet interpolated; this block is excluded from material removal.",
      });
      return;
    }

    if (diagnostics.some((item) => item.line === lineNumber && item.severity === "error")) return;

    blocks.push({
      line: lineNumber,
      code: motion,
      from: { ...position },
      to: target,
      feedRate,
      spindleSpeed: spindleOn ? spindleSpeed : 0,
      toolNumber,
      clockwise: motion === "G02",
      center,
    });
    Object.assign(position, target);
  });

  return { blocks, diagnostics, finalPosition: { ...position } };
}
