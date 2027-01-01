import {
  CalciumIon, CalciumOxalateMonohydrate, Environment, HydrogenPeroxide,
  MolecularOxygen, Proton, Water, ChemicalMixture, PHYSIOLOGICAL_CONDITIONS,
  calculateCalciumOxalateEquilibrium,
} from "@atomika-lab/core";
import {
  Alanine, CalciumOxalateMonohydrateFormation, Glycine, Glycolate,
  GlycolateOxidationByHAO1, Glyoxylate, GlyoxylateDismutationByLDH,
  GlyoxylateHydrate, GlyoxylateHydration, GlyoxylateReductionByGRHPR,
  GlyoxylateTransaminationByAGXT, GlyoxylicAcid, GlyoxylicAcidDissociation,
  NADPH, NADPPlus, Oxalate, Pyruvate,
} from "@atomika-lab/biochem";

/**
 * Assemble and validate the reaction graph. This is intentionally not a
 * clinical calculator: exposure, tissue transport, reaction extents, enzyme
 * kinetics, activity coefficients and Ksp must be measured/modelled inputs.
 */
export function createGlyoxylicAcidReactionNetwork() {
  const species = {
    glyoxylicAcid: new GlyoxylicAcid(),
    glyoxylate: new Glyoxylate(),
    glyoxylateHydrate: new GlyoxylateHydrate(),
    glycolate: new Glycolate(),
    oxalate: new Oxalate(),
    alanine: new Alanine(),
    glycine: new Glycine(),
    pyruvate: new Pyruvate(),
    nadph: new NADPH(),
    nadp: new NADPPlus(),
    oxygen: new MolecularOxygen(),
    peroxide: new HydrogenPeroxide(),
    proton: new Proton(),
    water: new Water(),
    calcium: new CalciumIon(),
    calciumOxalate: new CalciumOxalateMonohydrate(),
  };

  const reactions = [
    new GlyoxylicAcidDissociation(
      species.glyoxylicAcid, species.glyoxylate, species.proton,
    ),
    new GlyoxylateHydration(
      species.glyoxylate, species.water, species.glyoxylateHydrate,
    ),
    new GlycolateOxidationByHAO1(
      species.glycolate, species.oxygen, species.glyoxylate, species.peroxide,
    ),
    new GlyoxylateTransaminationByAGXT(
      species.glyoxylate, species.alanine, species.glycine, species.pyruvate,
    ),
    new GlyoxylateReductionByGRHPR(
      species.glyoxylate, species.nadph, species.proton, species.glycolate, species.nadp,
    ),
    new GlyoxylateDismutationByLDH(
      species.glyoxylateHydrate, species.glyoxylate,
      species.glycolate, species.oxalate, species.proton,
    ),
    new CalciumOxalateMonohydrateFormation(
      species.calcium, species.oxalate, species.water, species.calciumOxalate,
    ),
  ];

  for (const reaction of reactions) reaction.assertBalanced();
  return { species, reactions };
}

/** Creates an exposure inventory from an externally estimated absorbed amount. */
export function createAbsorbedExposure(
  glyoxylicAcid: GlyoxylicAcid,
  absorbedGlyoxylicAcidInMoles: number,
): ChemicalMixture {
  if (!Number.isFinite(absorbedGlyoxylicAcidInMoles) || absorbedGlyoxylicAcidInMoles < 0) {
    throw new RangeError("Absorbed exposure must be a finite, non-negative amount in moles");
  }
  const mixture = new ChemicalMixture();
  mixture.add(glyoxylicAcid, absorbedGlyoxylicAcidInMoles);
  return mixture;
}

/** Advance all current species by one physical environment tick. */
export function tickExposure(mixture: ChemicalMixture, environment: Environment): void {
  mixture.tick(environment);
}

/**
 * Predict precipitation only after the caller supplies free-ion concentrations
 * and measured thermodynamic parameters for that specific medium.
 */
export function estimateCalciumOxalateSaturation(input: {
  calciumConcentration: number;
  oxalateConcentration: number;
  calciumActivityCoefficient: number;
  oxalateActivityCoefficient: number;
  measuredSolubilityProduct: number;
}) {
  return calculateCalciumOxalateEquilibrium({
    calciumConcentration: input.calciumConcentration,
    oxalateConcentration: input.oxalateConcentration,
    calciumActivityCoefficient: input.calciumActivityCoefficient,
    oxalateActivityCoefficient: input.oxalateActivityCoefficient,
    solubilityProduct: input.measuredSolubilityProduct,
  });
}

const { reactions } = createGlyoxylicAcidReactionNetwork();
for (const reaction of reactions) console.log(reaction.toString());
console.log("Supply measured exposure, enzyme kinetics, thermodynamic activities and Ksp to run a quantitative scenario.");
console.log(`Environment reference: ${PHYSIOLOGICAL_CONDITIONS.temperatureC} °C, pH ${PHYSIOLOGICAL_CONDITIONS.pH}`);
