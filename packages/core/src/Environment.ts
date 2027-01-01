import { Atom } from "./Atom";
import { ELEMENTS } from "./Element";

/**
 * Boltzmann constant (J/K) — relates thermal energy to temperature.
 */
const BOLTZMANN_CONSTANT = 1.380649e-23;

/**
 * Physical boundary conditions read by matter and reaction models.
 *
 * Environment is not a chemical energy source. Reaction free energy comes
 * from reactants and products; temperature contributes to kinetic and
 * thermodynamic terms.
 */
export class Environment {
  /** Temperature in degrees Celsius. */
  readonly temperatureC: number;

  /** pH level (0–14 scale). */
  readonly pH: number;

  /**
   * Reaction duration in seconds.
   * Governs the extent of hydrolysis through kinetic constraints.
   */
  readonly durationInSeconds: number;

  /**
   * Pressure in atmospheres (atm).
   * Affects phase transitions via the Clausius-Clapeyron relation.
   */
  readonly pressureAtm: number;

  /**
   * Magnetic field strength in Tesla.
   * Affects plasma dynamics via the Lorentz force.
   */
  readonly magneticFieldTesla: number;

  /**
   * Electric field strength in volts per meter.
   * Drives charged particle motion in plasma.
   */
  readonly electricFieldVoltsPerMeter: number;

  /**
   * Dissolved ionic species present in the reaction medium.
   * Maps each element to its molar concentration (mM).
   * Many enzymes require specific co-factors (e.g., Ca²⁺, Cl⁻) for activity.
   */
  readonly solutes: ReadonlyMap<Atom, number>;

  /**
   * Nutrient concentration in the surrounding medium (arbitrary units, 0–1).
   *
   * Represents the availability of nutrient molecules for passive diffusion
   * into cells. Higher concentration drives faster uptake via steeper
   * concentration gradients.
   */
  readonly nutrientConcentration: number;

  constructor(params: {
    temperatureC: number;
    pH: number;
    durationInSeconds?: number;
    solutes?: ReadonlyMap<Atom, number>;
    pressureAtm?: number;
    magneticFieldTesla?: number;
    electricFieldVoltsPerMeter?: number;
    nutrientConcentration?: number;
  }) {
    this.temperatureC = params.temperatureC;
    this.pH = params.pH;
    this.durationInSeconds = params.durationInSeconds ?? 60;
    this.solutes = params.solutes ?? new Map();
    this.pressureAtm = params.pressureAtm ?? 1.0;
    this.magneticFieldTesla = params.magneticFieldTesla ?? 0;
    this.electricFieldVoltsPerMeter = params.electricFieldVoltsPerMeter ?? 0;
    this.nutrientConcentration = params.nutrientConcentration ?? 0.5;
  }

  /**
   * Mean translational kinetic energy per ideal-gas particle (J):
   * <E_trans> = 3/2 k_B T. This is not Gibbs free energy, ATP, or an
   * independent source of energy for a chemical reaction.
   */
  get thermalEnergy(): number {
    const temperatureK = this.temperatureC + 273.15;
    return (3 / 2) * BOLTZMANN_CONSTANT * temperatureK;
  }
}

/**
 * Standard physiological conditions for human enzymes.
 * Body temperature 37°C, neutral pH 7.0, 60-second reaction,
 * with physiological ion concentrations (Ca²⁺ 2.5 mM, Cl⁻ 100 mM).
 */
export const PHYSIOLOGICAL_CONDITIONS = new Environment({
  temperatureC: 37,
  pH: 7.0,
  durationInSeconds: 60,
  solutes: new Map([
    [ELEMENTS.Ca, 2.5],
    [ELEMENTS.Cl, 100],
  ]),
});
