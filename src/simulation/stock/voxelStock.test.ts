import { describe, expect, it } from "vitest";
import { countOccupied, createVoxelStock, removeToolSweep } from "./voxelStock";
import type { AxisPosition } from "../../types/cnc";

const clearance: AxisPosition = { X: 0, Y: 0, Z: 10, A: 0 };

describe("voxel stock", () => {
  it("creates a solid stock grid", () => {
    const stock = createVoxelStock({ x: 20, y: 20, z: 10 }, 2);
    expect(countOccupied(stock)).toBe(500);
  });

  it("removes material when a powered linear feed move cuts into stock", () => {
    const stock = createVoxelStock({ x: 20, y: 20, z: 10 }, 2);
    const before = countOccupied(stock);
    const removed = removeToolSweep(
      stock,
      { X: 5, Y: 10, Z: -2, A: 0 },
      { X: 15, Y: 10, Z: -2, A: 0 },
      { diameter: 6, fluteLength: 12 },
    );
    expect(removed).toBeGreaterThan(0);
    expect(countOccupied(stock)).toBeLessThan(before);
  });

  it("does not cut when the tool stays above the stock", () => {
    const stock = createVoxelStock({ x: 20, y: 20, z: 10 }, 2);
    const before = countOccupied(stock);
    removeToolSweep(stock, clearance, { X: 20, Y: 20, Z: 20, A: 0 }, { diameter: 6, fluteLength: 12 });
    expect(countOccupied(stock)).toBe(before);
  });
});
