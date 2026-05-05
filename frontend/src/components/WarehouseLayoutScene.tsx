import { OrthographicCamera, Text } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { AssetView, WarehouseView } from "../api/types";
import type { CameraMode, ColorMode } from "./WarehouseScene";

const ASPECT = 1.6;

const RACK_LEVELS = 7;
const RACK_SLOTS = 5;
const RACK_SLOT_W = 1.2;
const RACK_LEVEL_H = 1.4;
const RACK_W = RACK_SLOTS * RACK_SLOT_W + 0.4;
const RACK_D = 1.4;

const PALLET_TIERS = 2;
const PALLET_PER_TIER = 4;
const PALLET_W = 1.7;
const PALLET_D = 1.7;
const PALLET_TIER_H = 1.25;

const DUN_LAYERS = 3;
const DUN_SLOTS = 5;
const DUN_SLOT_W = 1.05;
const DUN_LAYER_H = 1.05;
const DUN_W = DUN_SLOTS * DUN_SLOT_W + 0.4;
const DUN_D = 1.0;

const CASK_RADIUS = 0.45;
const CASK_LENGTH = 1.1;

const SIDE_QUAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
const ID_QUAT = new THREE.Quaternion();
const UNIT_SCALE = new THREE.Vector3(1, 1, 1);

interface Zone {
  centerX: number;
  centerZ: number;
  w: number;
  d: number;
}

interface HoverInfo {
  id: number;
  title: string;
  kind: string;
  x: number;
  y: number;
}

interface AgeRange {
  min: number;
  max: number;
  ref: number;
}

type WarehouseMeta = Pick<WarehouseView, "areaSqft" | "capacityCasks" | "storageMix">;

interface Props {
  warehouse: WarehouseMeta;
  assets: AssetView[];
  colorMode?: ColorMode;
  referenceYear?: number;
  cameraMode?: CameraMode;
  onSelect?: (asset: AssetView) => void;
  /** When non-null, the casks whose IDs are in this set are rendered at low
   *  opacity. Used by the warehouse page's filter bar so non-matching casks
   *  fade rather than disappear. */
  dimmedIds?: Set<number> | null;
  /** Highlights one cask in gold and dims every other cask. Used by the asset
   *  detail page to show "your cask, here in the warehouse". */
  selectedId?: number | null;
  /** Extra class on the outer .scene-frame div (e.g. for height overrides). */
  className?: string;
  /** Hide the floating "Racked / Palletised / Dunnage · N" zone labels.
   *  Useful for personal-shelf views where the warehouse-zone metaphor leaks. */
  showZoneLabels?: boolean;
}

interface Placement {
  asset: AssetView;
  matrix: THREE.Matrix4;
}

interface Layout {
  footprint: { width: number; depth: number };
  zones: { rack: Zone; pallet: Zone; dunnage: Zone };
  fixturePos: {
    racks: [number, number][];
    pallets: [number, number][];
    dunnage: [number, number][];
  };
  placements: Placement[];
  counts: { racked: number; palletized: number; dunnage: number };
}

/**
 * Sim-style diorama (zones, fixtures, orbit camera, dark floor) but with real
 * assets occupying the slots. Asset order is preserved from the API; each
 * asset's *position* is derived from its index, not its `colIdx/rowIdx/rack`
 * coords (those would only happen to line up with Sim's grid by coincidence).
 * Asset *identity* (kind, vintage, click target, hover tooltip) is real.
 */
