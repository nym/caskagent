import { OrthographicCamera } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { AssetView } from "../api/types";

const HOOP_OFFSETS = [-0.4, -0.13, 0.13, 0.4];
const SIDE_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
const ID_QUAT = new THREE.Quaternion();
const UNIT_SCALE = new THREE.Vector3(1, 1, 1);

interface HoverInfo {
  id: number;
  title: string;
  kind: string;
  x: number;
  y: number;
}

export type ColorMode = "default" | "age";
export type CameraMode = "static" | "orbit";

interface Props {
  assets: AssetView[];
  selectedId?: number | null;
  onSelect?: (asset: AssetView) => void;
  /** Initial zoom level (orthographic). Higher = more zoomed in. */
  zoom?: number;
  colorMode?: ColorMode;
  /** Reference year for age computation (defaults to current year). */
  referenceYear?: number;
  /** "static" (WASD pan + scroll zoom) or "orbit" (auto-rotates, no input). Default static. */
  cameraMode?: CameraMode;
  /** When set, the floor is sized to the warehouse footprint (1.6 aspect ratio) instead of the cluster span. */
  warehouseAreaSqft?: number | null;
}

/** Aspect ratio used to derive width × depth from warehouse area (matches WarehouseSim). */
const FOOTPRINT_ASPECT = 1.6;

interface PlacedAsset {
  asset: AssetView;
  pos: [number, number, number];
}

/**
 * Isometric warehouse view: orthographic camera positioned at the centroid of
 * the loaded assets, WASD pan, mousewheel zoom. Casks placed at their location
 * coords from the API. When colorMode="age" the casks are tinted by vintage
 * (green = young → red = old).
 */
export function WarehouseScene({
  assets,
  selectedId,
  onSelect,
  zoom,
  colorMode = "default",
  referenceYear,
  cameraMode = "static",
  warehouseAreaSqft,
}: Props) {
  // Compute raw bounds, then translate every cask so the cluster centroid sits
  // at world origin. Camera stays at a fixed isometric vantage looking at
  // origin — much simpler than driving a moving lookAt target.
  const { placed, bounds } = useMemo(() => {
    const raw: PlacedAsset[] = assets.map((a) => ({
      asset: a,
      pos: [
        (a.colIdx ?? 0) * 1.4,
        (a.rack ?? 0) * 1.3,
        (a.rowIdx ?? 0) * 1.4,
      ],
    }));
    const b = computeBounds(raw);
    const [cx, cy, cz] = b.centroid;
    const centered: PlacedAsset[] = raw.map((p) => ({
      asset: p.asset,
      pos: [p.pos[0] - cx, p.pos[1] - cy, p.pos[2] - cz],
    }));
    return { placed: centered, bounds: b };
  }, [assets]);

  const ageRange = useMemo(() => computeAgeRange(assets, referenceYear), [assets, referenceYear]);

  // Camera initial zoom: derived from bounds so the cluster fits.
  const fitZoom = useMemo(() => {
    if (zoom !== undefined) return zoom;
    const span = Math.max(bounds.spanX, bounds.spanZ, 1);
    // OrthographicCamera world-units-visible ≈ canvasHeight / zoom.
    // Aim to fit the cluster at ~70% of canvas height so there's headroom.
    return Math.max(2, Math.min(60, 600 / (span * 1.5)));
  }, [bounds, zoom]);

  const [hover, setHover] = useState<HoverInfo | null>(null);

  const footprint = useMemo(() => {
    if (!warehouseAreaSqft || warehouseAreaSqft <= 0) return null;
    const depth = Math.sqrt(warehouseAreaSqft / FOOTPRINT_ASPECT);
    return { width: warehouseAreaSqft / depth, depth };
  }, [warehouseAreaSqft]);

  const orbitRadius = footprint
    ? Math.hypot(footprint.width * 0.85, footprint.depth)
    : Math.max(bounds.spanX, bounds.spanZ) * 1.5 + 12;

  return (
    <div className="scene-frame">
      <Canvas orthographic onPointerLeave={() => setHover(null)}>
        {cameraMode === "orbit" ? (
          <OrbitCamera initialZoom={fitZoom} radius={orbitRadius} />
        ) : (
          <FittedCamera initialZoom={fitZoom} />
        )}
        <ambientLight intensity={0.85} />
        {cameraMode === "static" && <SceneControls />}
        {footprint ? (
          <FootprintFloor width={footprint.width} depth={footprint.depth} />
        ) : (
          <Floor span={Math.max(bounds.spanX, bounds.spanZ) * 1.4 + 8} />
        )}
        <CaskInstances
          placed={placed}
          colorMode={colorMode}
          ageRange={ageRange}
          selectedId={selectedId ?? null}
          hoveredId={hover?.id ?? null}
          onHover={setHover}
          onSelect={onSelect}
        />
      </Canvas>
      {hover && (
        <div className="cask-tooltip" style={{ left: hover.x + 14, top: hover.y + 14 }}>
          <strong>{hover.title}</strong>
          <span>{hover.kind}</span>
        </div>
      )}
      {colorMode === "age" && <AgeLegend range={ageRange} />}
    </div>
  );
}

