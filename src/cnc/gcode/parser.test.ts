import { describe, expect, it } from "vitest";
import { parseGCode } from "./parser";

describe("parseGCode", () => {
  it("tracks absolute linear moves and modal feed", () => {
    const result = parseGCode("G21 G90\nG00 X10 Y5 Z2\nG01 X20 F100");
    expect(result.blocks).toHaveLength(2);
    expect(result.blocks[1].from.X).toBe(10);
    expect(result.blocks[1].to.X).toBe(20);
    expect(result.blocks[1].feedRate).toBe(100);
    expect(result.diagnostics.filter((d) => d.severity === "error")).toHaveLength(0);
  });

  it("supports incremental moves", () => {
    const result = parseGCode("G21 G90\nG00 X10\nG91 G01 X5 A90");
    expect(result.finalPosition.X).toBe(15);
    expect(result.finalPosition.A).toBe(90);
  });

  it("converts inch coordinates to millimetres", () => {
    const result = parseGCode("G20 G90\nG00 X1");
    expect(result.finalPosition.X).toBeCloseTo(25.4);
  });

  it("flags configured linear axis soft-limit violations", () => {
    const result = parseGCode("G21 G90\nG00 X600");
    expect(result.diagnostics.some((d) => d.severity === "error")).toBe(true);
    expect(result.blocks).toHaveLength(0);
  });

  it("warns when a G02/G03 arc is not yet simulated", () => {
    const result = parseGCode("G21 G90\nG02 X10 Y10 I5 J0");
    expect(result.diagnostics.some((d) => d.severity === "warning" && d.message.includes("Arc motion"))).toBe(true);
    expect(result.blocks).toHaveLength(0);
  });
});
