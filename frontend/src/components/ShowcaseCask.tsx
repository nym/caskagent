import type { ThreeEvent } from "@react-three/fiber";
import { Suspense } from "react";
import { useNavigate } from "react-router-dom";
import { CaskModel } from "./CaskModel";

interface Props {
  position: [number, number, number];
  label?: string;
  /** Slug of the asset this cask represents — clicking navigates to the
   *  asset detail page at /assets/{slug}. Undefined → no click behaviour. */
  slug?: string;
  yaw?: number;
  /** Retained for API compatibility; the GLB carries its own materials. */
  bodyColor?: string;
  scale?: number;
  orientation?: "side" | "upright";
}

export function ShowcaseCask({
  position,
  slug,
  yaw = -0.2,
  scale = 1,
  orientation = "side",
}: Props) {
  const navigate = useNavigate();

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!slug) return;
    e.stopPropagation();
    navigate(`/assets/${slug}`);
  };
  const onPointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = slug ? "pointer" : "default";
  };
  const onPointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = "default";
  };

  return (
    <group
      position={position}
      rotation={[0, yaw, 0]}
      scale={scale}
      onClick={onClick}
      onPointerOver={onPointerOver}
      onPointerOut={onPointerOut}
    >
      <Suspense fallback={null}>
        <CaskModel orientation={orientation} />
      </Suspense>
    </group>
  );
}
