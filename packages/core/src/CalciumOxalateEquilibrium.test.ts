import { describe, expect, test } from "bun:test";
import { calculateCalciumOxalateEquilibrium } from "./CalciumOxalateEquilibrium";

describe("calcium oxalate activity equilibrium", () => {
  test("does not precipitate below the supplied activity product", () => {
    const result = calculateCalciumOxalateEquilibrium({
      calciumConcentration: 1e-5,
      oxalateConcentration: 1e-5,
      calciumActivityCoefficient: 1,
      oxalateActivityCoefficient: 1,
      solubilityProduct: 2e-9,
    });
    expect(result.saturationRatio).toBeLessThan(1);
    expect(result.precipitatedConcentration).toBe(0);
  });

  test("returns saturation for constant supplied activity coefficients", () => {
    const result = calculateCalciumOxalateEquilibrium({
      calciumConcentration: 1e-3,
      oxalateConcentration: 1e-4,
      calciumActivityCoefficient: 0.5,
      oxalateActivityCoefficient: 0.8,
      solubilityProduct: 2e-9,
    });
    expect(result.saturationRatio).toBeGreaterThan(1);
    expect(result.precipitatedConcentration).toBeGreaterThan(0);
    expect(
      result.remainingCalciumConcentration
        * result.remainingOxalateConcentration * 0.5 * 0.8,
    ).toBeCloseTo(2e-9, 10);
  });

  test("retains trace-ion precipitation and final saturation at highly asymmetric concentrations", () => {
    const result = calculateCalciumOxalateEquilibrium({
      calciumConcentration: 1,
      oxalateConcentration: 1e-17,
      calciumActivityCoefficient: 1,
      oxalateActivityCoefficient: 1,
      solubilityProduct: 1e-37,
    });

    expect(result.saturationRatio).toBeGreaterThan(1);
    expect(result.precipitatedConcentration / 1e-17).toBeCloseTo(1, 12);
    expect(result.remainingOxalateConcentration / 1e-37).toBeCloseTo(1, 12);
    expect(
      result.remainingCalciumConcentration * result.remainingOxalateConcentration,
    ).toBeCloseTo(1e-37, 49);
  });
});