interface CaskInstancesProps {
  placed: PlacedAsset[];
  colorMode: ColorMode;
  ageRange: AgeRange;
  selectedId: number | null;
  hoveredId: number | null;
  onHover: (h: HoverInfo | null) => void;
  onSelect?: (asset: AssetView) => void;
}

function CaskInstances({
  placed,
  colorMode,
  ageRange,
  selectedId,
  hoveredId,
  onHover,
  onSelect,
}: CaskInstancesProps) {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const hoopRef = useRef<THREE.InstancedMesh>(null);

  const { bodyMatrices, hoopMatrices } = useMemo(() => {
    const body: THREE.Matrix4[] = [];
    const hoops: THREE.Matrix4[] = [];
    for (const { pos } of placed) {
      const [x, y, z] = pos;
      body.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), SIDE_QUAT, UNIT_SCALE));
      for (const dz of HOOP_OFFSETS) {
        hoops.push(
          new THREE.Matrix4().compose(new THREE.Vector3(x, y, z + dz), ID_QUAT, UNIT_SCALE),
        );
      }
    }
    return { bodyMatrices: body, hoopMatrices: hoops };
  }, [placed]);

  const bodyColors = useMemo(() => {
    const arr = new Float32Array(placed.length * 3);
    const tmp = new THREE.Color();
    for (let i = 0; i < placed.length; i++) {
      const a = placed[i].asset;
      const isSelected = selectedId != null && selectedId === a.id;
      const isHovered = hoveredId != null && hoveredId === a.id;
      const isDimmed = selectedId != null && !isSelected && !isHovered;
      if (isSelected) tmp.set("#ffd166");
      else if (colorMode === "age") tmp.set(colorForAge(a.vintage, ageRange));
      else tmp.set(a.kind === "whisky" ? "#c89b3c" : "#7b3f00");
      if (isDimmed) tmp.multiplyScalar(0.5);
      tmp.toArray(arr, i * 3);
    }
    return arr;
  }, [placed, colorMode, ageRange, selectedId, hoveredId]);

  useEffect(() => {
    const mesh = bodyRef.current;
    if (!mesh) return;
    bodyMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = bodyMatrices.length;
  }, [bodyMatrices]);

  useEffect(() => {
    const mesh = hoopRef.current;
    if (!mesh) return;
    hoopMatrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = hoopMatrices.length;
  }, [hoopMatrices]);

  useEffect(() => {
    const mesh = bodyRef.current;
    if (!mesh) return;
    let attr = mesh.instanceColor;
    if (!attr || attr.count !== placed.length) {
      attr = new THREE.InstancedBufferAttribute(new Float32Array(bodyColors), 3);
      mesh.instanceColor = attr;
    } else {
      (attr.array as Float32Array).set(bodyColors);
    }
    attr.needsUpdate = true;
  }, [bodyColors, placed.length]);

  if (placed.length === 0) return null;

  return (
    <>
      <instancedMesh
        ref={bodyRef}
        args={[undefined, undefined, placed.length]}
        onPointerMove={(e) => {
          e.stopPropagation();
          if (e.instanceId == null) return;
          const a = placed[e.instanceId]?.asset;
          if (!a) return;
          const ne = e.nativeEvent as PointerEvent;
          onHover({
            id: a.id,
            title: a.title ?? a.slug,
            kind: a.kind,
            x: ne.offsetX,
            y: ne.offsetY,
          });
        }}
        onPointerOut={() => onHover(null)}
        onClick={(e) => {
          e.stopPropagation();
          if (e.instanceId == null) return;
          const a = placed[e.instanceId]?.asset;
          if (a) onSelect?.(a);
        }}
      >
        <cylinderGeometry args={[0.45, 0.45, 1.1, 24]} />
        <meshBasicMaterial />
      </instancedMesh>
      <instancedMesh ref={hoopRef} args={[undefined, undefined, hoopMatrices.length]}>
        <torusGeometry args={[0.46, 0.025, 8, 32]} />
        <meshBasicMaterial color="#2a2a2a" />
      </instancedMesh>
    </>
  );
}

function FittedCamera({ initialZoom }: { initialZoom: number }) {
  const cameraRef = useRef<THREE.OrthographicCamera>(null);
  // Look at world origin from an isometric vantage. The scene translates
  // assets so their centroid is at origin (see WarehouseScene above).
  useEffect(() => {
    if (cameraRef.current) {
      cameraRef.current.lookAt(0, 0, 0);
      cameraRef.current.updateProjectionMatrix();
    }
  }, [initialZoom]);
  return (
    <OrthographicCamera
      ref={cameraRef}
      makeDefault
      position={[20, 20, 20]}
      zoom={initialZoom}
    />
  );
}

