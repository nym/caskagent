import { ContactShadows } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useMemo } from "react";
import { ShowcaseCask } from "./ShowcaseCask";

interface Cask {
  id: number;
  slug: string;
  name: string;
  type: "whisky" | "rum";
  age_years: number;
}

interface Props {
  casks: Cask[];
}

const COLUMNS = 5;
const LAYERS = 3;
const COL_SPACING = 0.78;
const LAYER_HEIGHT = 0.78;
const RUNNER_Z = 0.42;
const CASK_COUNT = COLUMNS * LAYERS;

export function CollectionScene({ casks }: Props) {
  const placements = useMemo(() => {
    const slice = casks.slice(0, CASK_COUNT);
    const totalWidth = (COLUMNS - 1) * COL_SPACING;
    return slice.map((cask, idx) => {
      const layer = Math.floor(idx / COLUMNS);
      const col = idx % COLUMNS;
      return {
        cask,
        pos: [
          col * COL_SPACING - totalWidth / 2,
          layer * LAYER_HEIGHT,
          0,
        ] as [number, number, number],
      };
    });
  }, [casks]);

  const stackWidth = (COLUMNS - 1) * COL_SPACING;
  const runnerLength = stackWidth + 1.4;
  const stackCenterY = ((LAYERS - 1) * LAYER_HEIGHT) / 2;
  const groundY = -0.42;

  return (
    <Canvas
      shadows
      gl={{ antialias: true, alpha: true }}
      camera={{ position: [0, stackCenterY, 7.2], fov: 28 }}
      onCreated={({ camera }) => camera.lookAt(0, stackCenterY, 0)}
      style={{ background: "transparent" }}
    >
      <ambientLight intensity={0.5} />
      <hemisphereLight color="#fff7ed" groundColor="#3a2515" intensity={0.55} />
      <directionalLight position={[3, 6, 5]} intensity={0.95} castShadow />
      <ContactShadows
        position={[0, groundY - 0.01, 0]}
        opacity={0.6}
        scale={runnerLength + 4}
        blur={2.6}
        far={4}
      />

      {/* Floor runners — two parallel rails the bottom layer rests on */}
      {[-RUNNER_Z, RUNNER_Z].map((zOff) => (
        <mesh
          key={`floor-${zOff}`}
          position={[0, groundY, zOff]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[runnerLength, 0.09, 0.16]} />
          <meshStandardMaterial color="#3a2515" roughness={0.92} />
        </mesh>
      ))}

      {/* Runners between each pair of layers */}
      {Array.from({ length: LAYERS - 1 }, (_, i) => {
        const y = i * LAYER_HEIGHT + LAYER_HEIGHT / 2 - 0.05;
        return (
          <group key={`runners-${i}`}>
            {[-RUNNER_Z, RUNNER_Z].map((zOff) => (
              <mesh
                key={zOff}
                position={[0, y, zOff]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[runnerLength, 0.08, 0.14]} />
                <meshStandardMaterial color="#3a2515" roughness={0.92} />
              </mesh>
            ))}
          </group>
        );
      })}

      {placements.map(({ cask, pos }) => (
        <ShowcaseCask
          key={cask.id}
          orientation="side"
          position={pos}
          label={cask.name}
          slug={cask.slug}
          yaw={0}
        />
      ))}
    </Canvas>
  );
}
