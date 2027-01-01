import type { Molecule } from "./Molecule";
import {
  CalciumIon, ChlorideIon,
} from "./Species";

const BOLTZMANN_CONSTANT = 1.380649e-23;

export type MoleculeConstructor = new () => Molecule;

/**
 * Physical boundary conditions read by matter and reaction models.
 * Reaction free energy comes from reactants/products, not from Environment.
 */
export class Environment {
  readonly temperatureC: number;
  readonly pH: number;
  readonly durationInSeconds: number;
  readonly pressureAtm: number;
  readonly magneticFieldTesla: number;
  readonly electricFieldVoltsPerMeter: number;
  readonly solutes: ReadonlyMap<MoleculeConstructor, number>;
  readonly nutrientConcentration: number;

  constructor(params: {
    temperatureC: number;
    pH: number;
    durationInSeconds?: number;
    solutes?: ReadonlyMap<MoleculeConstructor, number>;
    pressureAtm?: number;
    magneticFieldTesla?: number;
    electricFieldVoltsPerMeter?: number;
    nutrientConcentration?: number;
  }) {
    if (!Number.isFinite(params.temperatureC) || params.temperatureC < -273.15) {
      throw new RangeError("Temperature cannot be below absolute zero");
    }
    if (!Number.isFinite(params.pH)) throw new RangeError("pH must be finite");
    const pressureAtm = params.pressureAtm ?? 1;
    if (!Number.isFinite(pressureAtm) || pressureAtm <= 0) {
      throw new RangeError("Pressure must be finite and positive");
    }

    const solutes = params.solutes ?? new Map<MoleculeConstructor, number>();
    for (const [species, concentration] of solutes) {
      if (!Number.isFinite(concentration) || concentration < 0) {
        throw new RangeError("Solute concentration must be finite and non-negative");
      }
    }

    this.temperatureC = params.temperatureC;
    this.pH = params.pH;
    this.durationInSeconds = params.durationInSeconds ?? 60;
    this.solutes = new Map(solutes);
    this.pressureAtm = pressureAtm;
    this.magneticFieldTesla = params.magneticFieldTesla ?? 0;
    this.electricFieldVoltsPerMeter = params.electricFieldVoltsPerMeter ?? 0;
    this.nutrientConcentration = params.nutrientConcentration ?? 0.5;
  }

  getSoluteConcentration(species: MoleculeConstructor): number {
    return this.solutes.get(species) ?? 0;
  }

  /** Mean translational kinetic energy per ideal-gas particle: 3/2 kBT. */
  get thermalEnergy(): number {
    return (3 / 2) * BOLTZMANN_CONSTANT * (this.temperatureC + 273.15);
  }
}

/** Reference plasma-like conditions; tissue-specific compartments may differ. */
export const PHYSIOLOGICAL_CONDITIONS = new Environment({
  temperatureC: 37,
  pH: 7.4,
  durationInSeconds: 60,
  solutes: new Map([
    [CalciumIon, 2.5],
    [ChlorideIon, 100],
  ]),
});
