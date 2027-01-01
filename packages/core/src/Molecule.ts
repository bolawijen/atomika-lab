import type { Atom } from "./Atom";
import { Matter } from "./Matter";

/**
 * A molecule is a named chemical species. It describes matter and its
 * measurable properties; reaction capabilities belong to reaction/actor classes.
 */
export abstract class Molecule extends Matter {
  abstract get atomicComposition(): ReadonlyMap<Atom, number>;

  /** Octanol-water partition coefficient. */
  get logP(): number | null { return null; }

  /** Net formal charge in elementary-charge units. */
  get formalCharge(): number { return 0; }

  /** Derived partition behavior; unavailable when no descriptor is supplied. */
  get isLipophilic(): boolean {
    return this.logP !== null && this.logP > 0;
  }

  /** Solubility product constant, when defined for this pure solid. */
  solubilityProduct?: number;

  get molecularFormula(): string {
    const entries = Array.from(this.atomicComposition.entries());
    if (entries.length === 0) return "";
    entries.sort((a, b) => {
      const aIsC = a[0].symbol === "C", bIsC = b[0].symbol === "C";
      const aIsH = a[0].symbol === "H", bIsH = b[0].symbol === "H";
      if (aIsC && !bIsC) return -1;
      if (!aIsC && bIsC) return 1;
      if (aIsH && !bIsH) return -1;
      if (!aIsH && bIsH) return 1;
      return a[0].symbol.localeCompare(b[0].symbol);
    });
    return entries.map(([atom, count]) =>
      atom.symbol + (count > 1 ? subscript(count) : ""),
    ).join("");
  }

  /** Molecular mass in Da; numerically equal to g/mol. */
  get molecularMass(): number {
    let mass = 0;
    for (const [atom, count] of this.atomicComposition) mass += atom.mass * count;
    return mass;
  }

  get atomCount(): number {
    let total = 0;
    for (const [, count] of this.atomicComposition) total += count;
    return total;
  }
}

function subscript(value: number): string {
  const digits: Record<string, string> = {
    "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄",
    "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
  };
  return String(value).split("").map(digit => digits[digit]).join("");
}
