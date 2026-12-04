"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { useMemo, useRef, type MutableRefObject } from "react";
import type { Group } from "three";

type PointerPosition = { x: number; y: number };

function SceneObjects({
  pointer,
  particleCount,
}: {
  pointer: MutableRefObject<PointerPosition>;
  particleCount: number;
}) {
  const group = useRef<Group>(null);
  const reelHoles: Array<[number, number, number]> = [
    [-0.55, 0.67, 0.06],
    [-0.55, -0.57, 0.06],
    [-1.17, 0.05, 0.06],
    [0.07, 0.05, 0.06],
  ];
  const particlePositions = useMemo(() => {
    let seed = 19;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const points = new Float32Array(particleCount * 3);
    for (let index = 0; index < particleCount; index += 1) {
      points[index * 3] = (random() - 0.5) * 5.2;
      points[index * 3 + 1] = (random() - 0.5) * 3.6;
      points[index * 3 + 2] = (random() - 0.5) * 2.4;
    }
    return points;
  }, [particleCount]);

  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.y += (pointer.current.x * 0.1 - group.current.rotation.y) * delta;
    group.current.rotation.x += (pointer.current.y * -0.07 - group.current.rotation.x) * delta;
    group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.28) * 0.025;
  });

  return (
    <>
      <color attach="background" args={["#0B0B10"]} />
      <ambientLight intensity={0.9} />
      <pointLight position={[3, 2, 4]} color="#8B6CFF" intensity={3.5} />
      <pointLight position={[-3, -1, 2]} color="#3B82F6" intensity={2.2} />
      <group ref={group}>
        <Float speed={0.4} floatIntensity={0.12} rotationIntensity={0.06}>
          <mesh position={[-0.55, 0.05, 0]}>
            <torusGeometry args={[0.9, 0.14, 18, 72]} />
            <meshStandardMaterial color="#A78BFA" metalness={0.68} roughness={0.28} emissive="#442E88" emissiveIntensity={0.35} />
          </mesh>
          <mesh position={[-0.55, 0.05, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.34, 0.34, 0.18, 32]} />
            <meshStandardMaterial color="#171326" metalness={0.5} roughness={0.32} />
          </mesh>
          {reelHoles.map(([x, y, z], index) => (
            <mesh key={index} position={[x, y, z]}>
              <circleGeometry args={[0.13, 24]} />
              <meshBasicMaterial color="#0D0B14" />
            </mesh>
          ))}
          <mesh position={[0.9, -0.16, -0.22]} rotation={[0.08, -0.2, -0.12]}>
            <boxGeometry args={[0.92, 1.28, 0.08]} />
            <meshStandardMaterial color="#20203A" metalness={0.3} roughness={0.48} />
          </mesh>
          <mesh position={[0.9, 0.2, -0.16]} rotation={[0.08, -0.2, -0.12]}>
            <boxGeometry args={[0.67, 0.38, 0.02]} />
            <meshStandardMaterial color="#6D5CE7" emissive="#3B2A88" emissiveIntensity={0.3} />
          </mesh>
          <mesh position={[0.9, -0.24, -0.15]} rotation={[0.08, -0.2, -0.12]}>
            <boxGeometry args={[0.62, 0.035, 0.02]} />
            <meshBasicMaterial color="#A7B2D3" />
          </mesh>
          <mesh position={[0.9, -0.38, -0.15]} rotation={[0.08, -0.2, -0.12]}>
            <boxGeometry args={[0.48, 0.025, 0.02]} />
            <meshBasicMaterial color="#68728F" />
          </mesh>
        </Float>
      </group>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#A9A1FF" size={0.022} transparent opacity={0.7} sizeAttenuation />
      </points>
    </>
  );
}

export default function FloatingSceneCanvas({
  active,
  pointer,
  onReady,
}: {
  active: boolean;
  pointer: MutableRefObject<PointerPosition>;
  onReady: () => void;
}) {
  const particleCount = typeof navigator !== "undefined" && navigator.hardwareConcurrency <= 6 ? 28 : 64;

  return (
    <Canvas
      aria-hidden="true"
      frameloop={active ? "always" : "never"}
      dpr={[1, 2]}
      camera={{ position: [0, 0, 4.8], fov: 36 }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      fallback={null}
      onCreated={onReady}
    >
      <SceneObjects pointer={pointer} particleCount={particleCount} />
    </Canvas>
  );
}
