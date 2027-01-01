export type ThermodynamicPhase = "solid" | "liquid" | "gas";

export interface PhaseThermodynamics {
  /** Fixed absolute pressure represented by the supplied thermodynamic data (Pa). */
  readonly pressurePa: number;
  /** Melting temperature at the modeled pressure (K). */
  readonly meltingTemperatureK: number;
  /** Boiling temperature at the modeled pressure (K). */
  readonly boilingTemperatureK: number;
  /** Isobaric molar heat capacity for each phase (J/(mol·K)). */
  readonly heatCapacityJPerMolK: Readonly<Record<ThermodynamicPhase, number>>;
  /** Molar enthalpy of fusion (J/mol). */
  readonly enthalpyOfFusionJPerMol: number;
  /** Molar enthalpy of vaporization (J/mol). */
  readonly enthalpyOfVaporizationJPerMol: number;
}

export interface ThermalPhaseChangeInput {
  readonly initialPhase: ThermodynamicPhase;
  readonly initialTemperatureK: number;
  readonly amountInMoles: number;
  /** Heat added to the material (J); negative values remove heat. */
  readonly heatTransferJ: number;
  /** Thermodynamic data measured or calculated for the modeled pressure. */
  readonly thermodynamics: PhaseThermodynamics;
}

export interface ThermalPhaseChangeResult {
  readonly pressurePa: number;
  readonly temperatureK: number;
  readonly phaseAmountsInMoles: Readonly<Record<ThermodynamicPhase, number>>;
  readonly sensibleHeatJ: number;
  readonly latentHeatJ: number;
}

/**
 * Applies an energy balance to one pure substance undergoing sensible heating,
 * melting/freezing, and vaporization/condensation at fixed pressure. The input
 * is initially single-phase; the result can contain two coexisting phases.
 *
 * The caller must supply phase-specific heat capacities and transition data
 * for the same pressure. No material constants or kinetic rates are assumed.
 */
export function calculateThermalPhaseChange(
  input: ThermalPhaseChangeInput,
): ThermalPhaseChangeResult {
  validateInput(input);

  const { amountInMoles: amount, thermodynamics: data } = input;
  const phaseAmounts: Record<ThermodynamicPhase, number> = {
    solid: 0,
    liquid: 0,
    gas: 0,
  };
  phaseAmounts[input.initialPhase] = amount;

  let temperatureK = input.initialTemperatureK;
  let sensibleHeatJ = 0;
  let latentHeatJ = 0;

  if (input.heatTransferJ > 0) {
    let remainingHeatJ = input.heatTransferJ;
    let phase = input.initialPhase;

    while (remainingHeatJ > 0) {
      const nextPhase = phase === "solid" ? "liquid" : phase === "liquid" ? "gas" : null;
      if (nextPhase === null) {
        const heatCapacity = amount * data.heatCapacityJPerMolK.gas;
        assertFinitePositive(heatCapacity, "Total heat capacity");
        const temperatureRise = remainingHeatJ / heatCapacity;
        temperatureK += temperatureRise;
        sensibleHeatJ += remainingHeatJ;
        remainingHeatJ = 0;
        break;
      }

      const transitionTemperature = phase === "solid"
        ? data.meltingTemperatureK
        : data.boilingTemperatureK;
      const heatCapacity = amount * data.heatCapacityJPerMolK[phase];
      assertFinitePositive(heatCapacity, "Total heat capacity");
      const heatToBoundary = heatCapacity * (transitionTemperature - temperatureK);
      assertFiniteNonNegative(heatToBoundary, "Sensible heat to transition");

      if (remainingHeatJ < heatToBoundary) {
        const temperatureRise = remainingHeatJ / heatCapacity;
        temperatureK += temperatureRise;
        sensibleHeatJ += remainingHeatJ;
        remainingHeatJ = 0;
        break;
      }

      temperatureK = transitionTemperature;
      remainingHeatJ -= heatToBoundary;
      sensibleHeatJ += heatToBoundary;

      const molarLatentHeat = phase === "solid"
        ? data.enthalpyOfFusionJPerMol
        : data.enthalpyOfVaporizationJPerMol;
      const heatForCompleteTransition = amount * molarLatentHeat;
      assertFinitePositive(heatForCompleteTransition, "Total transition enthalpy");

      if (remainingHeatJ < heatForCompleteTransition) {
        const transitionedMoles = remainingHeatJ / molarLatentHeat;
        phaseAmounts[phase] = amount - transitionedMoles;
        phaseAmounts[nextPhase] = transitionedMoles;
        latentHeatJ += remainingHeatJ;
        remainingHeatJ = 0;
        break;
      }

      phaseAmounts[phase] = 0;
      phaseAmounts[nextPhase] = amount;
      remainingHeatJ -= heatForCompleteTransition;
      latentHeatJ += heatForCompleteTransition;
      phase = nextPhase;
    }
  } else if (input.heatTransferJ < 0) {
    let remainingHeatJ = -input.heatTransferJ;
    let phase = input.initialPhase;

    while (remainingHeatJ > 0) {
      const previousPhase = phase === "gas" ? "liquid" : phase === "liquid" ? "solid" : null;
      if (previousPhase === null) {
        const heatCapacity = amount * data.heatCapacityJPerMolK.solid;
        assertFinitePositive(heatCapacity, "Total heat capacity");
        const temperatureDrop = remainingHeatJ / heatCapacity;
        temperatureK -= temperatureDrop;
        sensibleHeatJ -= remainingHeatJ;
        remainingHeatJ = 0;
        break;
      }

      const transitionTemperature = phase === "gas"
        ? data.boilingTemperatureK
        : data.meltingTemperatureK;
      const heatCapacity = amount * data.heatCapacityJPerMolK[phase];
      assertFinitePositive(heatCapacity, "Total heat capacity");
      const heatToBoundary = heatCapacity * (temperatureK - transitionTemperature);
      assertFiniteNonNegative(heatToBoundary, "Sensible heat to transition");

      if (remainingHeatJ < heatToBoundary) {
        const temperatureDrop = remainingHeatJ / heatCapacity;
        temperatureK -= temperatureDrop;
        sensibleHeatJ -= remainingHeatJ;
        remainingHeatJ = 0;
        break;
      }

      temperatureK = transitionTemperature;
      remainingHeatJ -= heatToBoundary;
      sensibleHeatJ -= heatToBoundary;

      const molarLatentHeat = phase === "gas"
        ? data.enthalpyOfVaporizationJPerMol
        : data.enthalpyOfFusionJPerMol;
      const heatForCompleteTransition = amount * molarLatentHeat;
      assertFinitePositive(heatForCompleteTransition, "Total transition enthalpy");

      if (remainingHeatJ < heatForCompleteTransition) {
        const transitionedMoles = remainingHeatJ / molarLatentHeat;
        phaseAmounts[phase] = amount - transitionedMoles;
        phaseAmounts[previousPhase] = transitionedMoles;
        latentHeatJ -= remainingHeatJ;
        remainingHeatJ = 0;
        break;
      }

      phaseAmounts[phase] = 0;
      phaseAmounts[previousPhase] = amount;
      remainingHeatJ -= heatForCompleteTransition;
      latentHeatJ -= heatForCompleteTransition;
      phase = previousPhase;
    }
  }

  if (!Number.isFinite(temperatureK) || temperatureK <= 0) {
    throw new RangeError("Calculated temperature must be finite and above absolute zero");
  }

  const totalAmount = phaseAmounts.solid + phaseAmounts.liquid + phaseAmounts.gas;
  if (Math.abs(totalAmount - amount) > Math.max(1e-14, amount * 1e-12)) {
    throw new Error("Phase transformation violated amount conservation");
  }

  return {
    pressurePa: data.pressurePa,
    temperatureK,
    phaseAmountsInMoles: phaseAmounts,
    sensibleHeatJ,
    latentHeatJ,
  };
}

