import { ContactShadows } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { CaskModel } from "./CaskModel";

/** Tiny upright cask preview for Top Three cards. Transparent canvas. */
export function MiniCask() {
  return (
    <Canvas
      shadows
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [0, 0.1, 2.5], fov: 30 }}
      style={{ background: "transparent", pointerEvents: "none" }}
    >
      <ambientLight intensity={0.55} />
      <hemisphereLight color="#fff7ed" groundColor="#3a2515" intensity={0.5} />
      <directionalLight position={[3, 4, 4]} intensity={0.9} castShadow />
      <ContactShadows
        position={[0, -0.55, 0]}
        opacity={0.5}
        scale={3}
        blur={2.4}
        far={2}
      />
      <Suspense fallback={null}>
        <CaskModel orientation="upright" />
      </Suspense>
    </Canvas>
  );
}
