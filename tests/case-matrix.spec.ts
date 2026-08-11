import { expect, test } from "@playwright/test";

test.setTimeout(90_000);

test("all 12 curated cases produce deterministic plans, routes, checks, and exports", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "The engine matrix only needs one browser runtime.");
  await page.goto("/");

  const results = await page.evaluate(async () => {
    const [{ generateDesign }, { demoCases }, exporter] = await Promise.all([
      import(/* @vite-ignore */ "/src/engine/generate.ts"),
      import(/* @vite-ignore */ "/src/data/caseRegistry.ts"),
      import(/* @vite-ignore */ "/src/engine/exporter.ts"),
    ]);

    return demoCases.map((demoCase) => {
      const prompt = demoCase.promptEn ?? demoCase.prompt;
      const design = generateDesign(prompt, "en");
      const report = JSON.parse(exporter.buildReportJson(design));
      const easyEda = exporter.buildEasyEdaProjectJson(design);
      const bomRows = exporter.buildBomCsv(design).split("\n");

      return {
        expectedId: demoCase.id,
        expectedModules: demoCase.preferredModules,
        id: design.id,
        title: design.title,
        moduleIds: design.selectedModules.map(({ module }) => module.id),
        placementIds: design.placements.map((placement) => placement.moduleId),
        placementRoles: design.placements.map((placement) => placement.role),
        trackCount: design.tracks.length,
        malformedTrackCount: design.tracks.filter((track) => track.points.length < 2).length,
        reportCount: design.report.erc.length + design.report.drc.length + design.report.dfm.length,
        summaryCount: design.report.summary.pass + design.report.summary.warn + design.report.summary.fail,
        failCount: design.report.summary.fail,
        intentFailCodes: design.report.erc.filter((item) => item.level === "fail").map((item) => item.code),
        mechanicalClearMessage: design.report.drc.find((item) => item.code === "DRC-MECH-CLEAR")?.message ?? "",
        reportTitle: report.title,
        easyEdaModuleCount: easyEda.modules.length,
        easyEdaTrackCount: easyEda.tracks.length,
        bomRows: bomRows.length,
      };
    });
  });

  expect(results).toHaveLength(12);
  for (const result of results) {
    expect(result.id).toBe(result.expectedId);
    expect(result.title).toBeTruthy();
    expect(result.moduleIds).toEqual(result.expectedModules);
    expect(new Set(result.placementIds).size).toBe(result.moduleIds.length);
    expect(result.placementIds.sort()).toEqual([...result.moduleIds].sort());
    expect(result.placementRoles.some((role) => /[\u3400-\u9fff]/u.test(role))).toBe(false);
    expect(result.trackCount).toBeGreaterThan(0);
    expect(result.malformedTrackCount).toBe(0);
    expect(result.summaryCount).toBe(result.reportCount);
    expect(result.intentFailCodes).toEqual([]);
    expect(result.reportTitle).toBe(result.title);
    expect(result.easyEdaModuleCount).toBe(result.moduleIds.length);
    expect(result.easyEdaTrackCount).toBe(result.trackCount);
    expect(result.bomRows).toBe(result.moduleIds.length + 1);
  }

  const defaultCase = results.find((result) => result.id === "long-range-env-node");
  expect(defaultCase?.failCount).toBe(0);
  expect(defaultCase?.mechanicalClearMessage).toContain("2.0 mm");
});
