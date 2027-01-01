import type { Atom } from "./Atom";
import type { Molecule } from "./Molecule";

const GAS_CONSTANT_J_PER_MOL_K = 8.314462618;

/** A chemically balanced transformation; kinetics and thermodynamics are data inputs. */
export abstract class ChemicalReaction {
  abstract readonly reactantCoefficients: ReadonlyMap<Molecule, number>;
  abstract readonly productCoefficients: ReadonlyMap<Molecule, number>;

  /** Measured activation energy (kJ/mol); null means unknown. */
  readonly activationEnergy: number | null = null;

  /** Measured reaction enthalpy (kJ/mol); null means unknown. */
  readonly enthalpy: number | null = null;

  get reactants(): ReadonlyArray<Molecule> {
    return Array.from(this.reactantCoefficients.keys());
  }

  get products(): ReadonlyArray<Molecule> {
    return Array.from(this.productCoefficients.keys());
  }

  getAtomBalance(): ReadonlyMap<Atom, number> {
    const balance = new Map<Atom, number>();
    this.accumulate(balance, this.reactantCoefficients, -1);
    this.accumulate(balance, this.productCoefficients, 1);
    return balance;
  }

  getChargeBalance(): number {
    let charge = 0;
    for (const [species, coefficient] of this.reactantCoefficients) charge -= species.formalCharge * coefficient;
    for (const [species, coefficient] of this.productCoefficients) charge += species.formalCharge * coefficient;
    return charge;
  }

  assertBalanced(): void {
    this.assertCoefficients(this.reactantCoefficients);
    this.assertCoefficients(this.productCoefficients);

    const imbalance = Array.from(this.getAtomBalance().entries())
      .filter(([, count]) => Math.abs(count) > 1e-10);
    if (imbalance.length > 0) {
      const detail = imbalance.map(([atom, count]) => `${atom.symbol}: ${count}`).join(", ");
      throw new Error(`Atom imbalance in ${this.constructor.name}: ${detail}`);
    }
    const charge = this.getChargeBalance();
    if (Math.abs(charge) > 1e-10) {
      throw new Error(`Charge imbalance in ${this.constructor.name}: ${charge}`);
    }
  }

  calculateRateConstant(temperatureK: number, preExponentialFactor: number): number {
    if (this.activationEnergy === null) {
      throw new Error(`Activation energy is unknown for ${this.constructor.name}`);
    }
    if (!Number.isFinite(temperatureK) || temperatureK <= 0) {
      throw new RangeError("Temperature must be finite and positive");
    }
    if (!Number.isFinite(preExponentialFactor) || preExponentialFactor <= 0) {
      throw new RangeError("Pre-exponential factor must be finite and positive");
    }
    return preExponentialFactor * Math.exp(
      -(this.activationEnergy * 1000) / (GAS_CONSTANT_J_PER_MOL_K * temperatureK),
    );
  }

  /** ΔG = ΔG° + RT ln(Q). Both ΔG° and Q are supplied for this condition. */
  calculateGibbsFreeEnergy(
    temperatureK: number,
    standardGibbsFreeEnergyJPerMol: number,
    reactionQuotient: number,
  ): number {
    if (!Number.isFinite(temperatureK) || temperatureK <= 0) {
      throw new RangeError("Temperature must be finite and positive");
    }
    if (!Number.isFinite(standardGibbsFreeEnergyJPerMol)) {
      throw new RangeError("Standard Gibbs free energy must be finite");
    }
    if (!Number.isFinite(reactionQuotient) || reactionQuotient <= 0) {
      throw new RangeError("Reaction quotient must be finite and positive");
    }
    return standardGibbsFreeEnergyJPerMol
      + GAS_CONSTANT_J_PER_MOL_K * temperatureK * Math.log(reactionQuotient);
  }

  isSpontaneous(
    temperatureK: number,
    standardGibbsFreeEnergyJPerMol: number,
    reactionQuotient: number,
  ): boolean {
    return this.calculateGibbsFreeEnergy(
      temperatureK,
      standardGibbsFreeEnergyJPerMol,
      reactionQuotient,
    ) < 0;
  }

  toString(): string {
    const format = (coefficients: ReadonlyMap<Molecule, number>) =>
      Array.from(coefficients.entries()).map(([species, coefficient]) => {
        const formula = species.molecularFormula || species.constructor.name;
        return coefficient === 1 ? formula : `${coefficient}${formula}`;
      }).join(" + ");
    return `${format(this.reactantCoefficients)} → ${format(this.productCoefficients)}`;
  }

  private accumulate(
    balance: Map<Atom, number>,
    coefficients: ReadonlyMap<Molecule, number>,
    direction: -1 | 1,
  ): void {
    for (const [species, coefficient] of coefficients) {
      for (const [atom, count] of species.atomicComposition) {
        balance.set(atom, (balance.get(atom) ?? 0) + direction * coefficient * count);
      }
    }
  }

  private assertCoefficients(coefficients: ReadonlyMap<Molecule, number>): void {
    if (coefficients.size === 0) throw new Error("Reaction side cannot be empty");
    for (const [species, coefficient] of coefficients) {
      if (!Number.isFinite(coefficient) || coefficient <= 0) {
        throw new RangeError("Stoichiometric coefficients must be finite and positive");
      }

      const composition = species.atomicComposition;
      if (composition.size === 0) {
        throw new RangeError("Chemical species must contain at least one atom");
      }
      for (const count of composition.values()) {
        if (!Number.isInteger(count) || count <= 0) {
          throw new RangeError("Atomic composition counts must be positive integers");
        }
      }
      if (!Number.isInteger(species.formalCharge)) {
        throw new RangeError("Formal charge must be a finite integer");
      }
    }
  }
}

/** Reusable fixed-stoichiometry reaction with optional measured parameters. */
export class StoichiometricReaction extends ChemicalReaction {
  readonly reactantCoefficients: ReadonlyMap<Molecule, number>;
  readonly productCoefficients: ReadonlyMap<Molecule, number>;

  constructor(
    reactants: ReadonlyMap<Molecule, number>,
    products: ReadonlyMap<Molecule, number>,
    measurements: { activationEnergyKJPerMol?: number; enthalpyKJPerMol?: number } = {},
  ) {
    super();
    this.reactantCoefficients = new Map(reactants);
    this.productCoefficients = new Map(products);
    if (measurements.activationEnergyKJPerMol !== undefined) {
      if (!Number.isFinite(measurements.activationEnergyKJPerMol) || measurements.activationEnergyKJPerMol < 0) {
        throw new RangeError("Activation energy must be finite and non-negative");
      }
      Object.defineProperty(this, "activationEnergy", { value: measurements.activationEnergyKJPerMol });
    }
    if (measurements.enthalpyKJPerMol !== undefined) {
      if (!Number.isFinite(measurements.enthalpyKJPerMol)) throw new RangeError("Enthalpy must be finite");
      Object.defineProperty(this, "enthalpy", { value: measurements.enthalpyKJPerMol });
    }
  }
}
