import { useEffect, useMemo, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { Grid, OrbitControls, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { useCncStore } from "../store/useCncStore";

function StockVoxels() {
  const stock = useCncStore((state) => state.stock);
  const grid = useCncStore((state) => state.stockGrid);
  const revision = useCncStore((state) => state.stockRevision);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const geometry = useMemo(
    () => new THREE.BoxGeometry(grid.cellSize / 100, grid.cellSize / 100, grid.cellSize / 100),
    [grid.cellSize],
  );
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#9aaabd", metalness: 0.55, roughness: 0.36 }),
    [],
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    let visibleCount = 0;
    for (let k = 0; k < grid.nz; k += 1) {
      for (let j = 0; j < grid.ny; j += 1) {
        for (let i = 0; i < grid.nx; i += 1) {
          const index = i + grid.nx * (j + grid.ny * k);
          if (grid.occupied[index] === 0) continue;

          const x = (i + 0.5) * grid.cellSize / 100 - stock.x / 200;
          const y = (stock.z / 2 - (k + 0.5) * grid.cellSize) / 100;
          const z = (stock.y / 2 - (j + 0.5) * grid.cellSize) / 100;
          dummy.position.set(x, y, z);
          dummy.updateMatrix();
          mesh.setMatrixAt(visibleCount, dummy.matrix);
          visibleCount += 1;
        }
      }
    }
    mesh.count = visibleCount;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [grid, revision, stock, geometry]);

  return <instancedMesh ref={meshRef} args={[geometry, material, grid.occupied.length]} />;
}

function MachineModel() {
  const position = useCncStore((state) => state.position);
  const stock = useCncStore((state) => state.stock);
  const blocks = useCncStore((state) => state.blocks);

  const trail = useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (const block of blocks) {
      points.push(new THREE.Vector3(
        block.from.X / 100 - stock.x / 200,
        block.from.Z / 100,
        stock.y / 200 - block.from.Y / 100,
      ));
      points.push(new THREE.Vector3(
        block.to.X / 100 - stock.x / 200,
        block.to.Z / 100,
        stock.y / 200 - block.to.Y / 100,
      ));
    }
    return points;
  }, [blocks, stock]);

  const pathGeometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(trail), [trail]);

  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 7, 5]} intensity={2.2} castShadow />
      <Grid args={[12, 12]} cellSize={0.25} cellThickness={0.5} sectionSize={1} sectionThickness={1} fadeDistance={18} infiniteGrid />
      <mesh position={[0, -stock.z / 100 - 0.18, 0]} receiveShadow>
        <boxGeometry args={[5.8, 0.2, 4.8]} />
        <meshStandardMaterial color="#263344" metalness={0.65} roughness={0.4} />
      </mesh>
      <mesh position={[0, -stock.z / 100 - 0.055, 0]} castShadow>
        <boxGeometry args={[4.8, 0.12, 3.8]} />
        <meshStandardMaterial color="#64748b" metalness={0.65} roughness={0.32} />
      </mesh>

      {/* Rotary A-axis passes through the billet centre and rotates about machine X. */}
      <group position={[0, -stock.z / 200, 0]} rotation={[position.A * Math.PI / 180, 0, 0]}>
        <StockVoxels />
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.22, 0.22, stock.x / 100 + 0.35, 32]} />
          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.25} />
        </mesh>
      </group>

      {/* Simplified spindle and cutter; machine Z=0 is the top stock surface. */}
      <group position={[position.X / 100 - stock.x / 200, position.Z / 100 + 0.75, stock.y / 200 - position.Y / 100]}>
        <mesh>
          <cylinderGeometry args={[0.18, 0.18, 0.85, 24]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.62, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.38, 16]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.75} roughness={0.24} />
        </mesh>
      </group>

      {trail.length > 1 && (
        <line geometry={pathGeometry}>
          <lineBasicMaterial color="#38bdf8" linewidth={2} />
        </line>
      )}
      <axesHelper args={[1]} />
    </>
  );
}

export default function MachineScene() {
  return (
    <div className="scene-canvas">
      <Canvas shadows dpr={[1, 2]}>
        <PerspectiveCamera makeDefault position={[6, 5, 7]} fov={42} />
        <OrbitControls makeDefault target={[0, -0.05, 0]} maxPolarAngle={Math.PI * 0.49} />
        <color attach="background" args={["#0c1420"]} />
        <MachineModel />
      </Canvas>
    </div>
  );
}