export function WarehouseLayoutScene({
  warehouse,
  assets,
  colorMode = "default",
  referenceYear,
  cameraMode = "orbit",
  onSelect,
  dimmedIds,
  selectedId,
  className,
  showZoneLabels = true,
}: Props) {
  const ageRange = useMemo(() => computeAgeRange(assets, referenceYear), [assets, referenceYear]);
  const [hover, setHover] = useState<HoverInfo | null>(null);

  const layout = useMemo(
    () => buildLayout(warehouse, assets, selectedId ?? null),
    [warehouse, assets, selectedId],
  );

  // When a cask is selected and we're in orbit mode, lock the orbit onto that
  // cask so the camera circles a tight radius around it rather than around
  // the warehouse origin. This is what the asset detail page wants — a slow
  // orbit on "your cask" with the surrounding rack visible as context.
  const orbitTarget = useMemo<[number, number, number] | undefined>(() => {
    if (cameraMode !== "orbit" || selectedId == null) return undefined;
    const p = layout.placements.find((pp) => pp.asset.id === selectedId);
    if (!p) return undefined;
    const v = new THREE.Vector3();
    v.setFromMatrixPosition(p.matrix);
    return [v.x, v.y, v.z];
  }, [cameraMode, selectedId, layout.placements]);

  return (
    <div className={`scene-frame${className ? ` ${className}` : ""}`}>
      <Canvas orthographic onPointerLeave={() => setHover(null)}>
        {cameraMode === "orbit" ? (
          <OrbitCamera footprint={layout.footprint} target={orbitTarget} />
        ) : (
          <StaticCamera footprint={layout.footprint} />
        )}
        <ambientLight intensity={0.95} />
        <Floor width={layout.footprint.width} depth={layout.footprint.depth} />
        <FixtureFurniture layout={layout} />
        <CaskInstances
          placements={layout.placements}
          colorMode={colorMode}
          ageRange={ageRange}
          hoveredId={hover?.id ?? null}
          dimmedIds={dimmedIds ?? null}
          selectedId={selectedId ?? null}
          onHover={setHover}
          onSelect={onSelect}
        />
        <SelectedMarker placements={layout.placements} selectedId={selectedId ?? null} />
        {showZoneLabels && layout.counts.racked > 0 && (
          <ZoneLabel
            position={[0, 9, layout.zones.rack.centerZ]}
            text={`Racked · ${layout.counts.racked.toLocaleString()}`}
          />
        )}
        {showZoneLabels && layout.counts.palletized > 0 && (
          <ZoneLabel
            position={[0, 5, layout.zones.pallet.centerZ]}
            text={`Palletised · ${layout.counts.palletized.toLocaleString()}`}
          />
        )}
        {showZoneLabels && layout.counts.dunnage > 0 && (
          <ZoneLabel
            position={[0, 4, layout.zones.dunnage.centerZ]}
            text={`Dunnage · ${layout.counts.dunnage.toLocaleString()}`}
          />
        )}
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

function buildLayout(
  warehouse: WarehouseMeta,
  assets: AssetView[],
  selectedId: number | null,
): Layout {
  const areaSqft = warehouse.areaSqft && warehouse.areaSqft > 0 ? warehouse.areaSqft : 10000;
  const depth = Math.sqrt(areaSqft / ASPECT);
  const width = areaSqft / depth;

  const mix = warehouse.storageMix ?? { racked: 1, palletized: 0, dunnage: 0 };
  const capacity = warehouse.capacityCasks ?? assets.length;

  // Fixtures sized to capacity (so the building looks the right size at any occupancy).
  const rackedCapacity = Math.round(capacity * mix.racked);
  const palletizedCapacity = Math.round(capacity * mix.palletized);
  const dunnageCapacity = capacity - rackedCapacity - palletizedCapacity;

  const rackFixtures = Math.ceil(rackedCapacity / (RACK_LEVELS * RACK_SLOTS));
  const palletFixtures = Math.ceil(palletizedCapacity / (PALLET_TIERS * PALLET_PER_TIER));
  const dunnageFixtures = Math.ceil(dunnageCapacity / (DUN_LAYERS * DUN_SLOTS));

  const rackZoneD = depth * mix.racked;
  const palletZoneD = depth * mix.palletized;
  const dunnageZoneD = depth * mix.dunnage;

  const rackZone: Zone = {
    centerX: 0,
    centerZ: -depth / 2 + rackZoneD / 2,
    w: width,
    d: rackZoneD,
  };
  const palletZone: Zone = {
    centerX: 0,
    centerZ: -depth / 2 + rackZoneD + palletZoneD / 2,
    w: width,
    d: palletZoneD,
  };
  const dunnageZone: Zone = {
    centerX: 0,
    centerZ: depth / 2 - dunnageZoneD / 2,
    w: width,
    d: dunnageZoneD,
  };

  const racks = layoutFixtures(rackFixtures, rackZone, RACK_W, RACK_D, 0.4, 4);
  const pallets = layoutFixtures(palletFixtures, palletZone, PALLET_W, PALLET_D, 0.4, 1);
  const dunnage = layoutFixtures(dunnageFixtures, dunnageZone, DUN_W, DUN_D, 0.4, 1.5);

  // Bucket assets by their actual storage_type (now a real field on AssetView).
  // Assets without a storageType fall back to their position in the array
  // mapped by the warehouse mix, so older clients / unpinned casks still place.
  const rackedAssets: AssetView[] = [];
  const palletizedAssets: AssetView[] = [];
  const dunnageAssets: AssetView[] = [];
  const unknown: AssetView[] = [];
  for (const a of assets) {
    switch (a.storageType) {
      case "racked": rackedAssets.push(a); break;
      case "palletized": palletizedAssets.push(a); break;
      case "dunnage": dunnageAssets.push(a); break;
      default: unknown.push(a);
    }
  }
  // Distribute the unknowns proportionally so a partial-rollout API still renders.
  if (unknown.length > 0) {
    const rTake = Math.round(unknown.length * mix.racked);
    const pTake = Math.round(unknown.length * mix.palletized);
    rackedAssets.push(...unknown.slice(0, rTake));
    palletizedAssets.push(...unknown.slice(rTake, rTake + pTake));
    dunnageAssets.push(...unknown.slice(rTake + pTake));
  }

  // Scatter casks within each storage-type bucket so consecutive ids (which
  // share distillery + vintage in the seed) don't end up in adjacent slots —
  // otherwise filtering by distillery shows visible bands. Hash-sort by id is
  // deterministic per asset so the same cask always lands in the same slot
  // (no flicker on re-render, no jumpiness when filters change). The selected
  // cask, if present, is pinned to slot 0 of its bucket so the asset detail
  // view always lands its highlight in the front-bottom-left rack position.
  const arrangeBucket = (bucket: AssetView[]): AssetView[] =>
    pinSelectedFirst(scatterByID(bucket), selectedId);

  const arrangedRacked = arrangeBucket(rackedAssets);
  const arrangedPalletized = arrangeBucket(palletizedAssets);
  const arrangedDunnage = arrangeBucket(dunnageAssets);

  const placements: Placement[] = [];

  // Racked: side-laid, on shelves
  let ri = 0;
  outerRack: for (const [fx, fz] of racks) {
    for (let lvl = 0; lvl < RACK_LEVELS; lvl++) {
      for (let s = 0; s < RACK_SLOTS; s++) {
        const a = arrangedRacked[ri++];
        if (!a) break outerRack;
        const x = fx - ((RACK_SLOTS - 1) * RACK_SLOT_W) / 2 + s * RACK_SLOT_W;
        const y = lvl * RACK_LEVEL_H;
        placements.push({
          asset: a,
          matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, fz), SIDE_QUAT, UNIT_SCALE),
        });
      }
    }
  }

  // Palletized: upright, 2×2 per tier
  let pi = 0;
  outerPallet: for (const [fx, fz] of pallets) {
    for (let tier = 0; tier < PALLET_TIERS; tier++) {
      for (let p = 0; p < PALLET_PER_TIER; p++) {
        const a = arrangedPalletized[pi++];
        if (!a) break outerPallet;
        const dx = (p % 2 === 0 ? -1 : 1) * 0.525;
        const dz = (p < 2 ? -1 : 1) * 0.525;
        const y = tier * PALLET_TIER_H + 0.55;
        placements.push({
          asset: a,
          matrix: new THREE.Matrix4().compose(
            new THREE.Vector3(fx + dx, y, fz + dz),
            ID_QUAT,
            UNIT_SCALE,
          ),
        });
      }
    }
  }

  // Dunnage: side-laid, on runners
  let di = 0;
  outerDun: for (const [fx, fz] of dunnage) {
    for (let lyr = 0; lyr < DUN_LAYERS; lyr++) {
      for (let s = 0; s < DUN_SLOTS; s++) {
        const a = arrangedDunnage[di++];
        if (!a) break outerDun;
        const x = fx - ((DUN_SLOTS - 1) * DUN_SLOT_W) / 2 + s * DUN_SLOT_W;
        const y = lyr * DUN_LAYER_H;
        placements.push({
          asset: a,
          matrix: new THREE.Matrix4().compose(new THREE.Vector3(x, y, fz), SIDE_QUAT, UNIT_SCALE),
        });
      }
    }
  }

  return {
    footprint: { width, depth },
    zones: { rack: rackZone, pallet: palletZone, dunnage: dunnageZone },
    fixturePos: { racks, pallets, dunnage },
    placements,
    counts: {
      racked: Math.min(rackedAssets.length, rackedCapacity),
      palletized: Math.min(palletizedAssets.length, palletizedCapacity),
      dunnage: Math.min(dunnageAssets.length, dunnageCapacity),
    },
  };
}

