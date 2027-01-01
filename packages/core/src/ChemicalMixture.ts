import type { Environment } from "./Environment";
import type { Molecule } from "./Molecule";

/** A quantified inventory of molecular species; amounts are stored in moles. */
export class ChemicalMixture {
  private readonly amounts = new Map<Molecule, number>();

  add(species: Molecule, amountInMoles: number): void {
    this.validateAmount(amountInMoles);
    if (amountInMoles === 0) return;
    this.amounts.set(species, this.getAmount(species) + amountInMoles);
  }

  getAmount(species: Molecule): number {
    return this.amounts.get(species) ?? 0;
  }

  consume(species: Molecule, amountInMoles: number): void {
    this.validateAmount(amountInMoles);
    const available = this.getAmount(species);
    const tolerance = Math.max(1e-30, available * 1e-12);
    if (amountInMoles > available + tolerance) {
      throw new RangeError(
        `Insufficient ${species.molecularFormula}: required ${amountInMoles} mol, available ${available} mol`,
      );
    }
    const remaining = Math.max(0, available - amountInMoles);
    if (remaining === 0) this.amounts.delete(species);
    else this.amounts.set(species, remaining);
  }

  /** Tick all distinct species currently present in this mixture. */
  tick(environment: Environment): void {
    for (const species of this.amounts.keys()) species.onTimeSecondChanged(environment);
  }

  get entries(): ReadonlyArray<readonly [Molecule, number]> {
    return Array.from(this.amounts.entries());
  }

  get totalMassInGrams(): number {
    let mass = 0;
    for (const [species, amount] of this.amounts) mass += species.molecularMass * amount;
    return mass;
  }

  get totalChargeInMoles(): number {
    let charge = 0;
    for (const [species, amount] of this.amounts) charge += species.formalCharge * amount;
    return charge;
  }

  private validateAmount(amount: number): void {
    if (!Number.isFinite(amount) || amount < 0) {
      throw new RangeError("Mole amount must be finite and non-negative");
    }
  }
}
