/**
 * Ideal 1:1 equilibrium model for calcium oxalate precipitation.
 *
 * Concentrations are mol/L and Ksp is (mol/L)^2. Activity corrections,
 * urine complexation, pH, citrate and nucleation kinetics are not represented.
 */
export interface CalciumOxalateEquilibriumInput {
  calciumConcentration: number;
  oxalateConcentration: number;
  solubilityProduct: number;
}

export interface CalciumOxalateEquilibriumResult {
  ionicProduct: number;
  saturationRatio: number;
  precipitatedConcentration: number;
  remainingCalciumConcentration: number;
  remainingOxalateConcentration: number;
}

function requireNonNegative(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite, non-negative value`);
  }
}

export function calculateCalciumOxalateEquilibrium(
  input: CalciumOxalateEquilibriumInput,
): CalciumOxalateEquilibriumResult {
  requireNonNegative("calciumConcentration", input.calciumConcentration);
  requireNonNegative("oxalateConcentration", input.oxalateConcentration);
  if (!Number.isFinite(input.solubilityProduct) || input.solubilityProduct <= 0) {
    throw new RangeError("solubilityProduct must be a finite, positive value");
  }

  const calcium = input.calciumConcentration;
  const oxalate = input.oxalateConcentration;
  const ionicProduct = calcium * oxalate;
  const saturationRatio = ionicProduct / input.solubilityProduct;

  if (ionicProduct <= input.solubilityProduct) {
    return {
      ionicProduct,
      saturationRatio,
      precipitatedConcentration: 0,
      remainingCalciumConcentration: calcium,
      remainingOxalateConcentration: oxalate,
    };
  }

  const root = Math.sqrt((calcium - oxalate) ** 2 + 4 * input.solubilityProduct);
  const precipitatedConcentration = 2 * (ionicProduct - input.solubilityProduct)
    / (calcium + oxalate + root);

  return {
    ionicProduct,
    saturationRatio,
    precipitatedConcentration,
    remainingCalciumConcentration: calcium - precipitatedConcentration,
    remainingOxalateConcentration: oxalate - precipitatedConcentration,
  };
}