/** Knuth multiplicative hash. Sequential ids land far apart in the output, so
 *  sorting by this scrambles a sorted-by-id input into a deterministic but
 *  visually-random ordering. */
function hash32(n: number): number {
  return Math.imul(n, 2654435761) >>> 0;
}

/** Stable scatter: same input → same output, different ids → different slots. */
function scatterByID(bucket: AssetView[]): AssetView[] {
  return [...bucket].sort((a, b) => hash32(a.id) - hash32(b.id));
}

/** Move the asset matching `selectedId` to position 0. No-op if not present. */
function pinSelectedFirst(bucket: AssetView[], selectedId: number | null): AssetView[] {
  if (selectedId == null) return bucket;
  const idx = bucket.findIndex((a) => a.id === selectedId);
  if (idx <= 0) return bucket;
  const out = [...bucket];
  const [picked] = out.splice(idx, 1);
  out.unshift(picked);
  return out;
}

function layoutFixtures(
  count: number,
  zone: Zone,
  fixtureW: number,
  fixtureD: number,
  aisleX: number,
  aisleZ: number,
): [number, number][] {
  const strideX = fixtureW + aisleX;
  const strideZ = fixtureD + aisleZ;
  const cols = Math.max(1, Math.floor(zone.w / strideX));
  const rows = Math.ceil(count / cols);
  const positions: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = zone.centerX - ((cols - 1) * strideX) / 2 + c * strideX;
    const z = zone.centerZ - ((rows - 1) * strideZ) / 2 + r * strideZ;
    positions.push([x, z]);
  }
  return positions;
}

