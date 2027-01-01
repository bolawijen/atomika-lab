import { describe, expect, test } from "bun:test";
import { Environment, Matter } from "@atomika-lab/core";
import { Cell, type AbsorptionRecord } from "./Cell";

class ProbeMatter extends Matter {}

class ProbeCell extends Cell {
  readonly child = new ProbeMatter();
  absorptions = 0;
  metabolisms = 0;

  protected override get internalMatter(): readonly Matter[] {
    return [this.child];
  }

  absorb(): AbsorptionRecord[] {
    this.absorptions++;
    return [];
  }

  protected override metabolize(): void {
    this.metabolisms++;
  }
}

describe("Cell time tick", () => {
  test("defers virtual life-cycle calls until after subclass construction", () => {
    const cell = new ProbeCell(new Environment({ temperatureC: 37, pH: 7.2 }));

    expect(cell.absorptions).toBe(0);
    expect(cell.metabolisms).toBe(0);
  });

  test("ticks owned matter and advances the cell life cycle once", () => {
    const environment = new Environment({ temperatureC: 37, pH: 7.2 });
    const cell = new ProbeCell(environment);

    cell.onTimeSecondChanged(environment);

    expect(cell.state?.elapsedSeconds).toBe(1);
    expect(cell.child.state?.temperatureC).toBe(37);
    expect(cell.child.state?.elapsedSeconds).toBe(1);
    expect(cell.absorptions).toBe(1);
    expect(cell.metabolisms).toBe(1);
  });
});
