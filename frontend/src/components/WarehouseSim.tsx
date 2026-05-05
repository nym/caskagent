import { OrthographicCamera, Text } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

interface StorageMix {
  racked: number;
  palletized: number;
  dunnage: number;
}

export interface WarehouseData {
  id: number;
  name: string;
  tagline: string;
  description: string;
  areaSqft: number;
  capacityCasks: number;
  currentCaskCount?: number;
  storageTypes: string[];
  storageMix: StorageMix;
}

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

interface Zone {
  centerX: number;
  centerZ: number;
  w: number;
  d: number;
}

function computeFootprint(areaSqft: number) {
  const depth = Math.sqrt(areaSqft / ASPECT);
  const width = areaSqft / depth;
  return { width, depth };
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

export function WarehouseSim({ data }: { data: WarehouseData }) {
  const { width, depth } = computeFootprint(data.areaSqft);

  const rackedCount = Math.round(data.capacityCasks * data.storageMix.racked);
  const palletizedCount = Math.round(data.capacityCasks * data.storageMix.palletized);
  const dunnageCount = data.capacityCasks - rackedCount - palletizedCount;

  const rackFixtures = Math.ceil(rackedCount / (RACK_LEVELS * RACK_SLOTS));
  const palletFixtures = Math.ceil(palletizedCount / (PALLET_TIERS * PALLET_PER_TIER));
  const dunnageFixtures = Math.ceil(dunnageCount / (DUN_LAYERS * DUN_SLOTS));

  const rackZoneD = depth * data.storageMix.racked;
  const palletZoneD = depth * data.storageMix.palletized;
  const dunnageZoneD = depth * data.storageMix.dunnage;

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

  const rackPos = useMemo(
    () => layoutFixtures(rackFixtures, rackZone, RACK_W, RACK_D, 0.4, 4),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rackFixtures, rackZone.centerZ, rackZone.d, rackZone.w],
  );
  const palletPos = useMemo(
    () => layoutFixtures(palletFixtures, palletZone, PALLET_W, PALLET_D, 0.4, 1),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [palletFixtures, palletZone.centerZ, palletZone.d, palletZone.w],
  );
  const dunnagePos = useMemo(
    () => layoutFixtures(dunnageFixtures, dunnageZone, DUN_W, DUN_D, 0.4, 1.5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dunnageFixtures, dunnageZone.centerZ, dunnageZone.d, dunnageZone.w],
  );

  const sideMatrices = useMemo(() => {
    const arr: THREE.Matrix4[] = [];
    const sideQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    const scale = new THREE.Vector3(1, 1, 1);
    let placed = 0;
    outer1: for (const [fx, fz] of rackPos) {
      for (let lvl = 0; lvl < RACK_LEVELS; lvl++) {
        for (let s = 0; s < RACK_SLOTS; s++) {
          if (placed >= rackedCount) break outer1;
          const x = fx - ((RACK_SLOTS - 1) * RACK_SLOT_W) / 2 + s * RACK_SLOT_W;
          const y = lvl * RACK_LEVEL_H;
          arr.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, fz), sideQuat, scale));
          placed++;
        }
      }
    }
    placed = 0;
    outer2: for (const [fx, fz] of dunnagePos) {
      for (let lyr = 0; lyr < DUN_LAYERS; lyr++) {
        for (let s = 0; s < DUN_SLOTS; s++) {
          if (placed >= dunnageCount) break outer2;
          const x = fx - ((DUN_SLOTS - 1) * DUN_SLOT_W) / 2 + s * DUN_SLOT_W;
          const y = lyr * DUN_LAYER_H;
          arr.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, fz), sideQuat, scale));
          placed++;
        }
      }
    }
    return arr;
  }, [rackPos, dunnagePos, rackedCount, dunnageCount]);

  const rackPostMatrices = useMemo(() => {
    const arr: THREE.Matrix4[] = [];
    const idQuat = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);
    const frameTop = (RACK_LEVELS - 1) * RACK_LEVEL_H + 0.6;
    const frameBottom = -0.6;
    const centerY = (frameTop + frameBottom) / 2;
    for (const [x, z] of rackPos) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const px = x + (sx * RACK_W) / 2;
          const pz = z + (sz * RACK_D) / 2;
          arr.push(new THREE.Matrix4().compose(new THREE.Vector3(px, centerY, pz), idQuat, scale));
        }
      }
    }
    return arr;
  }, [rackPos]);

  const rackShelfMatrices = useMemo(() => {
    const arr: THREE.Matrix4[] = [];
    const idQuat = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);
    for (const [x, z] of rackPos) {
      for (let lvl = 0; lvl < RACK_LEVELS; lvl++) {
        const y = lvl * RACK_LEVEL_H - 0.6;
        arr.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), idQuat, scale));
      }
    }
    return arr;
  }, [rackPos]);

  const palletBaseMatrices = useMemo(() => {
    const arr: THREE.Matrix4[] = [];
    const idQuat = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);
    for (const [x, z] of palletPos) {
      for (let t = 0; t <= PALLET_TIERS; t++) {
        const y = t * PALLET_TIER_H - 0.55;
        arr.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), idQuat, scale));
      }
    }
    return arr;
  }, [palletPos]);

  const dunnageRunnerMatrices = useMemo(() => {
    const arr: THREE.Matrix4[] = [];
    const idQuat = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);
    for (const [x, z] of dunnagePos) {
      for (let lyr = 0; lyr < DUN_LAYERS; lyr++) {
        for (const zOff of [-0.45, 0.45]) {
          const y = lyr * DUN_LAYER_H - 0.5;
          arr.push(
            new THREE.Matrix4().compose(new THREE.Vector3(x, y, z + zOff), idQuat, scale),
          );
        }
      }
    }
    return arr;
  }, [dunnagePos]);

  const upMatrices = useMemo(() => {
    const arr: THREE.Matrix4[] = [];
    const idQuat = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);
    let placed = 0;
    outer: for (const [fx, fz] of palletPos) {
      for (let tier = 0; tier < PALLET_TIERS; tier++) {
        for (let i = 0; i < PALLET_PER_TIER; i++) {
          if (placed >= palletizedCount) break outer;
          const dx = (i % 2 === 0 ? -1 : 1) * 0.525;
          const dz = (i < 2 ? -1 : 1) * 0.525;
          const y = tier * PALLET_TIER_H + 0.55;
          arr.push(
            new THREE.Matrix4().compose(new THREE.Vector3(fx + dx, y, fz + dz), idQuat, scale),
          );
          placed++;
        }
      }
    }
    return arr;
  }, [palletPos, palletizedCount]);

  return (
    <div className="warehouse-sim">
      <header className="warehouse-header">
        <h1>
          {data.name}: {data.tagline}
        </h1>
        <p>{data.description}</p>
        <ul className="warehouse-stats">
          <li>
            <strong>Area</strong> {data.areaSqft.toLocaleString()} ft²
          </li>
          <li>
            <strong>Capacity</strong> {data.capacityCasks.toLocaleString()} casks
            {data.currentCaskCount !== undefined && data.capacityCasks > 0 && (
              <>
                {" — "}
                {data.currentCaskCount.toLocaleString()} in custody (
                {Math.round((data.currentCaskCount / data.capacityCasks) * 100)}%)
              </>
            )}
          </li>
          <li>
            <strong>Storage</strong> {data.storageTypes.join(", ")}
          </li>
          <li>
            <strong>Mix</strong> Racked {Math.round(data.storageMix.racked * 100)}% (
            {rackedCount.toLocaleString()}), Palletised{" "}
            {Math.round(data.storageMix.palletized * 100)}% ({palletizedCount.toLocaleString()}),
            Dunnage {Math.round(data.storageMix.dunnage * 100)}% ({dunnageCount.toLocaleString()})
          </li>
        </ul>
      </header>
      <div className="warehouse-canvas">
        <Canvas orthographic>
          <AdaptiveCamera width={width} depth={depth} />
          <ambientLight intensity={0.95} />
          <Floor width={width} depth={depth} />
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
          <CaskInstances matrices={sideMatrices} color="#c89b3c" />
          <CaskInstances matrices={upMatrices} color="#d4a93c" />
          {rackedCount > 0 && (
            <ZoneLabel
              position={[0, 9, rackZone.centerZ]}
              text={`Racked · ${rackedCount.toLocaleString()}`}
            />
          )}
          {palletizedCount > 0 && (
            <ZoneLabel
              position={[0, 5, palletZone.centerZ]}
              text={`Palletised · ${palletizedCount.toLocaleString()}`}
            />
          )}
          {dunnageCount > 0 && (
            <ZoneLabel
              position={[0, 4, dunnageZone.centerZ]}
              text={`Dunnage · ${dunnageCount.toLocaleString()}`}
            />
          )}
        </Canvas>
      </div>
    </div>
  );
}

