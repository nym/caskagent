import { test, expect, type Page, type Locator } from "@playwright/test";

/**
 * End-to-end tour of every top-level nav destination. The test drives each
 * page like a demo: visit, assert the page rendered, then exercise the
 * filtering / sorting controls on that page so a watcher can see the feature
 * in action. The recorded video doubles as a feature walkthrough.
 *
 * Assumptions (shared with the rest of the e2e suite):
 *   - Backend on :8080 with seed data loaded (`just serve` + `just seed`)
 *   - Vite is started by Playwright's webServer block
 */

const NAV_LABELS = ["caskagent", "Portfolio", "Collection", "My shelf", "Warehouses"];

/** Pick the first option whose value differs from `skip`. Used to choose a
 *  concrete filter value when we don't know the seed data ahead of time. */
async function firstNonSkipValue(select: Locator, skip = "all"): Promise<string | null> {
  const values = await select.locator("option").evaluateAll((opts) =>
    opts.map((o) => (o as HTMLOptionElement).value),
  );
  return values.find((v) => v && v !== skip) ?? null;
}

/** Resolve a top-level nav link by visible text. */
function navLink(page: Page, label: string): Locator {
  return page.locator("nav.top a", { hasText: new RegExp(`^${label}$`) });
}

test.describe("top-level tour", () => {
  test("walks every nav tab and exercises page-level filters", async ({ page }) => {
    test.setTimeout(90_000);

    // ---------------------------------------------------------------------
    // 1. Home
    // ---------------------------------------------------------------------
    await page.goto("/");
    for (const label of NAV_LABELS) {
      await expect(navLink(page, label)).toBeVisible();
    }
    // R3F scene should mount.
    await expect(page.locator("canvas").first()).toBeVisible({ timeout: 15_000 });

    // Demo the welcome-card hover affordance, then click one to navigate.
    const portfolioCard = page.locator(".welcome-card", { hasText: "Portfolio" });
    await portfolioCard.hover();
    await expect(portfolioCard).toHaveCSS("border-color", "rgb(124, 19, 16)");
    await portfolioCard.click();

    // ---------------------------------------------------------------------
    // 2. Portfolio — Year / Region / Origin selects, sortable holdings table
    // ---------------------------------------------------------------------
    await expect(page).toHaveURL(/\/portfolio$/);
    await expect(page.getByRole("heading", { name: /^Holdings/ })).toBeVisible({
      timeout: 15_000,
    });

    const holdingsHeading = page.getByRole("heading", { name: /^Holdings/ });
    const baselineHoldings = (await holdingsHeading.innerText()).match(/\((\d+)\)/)?.[1];

    const regionSelect = page.locator('.portfolio-filters label:has-text("Region") select');
    const originSelect = page.locator('.portfolio-filters label:has-text("Origin") select');

    const regionPick = await firstNonSkipValue(regionSelect);
    if (regionPick) {
      await regionSelect.selectOption(regionPick);
      // The holdings count or chart legend should reflect the filter; allow
      // either an unchanged count (a region that owns every cask) or a change.
      await expect(holdingsHeading).toBeVisible();
    }

    const originPick = await firstNonSkipValue(originSelect);
    if (originPick) {
      await originSelect.selectOption(originPick);
      await expect(holdingsHeading).toBeVisible();
    }

    // Sort holdings by CAGR (default order is "now" desc).
    const cagrHeader = page.locator(".portfolio-table thead th", { hasText: "CAGR" });
    await cagrHeader.click();
    await expect(cagrHeader).toHaveClass(/sorted/);

    // Clear filters and confirm the Clear button disables itself.
    const portfolioClear = page.locator(".portfolio-filters .filter-clear");
    await portfolioClear.click();
    await expect(portfolioClear).toBeDisabled();
    if (baselineHoldings) {
      await expect(holdingsHeading).toContainText(`(${baselineHoldings})`);
    }

    // ---------------------------------------------------------------------
    // 3. Collection — magazine masthead + sortable Full Cellar table
    // ---------------------------------------------------------------------
    await navLink(page, "Collection").click();
    await expect(page).toHaveURL(/\/collection$/);
    await expect(page.locator(".mag-masthead")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".mag-top3-grid li")).toHaveCount(3);

    // Click a sortable column on the Full Cellar table to demo the sort UI.
    const cellarTable = page.locator(".mag-table-section table");
    await expect(cellarTable).toBeVisible();
    const firstSortable = cellarTable.locator("thead th.sortable").first();
    await firstSortable.click();
    await expect(firstSortable).toHaveClass(/sorted/);

    // ---------------------------------------------------------------------
    // 4. My shelf — TrophyShelf with Age / Value / Size selects + multi-chip
    // ---------------------------------------------------------------------
    await navLink(page, "My shelf").click();
    await expect(page).toHaveURL(/\/me$/);
    await expect(page.locator(".trophy-shelf")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".shelf-filter-bar")).toBeVisible();

    const shelfResult = page.locator(".shelf-filter-bar .filter-result");
    const baselineShelf = (await shelfResult.innerText()).trim();

    // Apply an Age bucket (skip the default "any"-style first entry).
    const ageSelect = page.locator('.shelf-filter-bar label:has-text("Age") select');
    const agePick = await firstNonSkipValue(ageSelect, "any");
    if (agePick) {
      await ageSelect.selectOption(agePick);
      // Filter result string should change (either match-count format or value).
      await expect(shelfResult).not.toHaveText(baselineShelf);
    }

    // Apply a Value bucket on top.
    const valueSelect = page.locator('.shelf-filter-bar label:has-text("Value") select');
    const valuePick = await firstNonSkipValue(valueSelect, "any");
    if (valuePick) {
      await valueSelect.selectOption(valuePick);
    }

    // Clear shelf filters.
    const shelfClear = page.locator(".shelf-filter-bar .filter-clear");
    await shelfClear.click();
    await expect(shelfClear).toBeDisabled();
    await expect(shelfResult).toHaveText(baselineShelf);

    // ---------------------------------------------------------------------
    // 5. Warehouses — sortable estate list
    // ---------------------------------------------------------------------
    await navLink(page, "Warehouses").click();
    await expect(page).toHaveURL(/\/warehouses$/);
    await expect(page.getByRole("heading", { name: "Warehouses" })).toBeVisible();

    // Sort by Occupancy (numeric, desc on first click per the page logic).
    const occupancyHeader = page.locator(".warehouses-table thead th", {
      hasText: "Occupancy",
    });
    await occupancyHeader.click();
    await expect(occupancyHeader).toHaveClass(/sorted/);

    // Drill into the first warehouse to demo the per-warehouse filter bar.
    const firstWarehouseLink = page.locator(".warehouses-table tbody td.name a").first();
    const firstWarehouseName = await firstWarehouseLink.innerText();
    await firstWarehouseLink.click();
    await expect(page).toHaveURL(/\/warehouses\/\d+$/);
    await expect(page.getByRole("heading", { name: firstWarehouseName })).toBeVisible({
      timeout: 15_000,
    });

    // ---------------------------------------------------------------------
    // 5b. Warehouse detail — debounced text + select filters, 3D toggle
    // ---------------------------------------------------------------------
    const filterBar = page.locator(".filter-bar");
    await expect(filterBar).toBeVisible();

    // Pagination status before filtering — used to confirm the dataset shrinks.
    const paginationStatus = page.locator(".pagination-status");
    await expect(paginationStatus).toBeVisible({ timeout: 15_000 });
    const baselinePagination = (await paginationStatus.innerText()).trim();

    // Apply Kind = whisky and wait for the request to settle.
    const kindSelect = filterBar.locator('label:has-text("Kind") select');
    await kindSelect.selectOption("whisky");

    // The result chip appears once the count endpoint resolves.
    const filterChip = filterBar.locator(".filter-result");
    await expect(filterChip).toBeVisible({ timeout: 10_000 });
    await expect(filterChip).toContainText(/match/i);
    // Pagination status should now mark the filtered view.
    await expect(paginationStatus).toContainText("(filtered)", { timeout: 10_000 });

    // Clear and confirm we returned to the unfiltered view.
    const warehouseClear = filterBar.locator(".filter-clear");
    await warehouseClear.click();
    await expect(warehouseClear).toBeDisabled();
    await expect(paginationStatus).not.toContainText("(filtered)");
    await expect(paginationStatus).toHaveText(baselinePagination, { timeout: 10_000 });

    // Toggle into the 3D layout and back so the demo shows both views.
    await page.getByRole("button", { name: /View 3D layout/ }).click();
    await expect(page.locator(".scene-controls-bar")).toBeVisible();
    // Switch the colour-by mode while in the scene to demo the picker.
    await page
      .locator('.scene-controls-bar label:has-text("Colour by") select')
      .selectOption("age");
    await expect(page.locator("canvas").first()).toBeVisible();

    await page.getByRole("button", { name: /View inventory table/ }).click();
    await expect(filterBar).toBeVisible();

    // ---------------------------------------------------------------------
    // 6. Back to home via the brand link
    // ---------------------------------------------------------------------
    await navLink(page, "caskagent").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator(".welcome-grid")).toBeVisible();
  });
});
