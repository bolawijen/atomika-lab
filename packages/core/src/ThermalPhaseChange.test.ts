import { describe, expect, test } from "bun:test";
import { calculateThermalPhaseChange, type PhaseThermodynamics } from "./ThermalPhaseChange";

const thermodynamics: PhaseThermodynamics = {
  pressurePa: 101325, // Synthetic fixture pressure; all phase data below are test values.
  meltingTemperatureK: 300,
  boilingTemperatureK: 400,
  heatCapacityJPerMolK: { solid: 10, liquid: 20, gas: 30 },
  enthalpyOfFusionJPerMol: 6000,
  enthalpyOfVaporizationJPerMol: 30000,
};

describe("thermal phase transformation", () => {
  test("applies sensible heat before melting", () => {
    const result = calculateThermalPhaseChange({
      initialPhase: "solid", initialTemperatureK: 280, amountInMoles: 2,
      heatTransferJ: 200, thermodynamics,
    });

    expect(result.temperatureK).toBe(290);
    expect(result.phaseAmountsInMoles.solid).toBe(2);
    expect(result.sensibleHeatJ).toBe(200);
    expect(result.latentHeatJ).toBe(0);
  });

  test("splits the amount during partial melting at constant temperature", () => {
    const result = calculateThermalPhaseChange({
      initialPhase: "solid", initialTemperatureK: 280, amountInMoles: 2,
      heatTransferJ: 6400, thermodynamics,
    });

    expect(result.temperatureK).toBe(300);
    expect(result.phaseAmountsInMoles.solid).toBe(1);
    expect(result.phaseAmountsInMoles.liquid).toBe(1);
    expect(result.sensibleHeatJ).toBe(400);
    expect(result.latentHeatJ).toBe(6000);
  });

  test("continues through melting and sensible heating of the liquid", () => {
    const result = calculateThermalPhaseChange({
      initialPhase: "solid", initialTemperatureK: 280, amountInMoles: 2,
      heatTransferJ: 14800, thermodynamics,
    });

    expect(result.temperatureK).toBe(360);
    expect(result.phaseAmountsInMoles.solid).toBe(0);
    expect(result.phaseAmountsInMoles.liquid).toBe(2);
    expect(result.sensibleHeatJ).toBe(2800);
    expect(result.latentHeatJ).toBe(12000);
  });

  test("continues through melting and vaporization", () => {
    const result = calculateThermalPhaseChange({
      initialPhase: "solid", initialTemperatureK: 280, amountInMoles: 2,
      heatTransferJ: 76400, thermodynamics,
    });

    expect(result.temperatureK).toBe(400);
    expect(result.phaseAmountsInMoles.solid).toBe(0);
    expect(result.phaseAmountsInMoles.liquid).toBe(0);
    expect(result.phaseAmountsInMoles.gas).toBe(2);
    expect(result.sensibleHeatJ).toBe(4400);
    expect(result.latentHeatJ).toBe(72000);
  });

  test("splits liquid and solid during partial freezing", () => {
    const result = calculateThermalPhaseChange({
      initialPhase: "liquid", initialTemperatureK: 350, amountInMoles: 2,
      heatTransferJ: -8000, thermodynamics,
    });

    expect(result.temperatureK).toBe(300);
    expect(result.phaseAmountsInMoles.liquid).toBe(1);
    expect(result.phaseAmountsInMoles.solid).toBe(1);
    expect(result.sensibleHeatJ).toBe(-2000);
    expect(result.latentHeatJ).toBe(-6000);
  });

  test("splits liquid and gas during partial vaporization", () => {
    const result = calculateThermalPhaseChange({
      initialPhase: "liquid", initialTemperatureK: 350, amountInMoles: 2,
      heatTransferJ: 32000, thermodynamics,
    });

    expect(result.temperatureK).toBe(400);
    expect(result.phaseAmountsInMoles.liquid).toBe(1);
    expect(result.phaseAmountsInMoles.gas).toBe(1);
    expect(result.sensibleHeatJ).toBe(2000);
    expect(result.latentHeatJ).toBe(30000);
  });

  test("reverses vaporization during cooling and conserves amount", () => {
    const result = calculateThermalPhaseChange({
      initialPhase: "gas", initialTemperatureK: 420, amountInMoles: 2,
      heatTransferJ: -31200, thermodynamics,
    });

    expect(result.temperatureK).toBe(400);
    expect(result.phaseAmountsInMoles.gas).toBe(1);
    expect(result.phaseAmountsInMoles.liquid).toBe(1);
    expect(result.sensibleHeatJ).toBe(-1200);
    expect(result.latentHeatJ).toBe(-30000);
    expect(Object.values(result.phaseAmountsInMoles).reduce((sum, value) => sum + value, 0)).toBe(2);
  });

  test("continues cooling through condensation, liquid cooling, and freezing", () => {
    const result = calculateThermalPhaseChange({
      initialPhase: "gas", initialTemperatureK: 420, amountInMoles: 2,
      heatTransferJ: -77200, thermodynamics,
    });

    expect(result.temperatureK).toBe(300);
    expect(result.phaseAmountsInMoles.solid).toBe(2);
    expect(result.phaseAmountsInMoles.liquid).toBe(0);
    expect(result.phaseAmountsInMoles.gas).toBe(0);
    expect(result.sensibleHeatJ).toBe(-5200);
    expect(result.latentHeatJ).toBe(-72000);
  });

  test("rejects unsupported or physically inconsistent input", () => {
    expect(() => calculateThermalPhaseChange({
      initialPhase: "solid", initialTemperatureK: 310, amountInMoles: 1,
      heatTransferJ: 100, thermodynamics,
    })).toThrow(RangeError);
    expect(() => calculateThermalPhaseChange({
      initialPhase: "liquid", initialTemperatureK: 350, amountInMoles: 1,
      heatTransferJ: 100, thermodynamics: { ...thermodynamics, enthalpyOfFusionJPerMol: 0 },
    })).toThrow(RangeError);
  });
});
