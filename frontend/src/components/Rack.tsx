import type { Kind } from "../api/types";
import { Cask } from "./Cask";

const SLOT_WIDTH = 1.2;

export interface RackSlot {
  kind: Kind;
  label?: string;
  selected?: boolean;
  onClick?: () => void;
}

interface RackProps {
  position?: [number, number, number];
  /** One row of slots per shelf level (top to bottom array order = bottom to top visually). */
  levels: RackSlot[][];
}

/**
 * Racked storage: a steel/wood frame of horizontal shelves with stop blocks.
 * Each shelf is a long board with stop blocks bracketing each cask slot.
 * Casks lie on their sides, round head facing +Z.
 */
export function Rack({ position = [0, 0, 0], levels }: RackProps) {
  const slotsPerLevel = Math.max(...levels.map((l) => l.length), 1);
  const totalLength = slotsPerLevel * SLOT_WIDTH + 0.4;
  const halfLen = (slotsPerLevel * SLOT_WIDTH) / 2;
  const levelHeight = 1.4;
  const frameTop = (levels.length - 1) * levelHeight + 0.6;
  const frameBottom = -0.6;

  return (
    <group position={position}>
      {/* Vertical posts at each end (front + back) */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`post-${sx}-${sz}`}
            position={[sx * (totalLength / 2), (frameTop + frameBottom) / 2, sz * 0.55]}
          >
            <boxGeometry args={[0.12, frameTop - frameBottom, 0.12]} />
            <meshBasicMaterial color="#2c2c2c" />
          </mesh>
        )),
      )}
      {/* One shelf per level */}
      {levels.map((row, lvl) => {
        const y = lvl * levelHeight;
        return (
          <group key={lvl} position={[0, y, 0]}>
            <mesh position={[0, -0.55, 0]}>
              <boxGeometry args={[totalLength, 0.08, 1.3]} />
              <meshBasicMaterial color="#5c3a1f" />
            </mesh>
            {Array.from({ length: row.length + 1 }).map((_, i) => {
              const x = -halfLen + i * SLOT_WIDTH;
              return (
                <mesh key={`stop-${i}`} position={[x, -0.3, 0]}>
                  <boxGeometry args={[0.1, 0.35, 0.9]} />
                  <meshBasicMaterial color="#3a2515" />
                </mesh>
              );
            })}
            {row.map((c, i) => {
              const x = -halfLen + i * SLOT_WIDTH + SLOT_WIDTH / 2;
              return (
                <Cask
                  key={i}
                  position={[x, 0, 0]}
                  kind={c.kind}
                  label={c.label}
                  selected={c.selected}
                  onClick={c.onClick}
                />
              );
            })}
          </group>
        );
      })}
    </group>
  );
}
