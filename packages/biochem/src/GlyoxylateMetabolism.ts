/**
 * One-step flux model for the major human glyoxylate pathways.
 *
 * Amounts and enzyme capacities are in mol; capacities apply to one model step.
 * This is a pathway model, not a calibrated pharmacokinetic or clinical model.
 */
export interface GlyoxylateEnzymeCapacities {
  /** HAO1: peroxisomal glycolate oxidase. */
  glycolateOxidase: number;
  /** AGXT: alanine:glyoxylate aminotransferase. */
  alanineGlyoxylateAminotransferase: number;
  /** GRHPR: glyoxylate reductase/hydroxypyruvate reductase. */
  glyoxylateReductase: number;
  /** LDH capacity shared by its oxidative and reductive directions. */
  lactateDehydrogenase: number;
}

export interface GlyoxylateMetabolismInput {
  /** Glycolate available to HAO1. */
  glycolate: number;
  /** Exogenous glyoxylate already delivered to the modeled intracellular pool. */
  exogenousGlyoxylate: number;
  /** Alanine available as the amino-group donor for AGXT. */
  alanine: number;
  /** PLP availability (0–1); PLP is the active vitamin B6 cofactor for AGXT. */
  pyridoxalPhosphateAvailability: number;
  /** Relative oxidized NAD pool. */
  nad: number;
  /** Relative reduced NADH pool. */
  nadh: number;
  /** NADPH availability for GRHPR (0–1). */
  nadphAvailability: number;
  /** Oxygen availability for HAO1 (0–1). */
  oxygenAvailability: number;
}

export interface GlyoxylateMetabolismResult {
  glycolateOxidized: number;
  agxtFlux: number;
  grhprFlux: number;
  ldhOxalateFlux: number;
  ldhGlycolateFlux: number;
  glycineProduced: number;
  pyruvateProduced: number;
  oxalateProduced: number;
  remainingGlycolate: number;
  remainingGlyoxylate: number;
  remainingAlanine: number;
}

function requireAmount(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a finite, non-negative amount`);
  }
}

function requireAvailability(name: string, value: number): void {
  requireAmount(name, value);
  if (value > 1) throw new RangeError(`${name} must be between 0 and 1`);
}

export class GlyoxylateMetabolism {
  constructor(private readonly capacities: GlyoxylateEnzymeCapacities) {
    for (const [name, value] of Object.entries(capacities)) {
      requireAmount(name, value);
    }
  }

  /**
   * Routes glycolate/glyoxylate through HAO1, AGXT, GRHPR and LDH.
   * Competing glyoxylate-consuming fluxes share the available substrate.
   */
  metabolize(input: GlyoxylateMetabolismInput): GlyoxylateMetabolismResult {
    requireAmount("glycolate", input.glycolate);
    requireAmount("exogenousGlyoxylate", input.exogenousGlyoxylate);
    requireAmount("alanine", input.alanine);
    requireAvailability("pyridoxalPhosphateAvailability", input.pyridoxalPhosphateAvailability);
    requireAvailability("nadphAvailability", input.nadphAvailability);
    requireAvailability("oxygenAvailability", input.oxygenAvailability);
    requireAmount("nad", input.nad);
    requireAmount("nadh", input.nadh);

    const glycolateOxidized = Math.min(
      input.glycolate,
      this.capacities.glycolateOxidase * input.oxygenAvailability,
    );
    const glyoxylatePool = input.exogenousGlyoxylate + glycolateOxidized;
    const redoxPool = input.nad + input.nadh;

    const agxtPotential = Math.min(
      input.alanine,
      this.capacities.alanineGlyoxylateAminotransferase * input.pyridoxalPhosphateAvailability,
    );
    const grhprPotential = this.capacities.glyoxylateReductase * input.nadphAvailability;
    const ldhOxalatePotential = redoxPool === 0
      ? 0
      : this.capacities.lactateDehydrogenase * input.nad / redoxPool;
    const ldhGlycolatePotential = redoxPool === 0
      ? 0
      : this.capacities.lactateDehydrogenase * input.nadh / redoxPool;

    const totalPotential = agxtPotential + grhprPotential
      + ldhOxalatePotential + ldhGlycolatePotential;
    const scale = totalPotential === 0
      ? 0
      : Math.min(1, glyoxylatePool / totalPotential);

    const agxtFlux = agxtPotential * scale;
    const grhprFlux = grhprPotential * scale;
    const ldhOxalateFlux = ldhOxalatePotential * scale;
    const ldhGlycolateFlux = ldhGlycolatePotential * scale;
    const consumed = agxtFlux + grhprFlux + ldhOxalateFlux + ldhGlycolateFlux;

    return {
      glycolateOxidized,
      agxtFlux,
      grhprFlux,
      ldhOxalateFlux,
      ldhGlycolateFlux,
      glycineProduced: agxtFlux,
      pyruvateProduced: agxtFlux,
      oxalateProduced: ldhOxalateFlux,
      remainingGlycolate: input.glycolate - glycolateOxidized + grhprFlux + ldhGlycolateFlux,
      remainingGlyoxylate: Math.max(0, glyoxylatePool - consumed),
      remainingAlanine: input.alanine - agxtFlux,
    };
  }
}
