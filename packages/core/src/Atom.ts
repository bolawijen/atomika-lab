import { Matter } from "./Matter";

export interface AtomicParameters {
  name: string;
  symbol: string;
  protonCount: number;
  mass: number;
  charge?: number;
  valence?: number;
  oxidationStates?: number[];
  coordinationNumbers?: number[];
  ionizationEnergy?: number;
  vanDerWaalsRadius?: number;
}

/** A physical atom. Concrete chemical elements extend this class. */
export class Atom extends Matter {
  name: string;
  symbol: string;
  protonCount: number;
  mass: number;
  charge: number;
  valence?: number;
  readonly oxidationStates?: number[];
  readonly coordinationNumbers?: number[];
  readonly ionizationEnergy?: number;
  readonly vanDerWaalsRadius?: number;

  constructor(params: AtomicParameters) {
    super();
    this.name = params.name;
    this.symbol = params.symbol;
    this.protonCount = params.protonCount;
    this.mass = params.mass;
    this.charge = params.charge ?? 0;
    this.valence = params.valence;
    this.oxidationStates = params.oxidationStates;
    this.coordinationNumbers = params.coordinationNumbers;
    this.ionizationEnergy = params.ionizationEnergy;
    this.vanDerWaalsRadius = params.vanDerWaalsRadius;
  }

  get neutronCount(): number {
    return Math.round(this.mass - this.protonCount);
  }
}
