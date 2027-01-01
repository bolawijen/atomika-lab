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
  requirePositive("combined activity coefficient", gammaProduct);

  const ionActivityProduct = gammaProduct * calcium * oxalate;
  if (!Number.isFinite(ionActivityProduct)) {
    throw new RangeError("Ion activity product exceeds the finite numeric range");
  }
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
  requirePositive("equilibrium concentration product", concentrationProductAtEquilibrium);
  const concentrationProduct = calcium * oxalate;
  if (!Number.isFinite(concentrationProduct)) {
    throw new RangeError("Concentration product exceeds the finite numeric range");
  }

  const difference = calcium - oxalate;
  const root = Math.hypot(
    difference,
    2 * Math.sqrt(concentrationProductAtEquilibrium),
  );
  requirePositive("equilibrium root", root);

  // Solve the two remaining free-ion concentrations without subtracting
  // nearly equal values when one ion is depleted to a trace concentration.
  const dominantRemaining = (Math.abs(difference) + root) / 2;
  const traceRemaining = concentrationProductAtEquilibrium / dominantRemaining;
  requirePositive("trace-ion equilibrium concentration", traceRemaining);

  const remainingCalciumConcentration = difference >= 0
    ? dominantRemaining
    : traceRemaining;
  const remainingOxalateConcentration = difference >= 0
    ? traceRemaining
    : dominantRemaining;

  // Rationalized smaller root for the precipitated extent.
  const denominator = calcium / 2 + oxalate / 2 + root / 2;
  const precipitatedConcentration = Math.max(
    0,
    Math.min(
      calcium,
      oxalate,
      (concentrationProduct - concentrationProductAtEquilibrium) / denominator,
    ),
  );

  return {
    ionActivityProduct,
    saturationRatio,
    precipitatedConcentration,
    remainingCalciumConcentration,
    remainingOxalateConcentration,
  };
}
