import { describe, expect, test } from "bun:test";
import { Carbon, Environment, Matter, Phase } from "./index";

class PhaseProbe extends Matter {
  meltingPointC = 0;
  boilingPointC = 100;
}

describe("Matter time tick", () => {
  test("reads environment values and updates internal state", () => {
    const environment = new Environment({ temperatureC: 25, pH: 7.4, pressureAtm: 1 });
    const matter = new PhaseProbe();

    matter.onTimeSecondChanged(environment);

    expect(matter.state?.temperatureC).toBe(25);
    expect(matter.state?.pressureAtm).toBe(1);
    expect(matter.state?.pH).toBe(7.4);
    expect(matter.state?.thermalEnergyPerParticleJ).toBe(environment.thermalEnergy);
    expect(matter.state?.phase).toBe(Phase.LIQUID);
    expect(matter.state?.elapsedSeconds).toBe(1);
  });

  test("increments elapsed simulation time once per tick", () => {
    const matter = new Carbon();
    const environment = new Environment({ temperatureC: 37, pH: 7.2 });

    matter.onTimeSecondChanged(environment);
    matter.onTimeSecondChanged(environment);

    expect(matter.state?.elapsedSeconds).toBe(2);
    expect(matter.symbol).toBe("C");
  });

  test("does not infer a phase when pressure-specific transition data is unavailable", () => {
    const matter = new PhaseProbe();
    matter.onTimeSecondChanged(new Environment({
      temperatureC: 25,
      pH: 7,
      pressureAtm: 2,
    }));

    expect(matter.state?.phase).toBeNull();
  });
});
