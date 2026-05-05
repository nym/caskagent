import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../api/client";

describe("api client", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("listAssets passes tag and warehouse_id params", async () => {
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => [] });
    await api.listAssets({ tag: "export", warehouseId: 7 });
    const url = fetchMock.mock.calls[0][0] as string;
    expect(url).toContain("tag=export");
    expect(url).toContain("warehouse_id=7");
  });

  it("assetBySlug filters listAssets response by slug", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        { id: 1, slug: "a", kind: "whisky" },
        { id: 2, slug: "b", kind: "rum" },
      ],
    });
    const a = await api.assetBySlug("b");
    expect(a?.id).toBe(2);
  });

  it("throws on non-2xx", async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500, statusText: "boom" });
    await expect(api.me()).rejects.toThrow(/500/);
  });

  it("warehouses() returns marketing fields and currentCaskCount", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => [
        {
          id: 1,
          name: "Glenrothes",
          tagline: "Where it all began",
          description: "First warehouse",
          areaSqft: 25000,
          capacityCasks: 8000,
          currentCaskCount: 6400,
          storageTypes: ["Dunnage", "Racking"],
          storageMix: { racked: 0.6, palletized: 0.36, dunnage: 0.04 },
        },
      ],
    });
    const list = await api.warehouses();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/warehouses");
    expect(list[0].name).toBe("Glenrothes");
    expect(list[0].capacityCasks).toBe(8000);
    expect(list[0].currentCaskCount).toBe(6400);
    expect(list[0].storageMix?.racked).toBe(0.6);
  });
});
