"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Float } from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";

function Station({ position, color = "#f97316" }: { position: [number, number, number]; color?: string }) {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (mesh.current) {
      mesh.current.rotation.y = state.clock.elapsedTime * 0.4;
    }
  });
  return (
    <Float speed={2} rotationIntensity={0.2} floatIntensity={0.4}>
      <mesh ref={mesh} position={position}>
        <boxGeometry args={[0.6, 0.6, 0.6]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} metalness={0.4} roughness={0.3} />
      </mesh>
    </Float>
  );
}

function LoopPath() {
  const points = [];
  for (let i = 0; i <= 64; i++) {
    const t = (i / 64) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(t) * 2.2, 0, Math.sin(t) * 1.4));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const tubeGeometry = new THREE.TubeGeometry(curve, 64, 0.04, 8, true);

  return (
    <mesh geometry={tubeGeometry}>
      <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={1.2} transparent opacity={0.9} />
    </mesh>
  );
}

export default function LoopScene() {
  return (
    <div className="h-64 w-full overflow-hidden rounded-xl">
      <Canvas camera={{ position: [0, 3.2, 4.5], fov: 45 }}>
        <color attach="background" args={["#0a0a0c"]} />
        <ambientLight intensity={0.4} />
        <pointLight position={[4, 6, 4]} intensity={1.5} color="#f97316" />
        <pointLight position={[-4, 2, -2]} intensity={0.6} color="#ffffff" />

        <LoopPath />
        <Station position={[2.2, 0.3, 0]} />
        <Station position={[1.1, 0.3, 1.2]} color="#fb923c" />
        <Station position={[-1.1, 0.3, 1.2]} color="#fdba74" />
        <Station position={[-2.2, 0.3, 0]} />
        <Station position={[-1.1, 0.3, -1.2]} color="#fb923c" />
        <Station position={[1.1, 0.3, -1.2]} color="#fdba74" />

        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.6} />
      </Canvas>
    </div>
  );
}
