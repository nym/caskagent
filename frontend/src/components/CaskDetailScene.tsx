import { ContactShadows } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { ShowcaseCask } from "./ShowcaseCask";

interface Props {
  label: string;
}

/** Hero shot: one upright cask, head-on, no animation. */
export function CaskDetailScene({ label }: Props) {
  return (
    <Canvas
      shadows
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [0, 0.4, 3.6], fov: 30 }}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.55} />
      <hemisphereLight color="#fff7ed" groundColor="#3a2515" intensity={0.5} />
      <directionalLight position={[3, 5, 4]} intensity={0.9} castShadow />
      <ContactShadows
        position={[0, -0.55, 0]}
        opacity={0.7}
        scale={6}
        blur={2.4}
        far={3}
      />
      <ShowcaseCask
        orientation="upright"
        position={[0, 0, 0]}
        label={label}
        scale={1.8}
        yaw={0}
      />
    </Canvas>
  );
}
