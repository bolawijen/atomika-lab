import { StoichiometricReaction } from "@atomika-lab/core";
import type { ChemicalReaction } from "@atomika-lab/core";
import {
  CalciumIon, CalciumOxalateMonohydrate, HydrogenPeroxide,
  MolecularOxygen, Proton, Water,
} from "@atomika-lab/core";
import {
  Alanine, Glycine, Glycolate, Glyoxylate, GlyoxylateHydrate,
  GlyoxylicAcid, NADPH, NADPPlus, Oxalate, Pyruvate,
} from "../metabolites/GlyoxylateMetabolites";

export class GlyoxylicAcidDissociation extends StoichiometricReaction {
  constructor(acid: GlyoxylicAcid, glyoxylate: Glyoxylate, proton: Proton) {
    super(new Map([[acid, 1]]), new Map([[glyoxylate, 1], [proton, 1]]));
  }
}

export class GlyoxylateHydration extends StoichiometricReaction {
  constructor(glyoxylate: Glyoxylate, water: Water, hydrate: GlyoxylateHydrate) {
    super(new Map([[glyoxylate, 1], [water, 1]]), new Map([[hydrate, 1]]));
  }
}

/** HAO1 (EC 1.1.3.15): glycolate + O2 → glyoxylate + H2O2. */
export class GlycolateOxidationByHAO1 extends StoichiometricReaction {
  constructor(glycolate: Glycolate, oxygen: MolecularOxygen, glyoxylate: Glyoxylate, peroxide: HydrogenPeroxide) {
    super(new Map([[glycolate, 1], [oxygen, 1]]), new Map([[glyoxylate, 1], [peroxide, 1]]));
  }
}

/** AGXT (EC 2.6.1.44): glyoxylate + L-alanine ⇌ glycine + pyruvate. */
export class GlyoxylateTransaminationByAGXT extends StoichiometricReaction {
  constructor(glyoxylate: Glyoxylate, alanine: Alanine, glycine: Glycine, pyruvate: Pyruvate) {
    super(new Map([[glyoxylate, 1], [alanine, 1]]), new Map([[glycine, 1], [pyruvate, 1]]));
  }
}

/** GRHPR (EC 1.1.1.79): glyoxylate + NADPH + H+ ⇌ glycolate + NADP+. */
export class GlyoxylateReductionByGRHPR extends StoichiometricReaction {
  constructor(glyoxylate: Glyoxylate, nadph: NADPH, proton: Proton, glycolate: Glycolate, nadp: NADPPlus) {
    super(
      new Map([[glyoxylate, 1], [nadph, 1], [proton, 1]]),
      new Map([[glycolate, 1], [nadp, 1]]),
    );
  }
}

/**
 * Net LDH-associated glyoxylate dismutation reported in vitro:
 * glyoxylate hydrate + glyoxylate → glycolate + oxalate + H+.
 * This is a net equation, not a calibrated in-vivo flux model.
 */
export class GlyoxylateDismutationByLDH extends StoichiometricReaction {
  constructor(hydrate: GlyoxylateHydrate, glyoxylate: Glyoxylate, glycolate: Glycolate, oxalate: Oxalate, proton: Proton) {
    super(
      new Map([[hydrate, 1], [glyoxylate, 1]]),
      new Map([[glycolate, 1], [oxalate, 1], [proton, 1]]),
    );
  }
}

export class CalciumOxalateMonohydrateFormation extends StoichiometricReaction {
  constructor(calcium: CalciumIon, oxalate: Oxalate, water: Water, solid: CalciumOxalateMonohydrate) {
    super(
      new Map([[calcium, 1], [oxalate, 1], [water, 1]]),
      new Map([[solid, 1]]),
    );
  }
}

export function isGlyoxylateEnzymeReaction(reaction: ChemicalReaction): boolean {
  return reaction instanceof GlycolateOxidationByHAO1
    || reaction instanceof GlyoxylateTransaminationByAGXT
    || reaction instanceof GlyoxylateReductionByGRHPR
    || reaction instanceof GlyoxylateDismutationByLDH;
}