interface Bounds {
  centroid: [number, number, number];
  spanX: number;
  spanY: number;
  spanZ: number;
}

function computeBounds(placed: PlacedAsset[]): Bounds {
  if (placed.length === 0) return { centroid: [0, 0, 0], spanX: 0, spanY: 0, spanZ: 0 };
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const { pos: [x, y, z] } of placed) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  return {
    centroid: [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2],
    spanX: maxX - minX,
    spanY: maxY - minY,
    spanZ: maxZ - minZ,
  };
}

interface AgeRange {
  min: number;
  max: number;
  ref: number;
}

function computeAgeRange(assets: AssetView[], referenceYear?: number): AgeRange {
  const ref = referenceYear ?? new Date().getFullYear();
  let min = Infinity, max = -Infinity;
  for (const a of assets) {
    if (a.vintage == null) continue;
    const age = ref - a.vintage;
    if (age < min) min = age;
    if (age > max) max = age;
  }
  if (!isFinite(min) || !isFinite(max)) return { min: 0, max: 1, ref };
  return { min, max: max === min ? min + 1 : max, ref };
}

function colorForAge(vintage: number | null, range: AgeRange): string {
  if (vintage == null) return "#666";
  const age = range.ref - vintage;
  const t = Math.max(0, Math.min(1, (age - range.min) / (range.max - range.min)));
  // Hue 120 (green) → 0 (red); youngest is green, oldest is red.
  const hue = 120 * (1 - t);
  return `hsl(${hue}, 70%, 50%)`;
}

function AgeLegend({ range }: { range: AgeRange }) {
  const stops = [0, 0.25, 0.5, 0.75, 1];
  const ageAt = (t: number) => range.min + t * (range.max - range.min);
  return (
    <div className="scene-legend" aria-hidden="true">
      <span className="scene-legend-label">Age (years)</span>
      <div className="scene-legend-bar">
        {stops.map((t) => (
          <span key={t} style={{ background: `hsl(${120 * (1 - t)}, 70%, 50%)` }} />
        ))}
      </div>
      <div className="scene-legend-ticks">
        <span>{Math.round(range.min)}</span>
        <span>{Math.round(ageAt(0.5))}</span>
        <span>{Math.round(range.max)}</span>
      </div>
    </div>
  );
}

function SceneControls() {
  const { camera, gl } = useThree();
  const keys = useRef({ w: false, a: false, s: false, d: false });
  const [, setTick] = useState(0);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k in keys.current) (keys.current as Record<string, boolean>)[k] = true;
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k in keys.current) (keys.current as Record<string, boolean>)[k] = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (camera instanceof THREE.OrthographicCamera) {
        const next = camera.zoom * (e.deltaY > 0 ? 0.9 : 1.1);
        camera.zoom = Math.max(2, Math.min(400, next));
        camera.updateProjectionMatrix();
        setTick((t) => t + 1);
      }
    };
    const el = gl.domElement;
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [camera, gl]);

  useFrame((_, dt) => {
    const speed = 12;
    const k = keys.current;
    const dx = (k.d ? 1 : 0) - (k.a ? 1 : 0);
    const dz = (k.s ? 1 : 0) - (k.w ? 1 : 0);
    if (dx !== 0 || dz !== 0) {
      camera.position.x += dx * speed * dt;
      camera.position.z += dz * speed * dt;
    }
  });

  return null;
}

function Floor({ span }: { span: number }) {
  const size = Math.max(span, 12);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial color="#2a2a2a" />
    </mesh>
  );
}

function FootprintFloor({ width, depth }: { width: number; depth: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial color="#1f1f1f" />
    </mesh>
  );
}

/**
 * Drone-orbit camera: rotates slowly around the cluster centre on the Y axis.
 * No keyboard/wheel input — switch to "static" mode for interactive panning.
 * Mirrors the WarehouseSim AdaptiveCamera but keyed off the caller-supplied
 * radius and zoom so it can frame either a real footprint or a cluster span.
 */
function OrbitCamera({ initialZoom, radius }: { initialZoom: number; radius: number }) {
  const cameraRef = useRef<THREE.OrthographicCamera>(null);
  const elapsed = useRef(0);
  const startAngle = Math.PI / 4; // matches the static [20,20,20] vantage

  useFrame((_, dt) => {
    elapsed.current += dt;
    const cam = cameraRef.current;
    if (!cam) return;
    const angle = startAngle + elapsed.current * 0.05; // ~2 min/rev
    cam.position.x = Math.cos(angle) * radius;
    cam.position.z = Math.sin(angle) * radius;
    cam.position.y = radius * 0.6;
    cam.lookAt(0, 0, 0);
  });

  return (
    <OrthographicCamera
      ref={cameraRef}
      makeDefault
      position={[Math.cos(startAngle) * radius, radius * 0.6, Math.sin(startAngle) * radius]}
      zoom={initialZoom}
    />
  );
}
