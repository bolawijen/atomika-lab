import { describe, expect, test } from "bun:test";
import { Environment } from "@atomika-lab/core";
import { BacterialCell } from "./BacterialCell";
import { MycobacteriumTuberculosis } from "./MycobacteriumTuberculosis";

const environment = new Environment({ temperatureC: 37, pH: 7.2 });

describe("bacterial matter ticks", () => {
  test("constructs before running subclass life-cycle behavior", () => {
    const cell = new BacterialCell(environment);

    expect(cell.cellWall.state).toBeNull();
    expect(cell.membrane.state).toBeNull();
  });

  test("ticks cell structures and nested porin matter once", () => {
    const cell = new BacterialCell(environment);

    cell.onTimeSecondChanged(environment);

    expect(cell.state?.elapsedSeconds).toBe(1);
    expect(cell.cellWall.state?.elapsedSeconds).toBe(1);
    expect(cell.membrane.state?.elapsedSeconds).toBe(1);
    expect(cell.membrane.porins[0]?.state?.elapsedSeconds).toBe(1);
    expect(cell.cytoplasm.state?.temperatureC).toBe(37);
  });

  test("ticks species-specific cell structures and its RNA polymerase", () => {
    const cell = new MycobacteriumTuberculosis(environment, {});

    cell.onTimeSecondChanged(environment);

    expect(cell.mycolicAcidLayer.state?.elapsedSeconds).toBe(1);
    expect(cell.rnaPolymerase.state?.temperatureC).toBe(37);
  });
});
