import type { Environment } from "./Environment";

export enum Phase {
  SOLID = "solid",
  LIQUID = "liquid",
  GAS = "gas",
  AQUEOUS = "aqueous",
}

export interface MatterState {
  readonly temperatureC: number;
  readonly pressureAtm: number;
  readonly pH: number;
  readonly thermalEnergyPerParticleJ: number;
  readonly magneticFieldTesla: number;
  readonly electricFieldVoltsPerMeter: number;
  readonly phase: Phase | null;
  readonly elapsedSeconds: number;
}

/**
 * Common physical state for atoms, molecules, cells, and material structures.
 * Matter reads the environment on each simulation tick. This base class does
 * not grant chemical reaction, metabolic, or catalytic capabilities.
 */
export abstract class Matter {
  meltingPointC?: number;
  boilingPointC?: number;
  private currentState: MatterState | null = null;

  get state(): MatterState | null {
    return this.currentState;
  }

  /** Read the current environment and update this matter's internal state. */
  onTimeSecondChanged(environment: Environment): void {
    const elapsedSeconds = (this.currentState?.elapsedSeconds ?? 0) + 1;
    this.currentState = {
      temperatureC: environment.temperatureC,
      pressureAtm: environment.pressureAtm,
      pH: environment.pH,
      thermalEnergyPerParticleJ: environment.thermalEnergy,
      magneticFieldTesla: environment.magneticFieldTesla,
      electricFieldVoltsPerMeter: environment.electricFieldVoltsPerMeter,
      phase: this.resolvePhase(environment),
      elapsedSeconds,
    };
  }

  private resolvePhase(environment: Environment): Phase | null {
    if (environment.pressureAtm !== 1) return null;
    if (this.meltingPointC === undefined || this.boilingPointC === undefined) return null;
    if (environment.temperatureC === this.meltingPointC) return null;
    if (environment.temperatureC === this.boilingPointC) return null;
    if (environment.temperatureC < this.meltingPointC) return Phase.SOLID;
    if (environment.temperatureC < this.boilingPointC) return Phase.LIQUID;
    return Phase.GAS;
  }
}