interface CaskInstancesProps {
  placements: Placement[];
  colorMode: ColorMode;
  ageRange: AgeRange;
  hoveredId: number | null;
  dimmedIds: Set<number> | null;
  selectedId: number | null;
  onHover: (h: HoverInfo | null) => void;
  onSelect?: (asset: AssetView) => void;
}

function CaskInstances({
  placements,
  colorMode,
  ageRange,
  hoveredId,
  dimmedIds,
  selectedId,
  onHover,
  onSelect,
}: CaskInstancesProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const matrices = useMemo(() => placements.map((p) => p.matrix), [placements]);

  const colors = useMemo(() => {
    const arr = new Float32Array(placements.length * 3);
    const tmp = new THREE.Color();
    for (let i = 0; i < placements.length; i++) {
      const a = placements[i].asset;
      const isSelected = selectedId != null && selectedId === a.id;
      const isHovered = hoveredId != null && hoveredId === a.id;
      const isDimmed =
        (dimmedIds?.has(a.id) ?? false) ||
        (selectedId != null && !isSelected);
      if (isSelected) tmp.set("#ffd166");
      else if (colorMode === "age") tmp.set(colorForAge(a.vintage, ageRange));
      else tmp.set(a.kind === "whisky" ? "#c89b3c" : "#7b3f00");
      if (isHovered && !isSelected) tmp.lerp(new THREE.Color("#ffd166"), 0.55);
      else if (isDimmed && !isHovered) tmp.multiplyScalar(0.2);
      tmp.toArray(arr, i * 3);
    }
    return arr;
  }, [placements, colorMode, ageRange, hoveredId, dimmedIds, selectedId]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = matrices.length;
  }, [matrices]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    let attr = mesh.instanceColor;
    if (!attr || attr.count !== placements.length) {
      attr = new THREE.InstancedBufferAttribute(new Float32Array(colors), 3);
      mesh.instanceColor = attr;
    } else {
      (attr.array as Float32Array).set(colors);
    }
    attr.needsUpdate = true;
  }, [colors, placements.length]);

  if (placements.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, placements.length]}
      onPointerMove={(e) => {
        e.stopPropagation();
        if (e.instanceId == null) return;
        const a = placements[e.instanceId]?.asset;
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
        const a = placements[e.instanceId]?.asset;
        if (a) onSelect?.(a);
      }}
    >
      <cylinderGeometry args={[CASK_RADIUS, CASK_RADIUS, CASK_LENGTH, 12]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

/**
 * Gold downward-pointing arrow with a coordinate label, hovering above the
 * selected cask and bobbing on a sine wave so it catches the eye as the
 * camera orbits. The label shows the cask's actual rack / row / col from
 * AssetView (not the synthetic slot index used to place it visually).
 */
function SelectedMarker({
  placements,
  selectedId,
}: {
  placements: Placement[];
  selectedId: number | null;
}) {
  const groupRef = useRef<THREE.Group>(null);

  const target = useMemo(() => {
    if (selectedId == null) return null;
    const p = placements.find((pp) => pp.asset.id === selectedId);
    if (!p) return null;
    const v = new THREE.Vector3();
    v.setFromMatrixPosition(p.matrix);
    const parts: string[] = [];
    if (p.asset.rack != null) parts.push(`Rack ${p.asset.rack}`);
    if (p.asset.rowIdx != null) parts.push(`Row ${p.asset.rowIdx}`);
    if (p.asset.colIdx != null) parts.push(`Col ${p.asset.colIdx}`);
    return {
      pos: [v.x, v.y, v.z] as [number, number, number],
      label: parts.length > 0 ? parts.join(" · ") : "Selected",
    };
  }, [placements, selectedId]);

  // Hover well above the racks so the orbit camera always sees the marker.
  const HOVER_OFFSET = 14;

  useFrame(({ clock }) => {
    if (!groupRef.current || !target) return;
    const t = clock.getElapsedTime();
    groupRef.current.position.y = target.pos[1] + HOVER_OFFSET + Math.sin(t * 1.6) * 0.7;
  });

  if (!target) return null;
  return (
    <group
      ref={groupRef}
      position={[target.pos[0], target.pos[1] + HOVER_OFFSET, target.pos[2]]}
    >
      {/* Cone tip pointing down at the cask. */}
      <mesh rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[1.4, 3.2, 16]} />
        <meshBasicMaterial color="#ffd166" />
      </mesh>
      <Text
        position={[0, 2.5, 0]}
        fontSize={2.4}
        color="#ffd166"
        anchorX="center"
        anchorY="bottom"
        outlineWidth={0.18}
        outlineColor="#000"
      >
        {target.label}
      </Text>
    </group>
  );
}

