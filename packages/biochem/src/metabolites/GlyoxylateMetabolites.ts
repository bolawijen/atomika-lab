import { ELEMENTS } from "@atomika-lab/core";
import type { Atom } from "@atomika-lab/core";
import {
  BioMolecule, BiomoleculeCategory, CellularLocation, MetabolicRole,
} from "../BioMolecule";
import { AminoAcid } from "../AminoAcid";

abstract class Metabolite extends BioMolecule {
  readonly biomoleculeCategory = BiomoleculeCategory.METABOLITE;
  readonly metabolicRole = MetabolicRole.METABOLIC_INTERMEDIATE;
  readonly cellularLocation = CellularLocation.UNSPECIFIED;
  override get logP(): number | null { return null; }
  abstract override get atomicComposition(): ReadonlyMap<Atom, number>;
}

abstract class Cofactor extends BioMolecule {
  readonly biomoleculeCategory = BiomoleculeCategory.COFACTOR;
  readonly metabolicRole = MetabolicRole.COFACTOR;
  readonly cellularLocation = CellularLocation.UNSPECIFIED;
  override get logP(): number | null { return null; }
  abstract override get atomicComposition(): ReadonlyMap<Atom, number>;
}

export class GlyoxylicAcid extends Metabolite {
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 2], [ELEMENTS.H, 2], [ELEMENTS.O, 3]]);
  }
}

export class Glyoxylate extends Metabolite {
  override get formalCharge(): number { return -1; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 2], [ELEMENTS.H, 1], [ELEMENTS.O, 3]]);
  }
}

export class GlyoxylateHydrate extends Metabolite {
  override get formalCharge(): number { return -1; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 2], [ELEMENTS.H, 3], [ELEMENTS.O, 4]]);
  }
}

export class Glycolate extends Metabolite {
  override get formalCharge(): number { return -1; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 2], [ELEMENTS.H, 3], [ELEMENTS.O, 3]]);
  }
}

export class Oxalate extends Metabolite {
  override get formalCharge(): number { return -2; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 2], [ELEMENTS.O, 4]]);
  }
}

export class Pyruvate extends Metabolite {
  override get formalCharge(): number { return -1; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 3], [ELEMENTS.H, 3], [ELEMENTS.O, 3]]);
  }
}

export class Alanine extends AminoAcid {
  constructor() {
    super("Alanine", "Ala", "A", new Map([
      [ELEMENTS.C, 3], [ELEMENTS.H, 7], [ELEMENTS.N, 1], [ELEMENTS.O, 2],
    ]));
  }
}

export class Glycine extends AminoAcid {
  constructor() {
    super("Glycine", "Gly", "G", new Map([
      [ELEMENTS.C, 2], [ELEMENTS.H, 5], [ELEMENTS.N, 1], [ELEMENTS.O, 2],
    ]));
  }
}

export class NADPlus extends Metabolite {
  override get formalCharge(): number { return -1; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 21], [ELEMENTS.H, 26], [ELEMENTS.N, 7], [ELEMENTS.O, 14], [ELEMENTS.P, 2]]);
  }
}

export class NADH extends Metabolite {
  override get formalCharge(): number { return -2; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 21], [ELEMENTS.H, 27], [ELEMENTS.N, 7], [ELEMENTS.O, 14], [ELEMENTS.P, 2]]);
  }
}

export class NADPH extends Metabolite {
  override get formalCharge(): number { return -4; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 21], [ELEMENTS.H, 26], [ELEMENTS.N, 7], [ELEMENTS.O, 17], [ELEMENTS.P, 3]]);
  }
}

export class NADPPlus extends Metabolite {
  override get formalCharge(): number { return -3; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 21], [ELEMENTS.H, 25], [ELEMENTS.N, 7], [ELEMENTS.O, 17], [ELEMENTS.P, 3]]);
  }
}

export class Pyridoxal5Phosphate extends Cofactor {
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 8], [ELEMENTS.H, 10], [ELEMENTS.N, 1], [ELEMENTS.O, 6], [ELEMENTS.P, 1]]);
  }
}

export class FlavinMononucleotide extends Cofactor {
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.C, 17], [ELEMENTS.H, 21], [ELEMENTS.N, 4], [ELEMENTS.O, 9], [ELEMENTS.P, 1]]);
  }
}
