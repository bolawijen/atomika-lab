import { describe, expect, test } from "bun:test";
import { Molecule } from "./Molecule";
import { StoichiometricReaction } from "./ChemicalReaction";
import { ELEMENTS } from "./Element";
import { Water } from "./Species";
import type { Atom } from "./Atom";

class TestSpecies extends Molecule {
  constructor(
    private readonly composition: ReadonlyMap<Atom, number>,
    private readonly charge = 0,
  ) {
    super();
  }

  override get atomicComposition(): ReadonlyMap<Atom, number> {
    return this.composition;
  }

  override get formalCharge(): number {
    return this.charge;
  }
}

function reactionWith(reactant: Molecule): StoichiometricReaction {
  return new StoichiometricReaction(
    new Map([[reactant, 1]]),
    new Map([[new Water(), 1]]),
  );
}

describe("chemical reaction invariants", () => {
  test("rejects species without atomic composition", () => {
    const reaction = reactionWith(new TestSpecies(new Map()));
    expect(() => reaction.assertBalanced()).toThrow(RangeError);
  });

  test("rejects fractional atom counts", () => {
    const composition = new Map<Atom, number>([[ELEMENTS.H, 0.5]]);
    const reaction = reactionWith(new TestSpecies(composition));
    expect(() => reaction.assertBalanced()).toThrow(RangeError);
  });

  test("rejects non-integer formal charge", () => {
    const composition = new Map<Atom, number>([[ELEMENTS.H, 1]]);
    const reaction = reactionWith(new TestSpecies(composition, -0.5));
    expect(() => reaction.assertBalanced()).toThrow(RangeError);
  });
});
