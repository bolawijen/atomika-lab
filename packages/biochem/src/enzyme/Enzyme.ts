import { ProteinChain } from "../ProteinChain";
import type { AminoAcid } from "../AminoAcid";
import type { BioMolecule } from "../BioMolecule";
import type {
  ChemicalMixture, ChemicalReaction, Environment, Molecule,
} from "@atomika-lab/core";
import type { ReactionResult } from "../ReactionResult";
import type { ReactionVessel } from "../ReactionVessel";

/** Protein catalyst: changes kinetics, not the reaction's net free-energy supply. */
export abstract class Enzyme extends ProteinChain {
  constructor(sequence: AminoAcid[] = []) {
    super(sequence);
  }

  protected supportsReaction(_reaction: ChemicalReaction): boolean {
    return false;
  }

  protected get boundCofactors(): readonly Molecule[] {
    return [];
  }

  override onTimeSecondChanged(environment: Environment): void {
    super.onTimeSecondChanged(environment);
    for (const cofactor of this.boundCofactors) {
      cofactor.onTimeSecondChanged(environment);
    }
  }

  /** Apply a reaction extent supplied by a measured/calibrated kinetic model. */
  catalyze(
    reaction: ChemicalReaction,
    vessel: ReactionVessel,
    mixture: ChemicalMixture,
    extentInMoles: number,
  ): number {
    if (!this.supportsReaction(reaction)) {
      throw new TypeError(
        `${this.constructor.name} does not catalyse ${reaction.constructor.name}`,
      );
    }
    return vessel.applyReaction(reaction, mixture, extentInMoles);
  }
}

/** Digestive enzymes alone expose the biomolecule hydrolysis API. */
export abstract class DigestiveEnzyme extends Enzyme {
  abstract digest(substrate: BioMolecule, environment?: Environment): ReactionResult;
}
