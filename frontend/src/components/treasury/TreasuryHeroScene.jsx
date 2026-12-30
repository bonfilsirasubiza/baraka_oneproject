import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, RoundedBox } from "@react-three/drei";
import { useReducedMotion, useVisible, useTabVisible } from "../../lib/treasuryMotion";

function GlassCoin({ position, rotation, scale = 1, color = "#2D79D3" }) {
  const ref = useRef(null);
  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.y += delta * 0.35;
    ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.12;
  });
  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale}>
      <mesh>
        <cylinderGeometry args={[0.62, 0.62, 0.12, 48]} />
        <meshPhysicalMaterial color={color} roughness={0.12} metalness={0.35} transparent opacity={0.78} clearcoat={1} clearcoatRoughness={0.1} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.62, 0.045, 12, 48]} />
        <meshStandardMaterial color="#DCF445" emissive="#DCF445" emissiveIntensity={0.45} roughness={0.25} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.28, 0.33, 32]} />
        <meshBasicMaterial color="#F5F7FD" transparent opacity={0.75} />
      </mesh>
    </group>
  );
}

function BillSheet({ position, rotation, scale = 1 }) {
  const ref = useRef(null);
  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.z += delta * 0.18;
    ref.current.position.y += Math.sin(state.clock.elapsedTime * 0.7 + position[0]) * 0.0012;
  });
  return (
    <group ref={ref} position={position} rotation={rotation} scale={scale}>
      <RoundedBox args={[1.5, 0.86, 0.035]} radius={0.08} smoothness={4}>
        <meshPhysicalMaterial color="#F5F7FD" roughness={0.35} metalness={0.05} transparent opacity={0.5} clearcoat={0.8} />
      </RoundedBox>
      <mesh position={[-0.45, 0.14, 0.022]}>
        <boxGeometry args={[0.36, 0.16, 0.01]} />
        <meshStandardMaterial color="#083A88" transparent opacity={0.6} />
      </mesh>
      <mesh position={[0.2, -0.12, 0.022]}>
        <boxGeometry args={[0.68, 0.05, 0.01]} />
        <meshStandardMaterial color="#2D79D3" transparent opacity={0.55} />
      </mesh>
      <mesh position={[0.05, -0.26, 0.022]}>
        <boxGeometry args={[0.42, 0.05, 0.01]} />
        <meshStandardMaterial color="#2D79D3" transparent opacity={0.4} />
      </mesh>
    </group>
  );
}

function OrbitGroup({ active }) {
  const group = useRef(null);
  useFrame((state, delta) => {
    if (!group.current || !active) return;
    group.current.rotation.y += delta * 0.12;
  });
  const coins = useMemo(() => [
    { position: [2.1, 0.55, 0.2], rotation: [0.3, 0.2, 0.1], scale: 1.05, color: "#2D79D3" },
    { position: [-2.2, -0.45, -0.3], rotation: [0.4, -0.3, 0.2], scale: 0.85, color: "#083A88" },
    { position: [0.6, 1.45, -1.1], rotation: [0.2, 0.5, -0.2], scale: 0.7, color: "#DCF445" },
    { position: [-1.2, 1.2, 0.6], rotation: [0.5, 0.1, 0.3], scale: 0.55, color: "#2D79D3" },
  ], []);
  const bills = useMemo(() => [
    { position: [1.5, -1.05, -0.5], rotation: [0.35, 0.35, -0.35], scale: 1 },
    { position: [-1.65, 0.65, -0.9], rotation: [0.3, -0.45, 0.45], scale: 0.85 },
    { position: [0.1, -0.55, 0.7], rotation: [0.55, 0.1, 0.25], scale: 0.75 },
  ], []);
  return (
    <group ref={group}>
      {coins.map((c, i) => <GlassCoin key={`c${i}`} {...c} />)}
      {bills.map((b, i) => <BillSheet key={`b${i}`} {...b} />)}
    </group>
  );
}

function Scene({ active, pointer }) {
  const tiltRef = useRef(null);
  useFrame(() => {
    if (!tiltRef.current) return;
    tiltRef.current.rotation.x += ((pointer.current.y * 0.18) - tiltRef.current.rotation.x) * 0.06;
    tiltRef.current.rotation.y += ((pointer.current.x * 0.28) - tiltRef.current.rotation.y) * 0.06;
  });
  return (
    <>
      <ambientLight intensity={1.15} color="#F5F7FD" />
      <directionalLight position={[-4, 6, 4]} intensity={2.1} color="#FFFFFF" />
      <directionalLight position={[4, -2, -3]} intensity={0.9} color="#2D79D3" />
      <pointLight position={[0, 0, 4]} intensity={0.6} color="#DCF445" />
      <Suspense fallback={null}>
        <group ref={tiltRef}>
          <Float speed={active ? 1.4 : 0} rotationIntensity={0.18} floatIntensity={0.55}>
            <OrbitGroup active={active} />
          </Float>
        </group>
      </Suspense>
      <ContactShadows position={[0, -2.1, 0]} opacity={0.45} scale={11} blur={2.6} far={3.2} color="#000814" />
    </>
  );
}

/**
 * Hero 3D scene: glass coins and bill-like sheets that orbit slowly and react to
 * pointer or device tilt. Pauses off-screen and when the tab is hidden.
 * `pointer` is a ref with { x, y } in -1..1.
 */
export default function TreasuryHeroScene({ wrapRef, pointer }) {
  const wrapVisible = useVisible(wrapRef, "150px");
  const tabVisible = useTabVisible();
  const reduced = useReducedMotion();
  const active = wrapVisible && tabVisible && !reduced;

  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.2, 6.4], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      frameloop={active ? "always" : "demand"}
      aria-hidden="true"
      role="presentation"
    >
      <Scene active={active} pointer={pointer} />
    </Canvas>
  );
}