function FixtureFurniture({ layout }: { layout: Layout }) {
  const rackPostMatrices = useMemo(() => {
    const arr: THREE.Matrix4[] = [];
    const frameTop = (RACK_LEVELS - 1) * RACK_LEVEL_H + 0.6;
    const frameBottom = -0.6;
    const centerY = (frameTop + frameBottom) / 2;
    for (const [x, z] of layout.fixturePos.racks) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          arr.push(
            new THREE.Matrix4().compose(
              new THREE.Vector3(x + (sx * RACK_W) / 2, centerY, z + (sz * RACK_D) / 2),
              ID_QUAT,
              UNIT_SCALE,
            ),
          );
        }
      }
    }
    return arr;
  }, [layout.fixturePos.racks]);

  const rackShelfMatrices = useMemo(() => {
    const arr: THREE.Matrix4[] = [];
    for (const [x, z] of layout.fixturePos.racks) {
      for (let lvl = 0; lvl < RACK_LEVELS; lvl++) {
        const y = lvl * RACK_LEVEL_H - 0.6;
        arr.push(
          new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), ID_QUAT, UNIT_SCALE),
        );
      }
    }
    return arr;
  }, [layout.fixturePos.racks]);

  const palletBaseMatrices = useMemo(() => {
    const arr: THREE.Matrix4[] = [];
    for (const [x, z] of layout.fixturePos.pallets) {
      for (let t = 0; t <= PALLET_TIERS; t++) {
        const y = t * PALLET_TIER_H - 0.55;
        arr.push(
          new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), ID_QUAT, UNIT_SCALE),
        );
      }
    }
    return arr;
  }, [layout.fixturePos.pallets]);

  const dunnageRunnerMatrices = useMemo(() => {
    const arr: THREE.Matrix4[] = [];
    for (const [x, z] of layout.fixturePos.dunnage) {
      for (let lyr = 0; lyr < DUN_LAYERS; lyr++) {
        for (const zOff of [-0.45, 0.45]) {
          const y = lyr * DUN_LAYER_H - 0.5;
          arr.push(
            new THREE.Matrix4().compose(
              new THREE.Vector3(x, y, z + zOff),
              ID_QUAT,
              UNIT_SCALE,
            ),
          );
        }
      }
    }
    return arr;
  }, [layout.fixturePos.dunnage]);

  return (
    <>
      <BoxInstances
        matrices={rackPostMatrices}
        args={[0.12, (RACK_LEVELS - 1) * RACK_LEVEL_H + 1.2, 0.12]}
        color="#2c2c2c"
      />
      <BoxInstances
        matrices={rackShelfMatrices}
        args={[RACK_W, 0.08, RACK_D - 0.1]}
        color="#5c3a1f"
      />
      <BoxInstances
        matrices={palletBaseMatrices}
        args={[PALLET_W, 0.16, PALLET_D]}
        color="#7a5a35"
      />
      <BoxInstances
        matrices={dunnageRunnerMatrices}
        args={[DUN_W, 0.1, 0.18]}
        color="#4a3220"
      />
    </>
  );
}

