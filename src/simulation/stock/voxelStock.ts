import type { AxisPosition } from "../../types/cnc";

export interface StockDimensions {
  x: number;
  y: number;
  z: number;
}

export interface VoxelStock {
  dimensions: StockDimensions;
  cellSize: number;
  nx: number;
  ny: number;
  nz: number;
  occupied: Uint8Array;
}

export interface ToolDefinition {
  diameter: number;
  fluteLength: number;
}

/**
 * Create a solid voxel billet. Coordinates follow the CNC convention:
 * X and Y start at zero; the top stock surface is Z=0 and stock extends
 * in the negative Z direction.
 */
export function createVoxelStock(
  dimensions: StockDimensions,
  cellSize = 2,
): VoxelStock {
  let safeCellSize = Math.max(0.5, cellSize);
  const maximumVoxels = 250_000;
  const estimatedCount = () =>
    Math.ceil(dimensions.x / safeCellSize) *
    Math.ceil(dimensions.y / safeCellSize) *
    Math.ceil(dimensions.z / safeCellSize);
  while (estimatedCount() > maximumVoxels) safeCellSize *= 1.15;
  const nx = Math.ceil(dimensions.x / safeCellSize);
  const ny = Math.ceil(dimensions.y / safeCellSize);
  const nz = Math.ceil(dimensions.z / safeCellSize);
  const occupied = new Uint8Array(nx * ny * nz);

  for (let k = 0; k < nz; k += 1) {
    for (let j = 0; j < ny; j += 1) {
      for (let i = 0; i < nx; i += 1) {
        const x = (i + 0.5) * safeCellSize;
        const y = (j + 0.5) * safeCellSize;
        const depth = (k + 0.5) * safeCellSize;
        if (x <= dimensions.x && y <= dimensions.y && depth <= dimensions.z) {
          occupied[indexOf(i, j, k, nx, ny)] = 1;
        }
      }
    }
  }

  return { dimensions: { ...dimensions }, cellSize: safeCellSize, nx, ny, nz, occupied };
}

function indexOf(i: number, j: number, k: number, nx: number, ny: number): number {
  return i + nx * (j + ny * k);
}

export function countOccupied(stock: VoxelStock): number {
  let count = 0;
  for (const value of stock.occupied) count += value;
  return count;
}

/**
 * Sweep a flat end mill along one linear machine move and remove intersected
 * voxels. A-axis rotation is modelled about machine X through the billet centre.
 *
 * This is a coarse educational stock model. It uses sampled cutter positions
 * and voxel-centre tests; it is not a substitute for a CAM verification kernel.
 */
export function removeToolSweep(
  stock: VoxelStock,
  from: AxisPosition,
  to: AxisPosition,
  tool: ToolDefinition,
): number {
  const { dimensions, cellSize, nx, ny, nz, occupied } = stock;
  const radius = Math.max(0.25, tool.diameter / 2);
  const fluteLength = Math.max(cellSize, tool.fluteLength);
  const centerY = dimensions.y / 2;
  const centerZ = -dimensions.z / 2;

  const dx = to.X - from.X;
  const dy = to.Y - from.Y;
  const dz = to.Z - from.Z;
  const da = (to.A - from.A) * Math.PI / 180;
  const rotaryRadius = Math.hypot(dimensions.y, dimensions.z) / 2;
  const travel = Math.hypot(dx, dy, dz, da * rotaryRadius);
  const sampleCount = Math.max(1, Math.min(4000, Math.ceil(travel / (cellSize * 0.5))));
  const radiusSquared = radius * radius;
  let removed = 0;

  for (let sample = 0; sample <= sampleCount; sample += 1) {
    const t = sample / sampleCount;
    const toolX = from.X + dx * t;
    const toolY = from.Y + dy * t;
    const toolZ = from.Z + dz * t;
    const angle = (from.A + (to.A - from.A) * t) * Math.PI / 180;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    for (let k = 0; k < nz; k += 1) {
      const localZ = -(k + 0.5) * cellSize;
      const zOffset = localZ - centerZ;

      for (let j = 0; j < ny; j += 1) {
        const localY = (j + 0.5) * cellSize;
        const yOffset = localY - centerY;
        const machineY = centerY + yOffset * cosA - zOffset * sinA;

        if (Math.abs(machineY - toolY) > radius + cellSize * 0.75) continue;

        const machineZ = centerZ + yOffset * sinA + zOffset * cosA;
        if (machineZ < toolZ - cellSize * 0.5 || machineZ > toolZ + fluteLength) continue;

        for (let i = 0; i < nx; i += 1) {
          const index = indexOf(i, j, k, nx, ny);
          if (occupied[index] === 0) continue;

          const voxelX = (i + 0.5) * cellSize;
          if (voxelX > dimensions.x) continue;
          const offsetX = voxelX - toolX;
          if (offsetX * offsetX + (machineY - toolY) ** 2 > radiusSquared) continue;

          occupied[index] = 0;
          removed += 1;
        }
      }
    }
  }

  return removed;
}
