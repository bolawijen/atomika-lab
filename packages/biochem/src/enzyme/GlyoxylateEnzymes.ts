import type { ChemicalReaction, Molecule } from "@atomika-lab/core";
import { ProteinChain } from "../ProteinChain";
import { Enzyme } from "./Enzyme";
import { FlavinMononucleotide, Pyridoxal5Phosphate } from "../metabolites/GlyoxylateMetabolites";
import {
  GlycolateOxidationByHAO1, GlyoxylateDismutationByLDH,
  GlyoxylateReductionByGRHPR, GlyoxylateTransaminationByAGXT,
} from "../reactions/GlyoxylateReactions";

export class GlycolateOxidase extends Enzyme {
  readonly compartment = "peroxisome";
  constructor(protein: ProteinChain, readonly cofactor: FlavinMononucleotide) {
    super(protein.sequence);
  }
  protected override get boundCofactors(): readonly Molecule[] { return [this.cofactor]; }
  protected override supportsReaction(reaction: ChemicalReaction): boolean {
    return reaction instanceof GlycolateOxidationByHAO1;
  }
}

export class AlanineGlyoxylateAminotransferase extends Enzyme {
  readonly compartment = "peroxisome";
  constructor(protein: ProteinChain, readonly cofactor: Pyridoxal5Phosphate) {
    super(protein.sequence);
  }
  protected override get boundCofactors(): readonly Molecule[] { return [this.cofactor]; }
  protected override supportsReaction(reaction: ChemicalReaction): boolean {
    return reaction instanceof GlyoxylateTransaminationByAGXT;
  }
}

export class GlyoxylateReductaseHydroxypyruvateReductase extends Enzyme {
  readonly compartments = ["cytosol", "mitochondrion"] as const;
  constructor(protein: ProteinChain) { super(protein.sequence); }
  protected override supportsReaction(reaction: ChemicalReaction): boolean {
    return reaction instanceof GlyoxylateReductionByGRHPR;
  }
}

export class LactateDehydrogenase extends Enzyme {
  readonly compartment = "cytosol";
  constructor(protein: ProteinChain) { super(protein.sequence); }
  protected override supportsReaction(reaction: ChemicalReaction): boolean {
    return reaction instanceof GlyoxylateDismutationByLDH;
  }
}