function BoxInstances({
  matrices,
  args,
  color,
}: {
  matrices: THREE.Matrix4[];
  args: [number, number, number];
  color: string;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!ref.current) return;
    matrices.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.count = matrices.length;
  }, [matrices]);

  if (matrices.length === 0) return null;

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, matrices.length]}>
      <boxGeometry args={args} />
      <meshBasicMaterial color={color} />
    </instancedMesh>
  );
}

function Floor({ width, depth }: { width: number; depth: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial color="#1f1f1f" />
    </mesh>
  );
}

function ZoneLabel({ position, text }: { position: [number, number, number]; text: string }) {
  return (
    <Text
      position={position}
      fontSize={3}
      color="#ffd166"
      anchorX="center"
      anchorY="middle"
      outlineWidth={0.05}
      outlineColor="#000"
    >
      {text}
    </Text>
  );
}

function OrbitCamera({
  footprint,
  target,
}: {
  footprint: { width: number; depth: number };
  target?: [number, number, number];
}) {
  const cameraRef = useRef<THREE.OrthographicCamera>(null);
  const elapsed = useRef(0);
  // User-driven zoom multiplier on top of the viewport-fit zoom. Held in a
  // ref so wheel events don't cause React re-renders.
  const userZoom = useRef(1);

  // If a target is supplied, orbit on a tight radius around it (e.g. asset
  // detail focusing on one cask). Otherwise circle the whole building.
  const focused = target !== undefined;
  const radius = focused ? 10 : Math.hypot(footprint.width * 0.85, footprint.depth);
  const startAngle = focused ? Math.PI / 4 : Math.atan2(footprint.depth, footprint.width * 0.85);
  const camY = focused ? 5 : footprint.depth * 0.45;
  const tx = target?.[0] ?? 0;
  const ty = target?.[1] ?? 0;
  const tz = target?.[2] ?? 0;

  const { gl } = useThree();

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.9 : 1.1;
      userZoom.current = Math.max(0.3, Math.min(8, userZoom.current * factor));
    };
    const el = gl.domElement;
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [gl]);

  useFrame(({ size }, dt) => {
    elapsed.current += dt;
    const cam = cameraRef.current;
    if (!cam) return;
    const angle = startAngle + elapsed.current * 0.05;
    cam.position.x = tx + Math.cos(angle) * radius;
    cam.position.z = tz + Math.sin(angle) * radius;
    cam.position.y = ty + camY;
    cam.lookAt(tx, ty, tz);
    const fitZoom = focused
      ? Math.min(size.width, size.height) / 14 // tighter close-up
      : Math.min(
          size.width / (footprint.width * 1.25),
          size.height / (footprint.depth * 0.65 + 12),
        );
    const targetZoom = fitZoom * userZoom.current;
    if (Math.abs(cam.zoom - targetZoom) > 0.01) {
      cam.zoom = targetZoom;
      cam.updateProjectionMatrix();
    }
  });

  return (
    <OrthographicCamera
      ref={cameraRef}
      makeDefault
      position={[tx + radius, ty + camY, tz + radius]}
      zoom={1}
      near={-1000}
      far={2000}
    />
  );
}

function StaticCamera({ footprint }: { footprint: { width: number; depth: number } }) {
  const cameraRef = useRef<THREE.OrthographicCamera>(null);
  const startX = footprint.width * 0.85;
  const startZ = footprint.depth * 1.0;
  const camY = footprint.depth * 0.45;

  useEffect(() => {
    cameraRef.current?.lookAt(0, 0, 0);
  }, []);

  useFrame(({ size }) => {
    const cam = cameraRef.current;
    if (!cam) return;
    const targetZoom = Math.min(
      size.width / (footprint.width * 1.25),
      size.height / (footprint.depth * 0.65 + 12),
    );
    if (Math.abs(cam.zoom - targetZoom) > 0.01) {
      cam.zoom = targetZoom;
      cam.updateProjectionMatrix();
    }
  });

  return (
    <OrthographicCamera
      ref={cameraRef}
      makeDefault
      position={[startX, camY, startZ]}
      zoom={1}
      near={-1000}
      far={2000}
    />
  );
}

function computeAgeRange(assets: AssetView[], referenceYear?: number): AgeRange {
  const ref = referenceYear ?? new Date().getFullYear();
  let min = Infinity;
  let max = -Infinity;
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
