import type { Kind } from "../api/types";
import { Cask } from "./Cask";

export interface PalletSlot {
  kind: Kind;
  label?: string;
}

interface PalletProps {
  position?: [number, number, number];
  /** 2x2 grid of upright casks, one tier per array entry (bottom first). */
  tiers: PalletSlot[][];
}

/**
 * Palletized storage: casks stand upright on a slatted wooden pallet.
 * Each tier is 4 casks in a 2x2 grid, stackable.
 */
export function Pallet({ position = [0, 0, 0], tiers }: PalletProps) {
  const tierHeight = 1.25;
  const SPACING = 1.05;

  return (
    <group position={position}>
      {/* Pallet base: top deck slats + bottom skids */}
      <PalletBase y={-0.5} />
      {tiers.map((tier, t) => {
        const y = t * tierHeight + 0.05;
        return (
          <group key={t}>
            {/* Inter-tier pallet between stacked tiers (skip beneath bottom tier) */}
            {t > 0 && <PalletBase y={y - 0.55} />}
            {tier.map((c, i) => {
              const dx = (i % 2 === 0 ? -1 : 1) * (SPACING / 2);
              const dz = (i < 2 ? -1 : 1) * (SPACING / 2);
              return (
                <Cask
                  key={i}
                  position={[dx, y + 0.05, dz]}
                  kind={c.kind}
                  label={c.label}
                  orientation="upright"
                />
              );
            })}
          </group>
        );
      })}
    </group>
  );
}

function PalletBase({ y }: { y: number }) {
  const w = 1.7;
  const d = 1.7;
  return (
    <group position={[0, y, 0]}>
      {/* Top deck: 3 slats */}
      {[-0.6, 0, 0.6].map((zOff) => (
        <mesh key={`slat-${zOff}`} position={[0, 0.05, zOff]}>
          <boxGeometry args={[w, 0.06, 0.4]} />
          <meshBasicMaterial color="#7a5a35" />
        </mesh>
      ))}
      {/* Bottom skids */}
      {[-0.7, 0.7].map((xOff) => (
        <mesh key={`skid-${xOff}`} position={[xOff, -0.05, 0]}>
          <boxGeometry args={[0.18, 0.16, d]} />
          <meshBasicMaterial color="#5c3f22" />
        </mesh>
      ))}
    </group>
  );
}
