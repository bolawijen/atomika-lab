import { describe, expect, test } from "bun:test";
import { GlyoxylateMetabolism } from "./GlyoxylateMetabolism";

const capacities = {
  glycolateOxidase: 0,
  alanineGlyoxylateAminotransferase: 8,
  glyoxylateReductase: 0,
  lactateDehydrogenase: 10,
};

const input = {
  glycolate: 0,
  exogenousGlyoxylate: 10,
  alanine: 10,
  pyridoxalPhosphateAvailability: 1,
  nad: 1,
  nadh: 0,
  nadphAvailability: 1,
  oxygenAvailability: 1,
};

describe("GlyoxylateMetabolism", () => {
  test("routes glycolate through HAO1 before consuming the glyoxylate pool", () => {
    const model = new GlyoxylateMetabolism({ ...capacities, glycolateOxidase: 2 });
    const result = model.metabolize({ ...input, glycolate: 3, exogenousGlyoxylate: 0 });

    expect(result.glycolateOxidized).toBe(2);
    expect(result.remainingGlycolate).toBe(1);
    expect(result.oxalateProduced).toBeGreaterThan(0);
  });

  test("higher PLP availability increases AGXT flux when residual enzyme is present", () => {
    const model = new GlyoxylateMetabolism(capacities);
    const lowPlp = model.metabolize({ ...input, pyridoxalPhosphateAvailability: 0.2 });
    const highPlp = model.metabolize({ ...input, pyridoxalPhosphateAvailability: 0.8 });

    expect(highPlp.agxtFlux).toBeGreaterThan(lowPlp.agxtFlux);
    expect(highPlp.oxalateProduced).toBeLessThan(lowPlp.oxalateProduced);
  });

  test("PLP cannot restore flux when AGXT capacity is absent", () => {
    const model = new GlyoxylateMetabolism({ ...capacities, alanineGlyoxylateAminotransferase: 0 });
    const lowPlp = model.metabolize({ ...input, pyridoxalPhosphateAvailability: 0.2 });
    const highPlp = model.metabolize({ ...input, pyridoxalPhosphateAvailability: 1 });

    expect(lowPlp.agxtFlux).toBe(0);
    expect(highPlp.agxtFlux).toBe(0);
    expect(highPlp.oxalateProduced).toBe(lowPlp.oxalateProduced);
  });

  test("LDH direction follows the relative NAD/NADH pool", () => {
    const model = new GlyoxylateMetabolism({
      glycolateOxidase: 0,
      alanineGlyoxylateAminotransferase: 0,
      glyoxylateReductase: 0,
      lactateDehydrogenase: 10,
    });
    const oxidative = model.metabolize({ ...input, nad: 0.9, nadh: 0.1 });
    const reductive = model.metabolize({ ...input, nad: 0.1, nadh: 0.9 });

    expect(oxidative.ldhOxalateFlux).toBeGreaterThan(reductive.ldhOxalateFlux);
    expect(reductive.ldhGlycolateFlux).toBeGreaterThan(oxidative.ldhGlycolateFlux);
  });

  test("rejects availability outside the 0–1 range", () => {
    const model = new GlyoxylateMetabolism(capacities);
    expect(() => model.metabolize({ ...input, pyridoxalPhosphateAvailability: 1.1 })).toThrow(RangeError);
  });
});
