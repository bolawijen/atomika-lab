import { Atom, type AtomicParameters } from "./Atom";

/** Shared identity for concrete chemical element classes. */
export abstract class Element extends Atom {
  protected constructor(parameters: AtomicParameters) {
    super(parameters);
  }
}

export class Carbon extends Element {
  constructor() { super({ name: "Carbon", symbol: "C", protonCount: 6, mass: 12.011, valence: 4, oxidationStates: [-4, -3, -2, -1, 0, 1, 2, 3, 4], coordinationNumbers: [4], ionizationEnergy: 11.26, vanDerWaalsRadius: 1.70 }); }
}
export class Hydrogen extends Element {
  constructor() { super({ name: "Hydrogen", symbol: "H", protonCount: 1, mass: 1.008, valence: 1, oxidationStates: [-1, 0, 1], coordinationNumbers: [1], ionizationEnergy: 13.60, vanDerWaalsRadius: 1.20 }); }
}
export class Oxygen extends Element {
  constructor() { super({ name: "Oxygen", symbol: "O", protonCount: 8, mass: 15.999, valence: 2, oxidationStates: [-2, -1, 0, 1, 2], coordinationNumbers: [2], ionizationEnergy: 13.62, vanDerWaalsRadius: 1.52 }); }
}
export class Nitrogen extends Element {
  constructor() { super({ name: "Nitrogen", symbol: "N", protonCount: 7, mass: 14.007, valence: 3, oxidationStates: [-3, -2, -1, 0, 1, 2, 3, 4, 5], coordinationNumbers: [3, 4], ionizationEnergy: 14.53, vanDerWaalsRadius: 1.55 }); }
}
export class Phosphorus extends Element {
  constructor() { super({ name: "Phosphorus", symbol: "P", protonCount: 15, mass: 30.974, valence: 5, oxidationStates: [-3, 0, 3, 5], coordinationNumbers: [4, 5, 6], ionizationEnergy: 10.49, vanDerWaalsRadius: 1.80 }); }
}
export class Sulfur extends Element {
  constructor() { super({ name: "Sulfur", symbol: "S", protonCount: 16, mass: 32.06, valence: 2, oxidationStates: [-2, 0, 2, 4, 6], coordinationNumbers: [2, 4, 6], ionizationEnergy: 10.36, vanDerWaalsRadius: 1.80 }); }
}
export class Calcium extends Element {
  constructor() { super({ name: "Calcium", symbol: "Ca", protonCount: 20, mass: 40.078, charge: 2, valence: 2, oxidationStates: [2], coordinationNumbers: [6, 7, 8], ionizationEnergy: 6.11, vanDerWaalsRadius: 2.31 }); }
}
export class Chlorine extends Element {
  constructor() { super({ name: "Chlorine", symbol: "Cl", protonCount: 17, mass: 35.45, charge: -1, valence: 1, oxidationStates: [-1, 1, 3, 5, 7], coordinationNumbers: [1], ionizationEnergy: 12.97, vanDerWaalsRadius: 1.75 }); }
}
export class Iron extends Element {
  constructor() { super({ name: "Iron", symbol: "Fe", protonCount: 26, mass: 55.845, valence: 2, oxidationStates: [2, 3], coordinationNumbers: [4, 6], ionizationEnergy: 7.90, vanDerWaalsRadius: 2.04 }); }
}
export class Copper extends Element {
  constructor() { super({ name: "Copper", symbol: "Cu", protonCount: 29, mass: 63.546, valence: 2, oxidationStates: [1, 2], coordinationNumbers: [4, 6], ionizationEnergy: 7.73, vanDerWaalsRadius: 1.40 }); }
}
export class Zinc extends Element {
  constructor() { super({ name: "Zinc", symbol: "Zn", protonCount: 30, mass: 65.38, valence: 2, oxidationStates: [2], coordinationNumbers: [4, 6], ionizationEnergy: 9.39, vanDerWaalsRadius: 1.39 }); }
}

export const ELEMENTS = {
  C: new Carbon(), H: new Hydrogen(), O: new Oxygen(), N: new Nitrogen(),
  P: new Phosphorus(), S: new Sulfur(), Ca: new Calcium(), Cl: new Chlorine(),
  Fe: new Iron(), Cu: new Copper(), Zn: new Zinc(),
} as const;
