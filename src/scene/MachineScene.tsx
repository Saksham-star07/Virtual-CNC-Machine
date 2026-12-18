import { useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Grid, OrbitControls, PerspectiveCamera } from "@react-three/drei";
import * as THREE from "three";
import { useCncStore } from "../store/useCncStore";

function MachineModel() {
  const position = useCncStore((state) => state.position);
  const stock = useCncStore((state) => state.stock);
  const blocks = useCncStore((state) => state.blocks);

  const trail = useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (const block of blocks) {
      points.push(new THREE.Vector3(block.from.X / 100 - 0.6, block.from.Z / 100 + 0.55, -block.from.Y / 100));
      points.push(new THREE.Vector3(block.to.X / 100 - 0.6, block.to.Z / 100 + 0.55, -block.to.Y / 100));
    }
    return points;
  }, [blocks]);

  const pathGeometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(trail), [trail]);

  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight position={[4, 7, 5]} intensity={2.2} castShadow />
      <Grid args={[12, 12]} cellSize={0.25} cellThickness={0.5} sectionSize={1} sectionThickness={1} fadeDistance={18} infiniteGrid />
      <mesh position={[0, -0.12, 0]} receiveShadow>
        <boxGeometry args={[5.8, 0.2, 4.8]} />
        <meshStandardMaterial color="#263344" metalness={0.65} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[4.8, 0.18, 3.8]} />
        <meshStandardMaterial color="#64748b" metalness={0.65} roughness={0.32} />
      </mesh>

      {/* Workpiece is mounted on a simplified rotary fixture; A rotates about machine X. */}
      <group position={[0, 0.43, 0]} rotation={[position.A * Math.PI / 180, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[stock.x / 100, stock.z / 100, stock.y / 100]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.25, 0.25, stock.x / 100 + 0.35, 32]} />
          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.25} />
        </mesh>
      </group>

      {/* Simplified spindle and cutter; this is a kinematic illustration, not a machine CAD model. */}
      <group position={[position.X / 100 - 0.6, 1.8 + position.Z / 100, -position.Y / 100]}>
        <mesh>
          <cylinderGeometry args={[0.18, 0.18, 0.65, 24]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, -0.45, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.42, 16]} />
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
        <OrbitControls makeDefault target={[0, 0.6, 0]} maxPolarAngle={Math.PI * 0.49} />
        <color attach="background" args={["#0c1420"]} />
        <MachineModel />
      </Canvas>
    </div>
  );
}
