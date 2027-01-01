import { describe, expect, test } from "bun:test";
import { calculateCalciumOxalateEquilibrium } from "./CalciumOxalateEquilibrium";

describe("calcium oxalate equilibrium", () => {
  test("does not precipitate below the solubility product", () => {
    const result = calculateCalciumOxalateEquilibrium({
      calciumConcentration: 1e-5,
      oxalateConcentration: 1e-5,
      solubilityProduct: 2e-9,
    });

    expect(result.saturationRatio).toBeLessThan(1);
    expect(result.precipitatedConcentration).toBe(0);
  });

  test("reduces free calcium and oxalate to saturation when supersaturated", () => {
    const result = calculateCalciumOxalateEquilibrium({
      calciumConcentration: 1e-3,
      oxalateConcentration: 1e-4,
      solubilityProduct: 2e-9,
    });

    expect(result.saturationRatio).toBeGreaterThan(1);
    expect(result.precipitatedConcentration).toBeGreaterThan(0);
    expect(
      result.remainingCalciumConcentration * result.remainingOxalateConcentration,
    ).toBeCloseTo(2e-9, 10);
  });

  test("requires a positive solubility product", () => {
    expect(() => calculateCalciumOxalateEquilibrium({
      calciumConcentration: 1e-3,
      oxalateConcentration: 1e-4,
      solubilityProduct: 0,
    })).toThrow(RangeError);
  });
});
