import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { TrophyShelf } from "../components/TrophyShelf";
import type { AssetView } from "../api/types";

// R3F's Canvas relies on WebGL which isn't available in JSDOM.
// Stub it so non-3D rendering can be verified.
vi.mock("@react-three/fiber", () => ({
  Canvas: ({ children: _children }: { children: React.ReactNode }) => (
    <div data-testid="canvas-stub" />
  ),
  useFrame: () => undefined,
}));
vi.mock("@react-three/drei", () => ({
  OrthographicCamera: () => null,
  Text: () => null,
}));

const sample: AssetView[] = [
  {
    id: 1, ownerId: 1, assetTypeId: 10, kind: "whisky", slug: "a", title: "Macallan A",
    poetry: null, photoUrl: null, isPublic: true, tags: [], documents: [],
    warehouseId: null, rack: null, rowIdx: null, colIdx: null, storageType: null,
    distillery: null, customer: null, vintage: null, fillAbv: null, originalVolumeLitres: null,
  },
  {
    id: 2, ownerId: 1, assetTypeId: 11, kind: "rum", slug: "b", title: "Appleton B",
    poetry: null, photoUrl: null, isPublic: false, tags: [], documents: [],
    warehouseId: null, rack: null, rowIdx: null, colIdx: null, storageType: null,
    distillery: null, customer: null, vintage: null, fillAbv: null, originalVolumeLitres: null,
  },
];

describe("TrophyShelf", () => {
  it("renders every owned cask in the roster", () => {
    render(
      <MemoryRouter>
        <TrophyShelf assets={sample} />
      </MemoryRouter>,
    );
    expect(screen.getByText("Macallan A")).toBeInTheDocument();
    expect(screen.getByText("Appleton B")).toBeInTheDocument();
  });
});