/**
 * Drone-orbit camera: orthographic camera that slowly circles the warehouse
 * around its vertical (Y) axis while always looking at the centre. One
 * full revolution takes ~2 minutes.
 */
function AdaptiveCamera({ width, depth }: { width: number; depth: number }) {
  const { size, camera } = useThree();
  const zoom = Math.min(size.width / (width * 1.25), size.height / (depth * 0.65 + 12));

  // Compute the orbit radius and starting angle from the original camera
  // pose so the orbit begins from the same vantage as before.
  const startX = width * 0.85;
  const startZ = depth * 1.0;
  const radius = Math.sqrt(startX * startX + startZ * startZ);
  const startAngle = Math.atan2(startZ, startX);
  const camY = depth * 0.45;
  const elapsed = useRef(0);

  useEffect(() => {
    if (camera instanceof THREE.OrthographicCamera) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
  }, [camera, zoom]);

  useFrame((_, dt) => {
    elapsed.current += dt;
    const angle = startAngle + elapsed.current * 0.05; // ~2 min/rev
    camera.position.x = Math.cos(angle) * radius;
    camera.position.z = Math.sin(angle) * radius;
    camera.position.y = camY;
    camera.lookAt(0, 0, 0);
  });

  return (
    <OrthographicCamera
      makeDefault
      position={[startX, camY, startZ]}
      zoom={zoom}
    />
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

function Floor({ width, depth }: { width: number; depth: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial color="#1f1f1f" />
    </mesh>
  );
}

function CaskInstances({ matrices, color }: { matrices: THREE.Matrix4[]; color: string }) {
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
      <cylinderGeometry args={[CASK_RADIUS, CASK_RADIUS, CASK_LENGTH, 12]} />
      <meshBasicMaterial color={color} />
    </instancedMesh>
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
