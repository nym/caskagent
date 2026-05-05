import type { Kind } from "../api/types";
import { Cask } from "./Cask";

const SLOT_WIDTH = 1.05;

export interface DunnageSlot {
  kind: Kind;
  label?: string;
}

interface DunnageProps {
  position?: [number, number, number];
  /** One row per layer (bottom first). Casks rest on wooden runners. */
  layers: DunnageSlot[][];
}

/**
 * Traditional dunnage warehouse: casks lie on their sides on parallel
 * wooden runners (no formal frame). Each layer above gets its own runners
 * laid across the casks below.
 */
export function Dunnage({ position = [0, 0, 0], layers }: DunnageProps) {
  const layerHeight = 1.05;
  const runnerLength = Math.max(...layers.map((r) => r.length), 1) * SLOT_WIDTH + 0.4;

  return (
    <group position={position}>
      {layers.map((row, l) => {
        const y = l * layerHeight;
        const halfLen = (row.length * SLOT_WIDTH) / 2;
        return (
          <group key={l} position={[0, y, 0]}>
            {/* Two parallel runners under this layer */}
            {[-0.45, 0.45].map((zOff) => (
              <mesh key={`runner-${zOff}`} position={[0, -0.5, zOff]}>
                <boxGeometry args={[runnerLength, 0.1, 0.18]} />
                <meshBasicMaterial color="#4a3220" />
              </mesh>
            ))}
            {row.map((c, i) => {
              const x = -halfLen + i * SLOT_WIDTH + SLOT_WIDTH / 2;
              return (
                <Cask
                  key={i}
                  position={[x, 0, 0]}
                  kind={c.kind}
                  label={c.label}
                />
              );
            })}
          </group>
        );
      })}
    </group>
  );
}
