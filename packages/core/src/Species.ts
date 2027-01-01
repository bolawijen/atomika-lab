import type { Atom } from "./Atom";
import { ELEMENTS } from "./Element";
import { Molecule } from "./Molecule";

export class Water extends Molecule {
  meltingPointC = 0;
  boilingPointC = 100;
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.H, 2], [ELEMENTS.O, 1]]);
  }
}

export class MolecularOxygen extends Molecule {
  meltingPointC = -218.79;
  boilingPointC = -182.96;
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.O, 2]]);
  }
}

export class HydrogenPeroxide extends Molecule {
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.H, 2], [ELEMENTS.O, 2]]);
  }
}

export class Proton extends Molecule {
  override get formalCharge(): number { return 1; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.H, 1]]);
  }
}

export class CalciumIon extends Molecule {
  override get formalCharge(): number { return 2; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.Ca, 1]]);
  }
}

export class ChlorideIon extends Molecule {
  override get formalCharge(): number { return -1; }
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([[ELEMENTS.Cl, 1]]);
  }
}

/** Solid compound created by calcium–oxalate precipitation in water. */
export class CalciumOxalateMonohydrate extends Molecule {
  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return new Map([
      [ELEMENTS.Ca, 1], [ELEMENTS.C, 2],
      [ELEMENTS.H, 2], [ELEMENTS.O, 5],
    ]);
  }
}
