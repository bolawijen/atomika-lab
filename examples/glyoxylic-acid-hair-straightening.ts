import { calculateCalciumOxalateEquilibrium } from "@atomika-lab/core";
import { GlyoxylateMetabolism } from "@atomika-lab/biochem";

// Illustrative capacities for one model step; these are not clinical enzyme rates.
const metabolism = new GlyoxylateMetabolism({
  glycolateOxidase: 1.5e-6,
  alanineGlyoxylateAminotransferase: 2.5e-6,
  glyoxylateReductase: 0.8e-6,
  lactateDehydrogenase: 6e-6,
});

// This is the amount already absorbed and delivered to the modeled glyoxylate pool.
// Dermal absorption and hair-iron temperature are separate exposure-model inputs.
const exposure = {
  glycolate: 0.5e-6,
  exogenousGlyoxylate: 8e-6,
  alanine: 2.5e-6,
  pyridoxalPhosphateAvailability: 0.8,
  nad: 0.9,
  nadh: 0.1,
  nadphAvailability: 1,
  oxygenAvailability: 1,
};

const baseline = metabolism.metabolize(exposure);
const lowPlp = metabolism.metabolize({
  ...exposure,
  pyridoxalPhosphateAvailability: 0.2,
});
const agxtDeficient = new GlyoxylateMetabolism({
  glycolateOxidase: 1.5e-6,
  alanineGlyoxylateAminotransferase: 0,
  glyoxylateReductase: 0.8e-6,
  lactateDehydrogenase: 6e-6,
}).metabolize(exposure);

console.log("--- Glyoxylic-acid hair-straightening use case ---");
console.log(`Baseline oxalate produced: ${baseline.oxalateProduced.toExponential(3)} mol`);
console.log(`Low PLP oxalate produced: ${lowPlp.oxalateProduced.toExponential(3)} mol`);
console.log(`AGXT-deficient oxalate produced: ${agxtDeficient.oxalateProduced.toExponential(3)} mol`);
console.log(`Baseline glycine produced by AGXT: ${baseline.glycineProduced.toExponential(3)} mol`);

// Separate kidney-fluid model: the example assumes all produced oxalate reaches
// 0.5 L of urine during this interval. Replace these illustrative inputs with
// measured/modelled urinary concentrations and a temperature-specific Ksp.
const urinaryOxalateConcentration = baseline.oxalateProduced / 0.5;
const calciumOxalate = calculateCalciumOxalateEquilibrium({
  calciumConcentration: 1e-3,
  oxalateConcentration: urinaryOxalateConcentration,
  solubilityProduct: 2e-9,
});

console.log(`Calcium oxalate saturation ratio: ${calciumOxalate.saturationRatio.toFixed(2)}`);
console.log(`Idealized precipitate concentration: ${calciumOxalate.precipitatedConcentration.toExponential(3)} mol/L`);
