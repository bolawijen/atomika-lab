/**
 * Idealized calcium-oxalate monohydrate equilibrium at fixed activity
 * coefficients. Concentrations refer to free Ca2+ and free C2O4(2−), not
 * analytical totals. Complexation, protonation, ionic-strength changes and
 * nucleation kinetics must be modelled separately for physiological prediction.
 *
 * Concentrations are mol/L relative to c° = 1 mol/L; activity coefficients and
 * Ksp are dimensionless and must be supplied for the selected temperature/media.
 */
export interface CalciumOxalateEquilibriumInput {
  calciumConcentration: number;
  oxalateConcentration: number;
  calciumActivityCoefficient: number;
  oxalateActivityCoefficient: number;
  solubilityProduct: number;
}

export interface CalciumOxalateEquilibriumResult {
  ionActivityProduct: number;
  saturationRatio: number;
  precipitatedConcentration: number;
  remainingCalciumConcentration: number;
  remainingOxalateConcentration: number;
}

function requireNonNegative(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be finite and non-negative`);
  }
}

function requirePositive(name: string, value: number): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be finite and positive`);
  }
}

export function calculateCalciumOxalateEquilibrium(
  input: CalciumOxalateEquilibriumInput,
): CalciumOxalateEquilibriumResult {
  requireNonNegative("calciumConcentration", input.calciumConcentration);
  requireNonNegative("oxalateConcentration", input.oxalateConcentration);
  requirePositive("calciumActivityCoefficient", input.calciumActivityCoefficient);
  requirePositive("oxalateActivityCoefficient", input.oxalateActivityCoefficient);
  requirePositive("solubilityProduct", input.solubilityProduct);

  const calcium = input.calciumConcentration;
  const oxalate = input.oxalateConcentration;
  const gammaProduct = input.calciumActivityCoefficient * input.oxalateActivityCoefficient;
  const ionActivityProduct = gammaProduct * calcium * oxalate;
  const saturationRatio = ionActivityProduct / input.solubilityProduct;

  if (ionActivityProduct <= input.solubilityProduct) {
    return {
      ionActivityProduct,
      saturationRatio,
      precipitatedConcentration: 0,
      remainingCalciumConcentration: calcium,
      remainingOxalateConcentration: oxalate,
    };
  }

  const concentrationProductAtEquilibrium = input.solubilityProduct / gammaProduct;
  const root = Math.sqrt(
    (calcium - oxalate) ** 2 + 4 * concentrationProductAtEquilibrium,
  );
  const precipitatedConcentration = Math.max(
    0,
    Math.min(calcium, oxalate, (calcium + oxalate - root) / 2),
  );

  return {
    ionActivityProduct,
    saturationRatio,
    precipitatedConcentration,
    remainingCalciumConcentration: calcium - precipitatedConcentration,
    remainingOxalateConcentration: oxalate - precipitatedConcentration,
  };
}
