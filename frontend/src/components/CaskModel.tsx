import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";

const MODEL_URL = "/models/whiskey_cask.glb";

useGLTF.preload(MODEL_URL);

interface Props {
  orientation: "side" | "upright";
  /** Optional uniform scale multiplier on top of the auto-fit. */
  scale?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

/**
 * Shared cask GLB model. Auto-fits the model to a target height of ~1.05
 * so it slots into the same world-space dimensions the procedural cask used.
 *
 * "upright" — cask standing on its end (label faces +Z when applied).
 * "side"    — cask laid on its side, round head toward +Z.
 */
export function CaskModel({
  orientation,
  scale = 1,
  castShadow = true,
  receiveShadow = true,
}: Props) {
  const { scene } = useGLTF(MODEL_URL);

  const { object, fitScale } = useMemo(() => {
    const cloned = scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    // Re-center model on origin (model's pivot may be on the floor or offset).
    cloned.position.sub(center);

    // Pick the longest axis as the "length" of the cask. Fit to ~1.05 units.
    const longest = Math.max(size.x, size.y, size.z);
    const fitScale = longest > 0 ? 1.05 / longest : 1;

    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = receiveShadow;
      }
    });

    return { object: cloned, fitScale };
  }, [scene, castShadow, receiveShadow]);

  // Determine rotation based on orientation. The GLB's native long axis
  // could be along any axis; we treat the longest-extent direction as the
  // cask's length and rotate accordingly.
  const rotation: [number, number, number] =
    orientation === "side" ? [-Math.PI / 2, 0, 0] : [0, 0, 0];

  return (
    <group rotation={rotation} scale={fitScale * scale}>
      <primitive object={object} />
    </group>
  );
}
