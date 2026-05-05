import { Text } from "@react-three/drei";
import type { Kind } from "../api/types";

export type CaskOrientation = "side" | "upright";

interface CaskProps {
  position?: [number, number, number];
  kind: Kind;
  label?: string;
  orientation?: CaskOrientation;
  selected?: boolean;
  onClick?: () => void;
  /** Optional explicit body colour. Overrides the kind-based default. */
  color?: string;
}

const SIDE_HOOPS = [-0.4, -0.13, 0.13, 0.4];
const UPRIGHT_HOOPS = [-0.4, -0.13, 0.13, 0.4];

/**
 * Cask: a cylinder with iron hoops and a label.
 *
 * - "side"    — laid on its side, round head facing +Z (the viewer)
 * - "upright" — standing on its end, label wraps the curved side toward +Z
 *
 * Future: swap the cylinder + hoops for a Quaternius cask GLB via useGLTF
 * once /public/models/cask.glb is in place.
 */
export function Cask({
  position = [0, 0, 0],
  kind,
  label,
  orientation = "side",
  selected = false,
  onClick,
  color,
}: CaskProps) {
  const bodyColor = color ?? (kind === "whisky" ? "#c89b3c" : "#7b3f00");
  const highlight = selected ? "#ffd166" : bodyColor;

  if (orientation === "upright") {
    return (
      <group position={position} onClick={onClick}>
        <mesh>
          <cylinderGeometry args={[0.45, 0.45, 1.1, 24]} />
          <meshBasicMaterial color={highlight} />
        </mesh>
        {UPRIGHT_HOOPS.map((y) => (
          <mesh key={y} rotation={[Math.PI / 2, 0, 0]} position={[0, y, 0]}>
            <torusGeometry args={[0.46, 0.025, 8, 32]} />
            <meshBasicMaterial color="#2a2a2a" />
          </mesh>
        ))}
        <Text
          position={[0, 0, 0.46]}
          fontSize={0.14}
          color="#fff"
          anchorX="center"
          anchorY="middle"
          maxWidth={0.7}
        >
          {label ?? kind}
        </Text>
      </group>
    );
  }

  return (
    <group position={position} onClick={onClick}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 1.1, 24]} />
        <meshBasicMaterial color={highlight} />
      </mesh>
      {SIDE_HOOPS.map((z) => (
        <mesh key={z} position={[0, 0, z]}>
          <torusGeometry args={[0.46, 0.025, 8, 32]} />
          <meshBasicMaterial color="#2a2a2a" />
        </mesh>
      ))}
      <Text
        position={[0, 0, 0.56]}
        fontSize={0.16}
        color="#fff"
        anchorX="center"
        anchorY="middle"
        maxWidth={0.8}
      >
        {label ?? kind}
      </Text>
    </group>
  );
}