function assertFinitePositive(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(label + " must be finite and positive");
  }
}

function assertFiniteNonNegative(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(label + " must be finite and non-negative");
  }
}

function validateInput(input: ThermalPhaseChangeInput): void {
  const { thermodynamics: data } = input;
  if (!["solid", "liquid", "gas"].includes(input.initialPhase)) {
    throw new RangeError("Initial phase must be solid, liquid, or gas");
  }
  if (!Number.isFinite(input.initialTemperatureK) || input.initialTemperatureK <= 0) {
    throw new RangeError("Initial temperature must be finite and above absolute zero");
  }
  if (!Number.isFinite(input.amountInMoles) || input.amountInMoles <= 0) {
    throw new RangeError("Amount must be finite and positive");
  }
  if (!Number.isFinite(input.heatTransferJ)) {
    throw new RangeError("Heat transfer must be finite");
  }
  if (!Number.isFinite(data.pressurePa) || data.pressurePa <= 0) {
    throw new RangeError("Pressure must be finite and positive");
  }
  if (!Number.isFinite(data.meltingTemperatureK) || data.meltingTemperatureK <= 0
    || !Number.isFinite(data.boilingTemperatureK) || data.boilingTemperatureK <= data.meltingTemperatureK) {
    throw new RangeError("Transition temperatures must be positive and melting must precede boiling");
  }
  for (const phase of ["solid", "liquid", "gas"] as const) {
    const heatCapacity = data.heatCapacityJPerMolK[phase];
    if (!Number.isFinite(heatCapacity) || heatCapacity <= 0
      || !Number.isFinite(input.amountInMoles * heatCapacity)
      || input.amountInMoles * heatCapacity <= 0) {
      throw new RangeError("Heat capacity for " + phase + " must be finite and positive");
    }
  }
  if (!Number.isFinite(data.enthalpyOfFusionJPerMol) || data.enthalpyOfFusionJPerMol <= 0
    || !Number.isFinite(data.enthalpyOfVaporizationJPerMol) || data.enthalpyOfVaporizationJPerMol <= 0
    || !Number.isFinite(input.amountInMoles * data.enthalpyOfFusionJPerMol)
    || !Number.isFinite(input.amountInMoles * data.enthalpyOfVaporizationJPerMol)
    || input.amountInMoles * data.enthalpyOfFusionJPerMol <= 0
    || input.amountInMoles * data.enthalpyOfVaporizationJPerMol <= 0) {
    throw new RangeError("Transition enthalpies must be finite and positive");
  }

  const temperature = input.initialTemperatureK;
  if (input.initialPhase === "solid" && temperature > data.meltingTemperatureK) {
    throw new RangeError("A stable solid state cannot exceed its melting temperature");
  }
  if (input.initialPhase === "liquid"
    && (temperature < data.meltingTemperatureK || temperature > data.boilingTemperatureK)) {
    throw new RangeError("A stable liquid state must be between melting and boiling temperatures");
  }
  if (input.initialPhase === "gas" && temperature < data.boilingTemperatureK) {
    throw new RangeError("A stable gas state cannot be below its boiling temperature");
  }
}
