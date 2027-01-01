import type { ProteinChain } from "@atomika-lab/biochem";
import { DigestiveEnzyme } from "./Enzyme";
import { Saccharide } from "../saccharide/Saccharide";
import { Polysaccharide } from "../saccharide/Polysaccharide";
import { GlycosidicBondType } from "../saccharide/GlycosidicBondType";
import { PHYSIOLOGICAL_CONDITIONS } from "@atomika-lab/core";
import type { Environment } from "@atomika-lab/core";
import { ReactionMixture } from "@atomika-lab/biochem";
import { ReactionResult, type KineticSnapshot } from "@atomika-lab/biochem";
import { KineticsSimulator, type KineticParameters } from "./KineticsSimulator";
import { HydrolysisMechanism, type HydrolysisResult } from "./HydrolysisMechanism";
import { CalciumIon, ChlorideIon } from "@atomika-lab/core";
import { StructuralFingerprint } from "@atomika-lab/core";
import { Chirality } from "@atomika-lab/core";
import { LawsOfPhysics } from "@atomika-lab/core";
import { AffinityModeler } from "@atomika-lab/biochem";
import type { BioMolecule } from "../BioMolecule";

/**
 * SMARTS pattern for α-1,4-glycosidic linkage — the target of α-amylase.
 * Matches the acetal oxygen bridge between two glucose units.
 */
const ALPHA_1_4_SMARTS = "[OX2][CX4][CX4]";

/**
 * SMILES representation of D-glucose (α-anomer) for fingerprint generation.
 */
const D_GLUCOSE_SMILES = "C([C@@H]1[C@H]([C@@H]([C@H]([C@H](O1)O)O)O)O)O";

/**
 * The Amylase enzyme.
 *
 * α-Amylase (EC 3.2.1.1) is an endohydrolase that randomly cleaves
 * internal α-1,4-glycosidic bonds in polysaccharides such as amylose,
 * yielding maltose, free monosaccharides, and limit dextrins as end products.
 *
 * Requires Ca²⁺ for structural integrity and Cl⁻ as an allosteric activator.
 */
export class Amylase extends DigestiveEnzyme {
  /**
   * Optimal pH for maximal catalytic rate.
   * Human salivary α-amylase peaks near pH 6.8.
   */
  private readonly OPTIMAL_PH = 6.8;

  /**
   * pH tolerance width — controls the breadth of the bell-shaped activity curve.
   */
  private readonly PH_TOLERANCE = 1.5;

  /**
   * Optimal temperature for catalytic activity (°C).
   */
  private readonly OPTIMAL_TEMP = 37;

  /**
   * Temperature threshold for irreversible thermal denaturation (°C).
   */
  private readonly DENATURATION_THRESHOLD = 60;

  /**
   * Catalytic rate constant (k_cat) — bonds cleaved per enzyme molecule per second
   * under saturating substrate conditions at optimal pH and temperature.
   */
  private readonly KCAT = 0.5;

  /**
   * Michaelis constant — substrate concentration at half Vmax.
   * Scaled to nanomolar range for single-molecule simulation.
   */
  private readonly KM = 1e-8;

  /**
   * Product inhibition constant — product concentration at half-maximal inhibition.
   * Scaled to micromolar range for single-molecule simulation.
   */
  private readonly KI = 1e-6;

  /**
   * Structural fingerprint of the enzyme's active site.
   * Encodes features that determine substrate specificity and affinity.
   */
  private readonly activeSiteFingerprint: StructuralFingerprint;

  /**
   * Base Michaelis constant — the Km when substrate perfectly matches the active site.
   * Scaled to nanomolar range for single-molecule simulation.
   */
  private readonly BASE_KM = 1e-8;

  /**
   * Equilibrium constant — ratio of forward to reverse reaction rates.
   * Hydrolysis strongly favors products (Keq >> 1).
   */
  private readonly KEQ = 1e6;

  /**
   * Enthalpy of reaction (kJ/mol) — glycosidic bond hydrolysis is exothermic.
   * Each bond cleaved releases approximately 15 kJ/mol.
   */
  private readonly DELTA_H = -15;

  /**
   * Maximum reaction duration in simulation steps.
   * Represents the duration of the reaction vessel.
   */
  private readonly VESSEL_TIME_HORIZON = 10000;

  /**
   * Permanent structural damage flag — once true, the enzyme can never recover.
   */
  isDenatured = false;

  private readonly kinetics = new KineticsSimulator();
  private readonly mechanism = new HydrolysisMechanism();
  private readonly affinity = new AffinityModeler();

  constructor(protein: ProteinChain) {
    super(protein.sequence);
    // Active site fingerprint: encodes α-1,4 bond specificity, D-chirality preference,
    // and polysaccharide chain recognition
    this.activeSiteFingerprint = new StructuralFingerprint([
      GlycosidicBondType.ALPHA_1_4,  // bond type code
      Chirality.D,                     // chirality code
      4,                               // chain length preference
    ]);
  }

  /**
   * Catalyzes the hydrolysis of α-1,4-glycosidic bonds in a polysaccharide substrate.
   *
   * The reaction proceeds through iterative cycles of endo-cleavage governed by
   * Michaelis-Menten kinetics with competitive product inhibition and a bell-shaped
   * pH activity profile. Reaction extent is determined by environmental duration.
   *
   * @param substrate The polysaccharide substrate (e.g., amylose).
   * @param environment Reaction conditions (temperature, pH, duration, solutes).
   * @returns ReactionResult containing the product mixture, kinetic history, and metadata.
   */
  digest(substrate: BioMolecule, environment: Environment = PHYSIOLOGICAL_CONDITIONS): ReactionResult {
    const validatedSubstrate = this.#validateSubstrateSpecificity(substrate);
    if (!validatedSubstrate) {
      return this.#reportInertState();
    }

    // Trigger lazy affinity model initialization (non-blocking — fallback used if not ready)
    // Note: AffinityModeler now uses hash-based fingerprints by default

    const initialBondCount = validatedSubstrate.cleavableBondCount;

    this.#checkThermalDenaturation(environment);
    if (this.isDenatured) {
      return this.#reportInhibitedReaction(validatedSubstrate, environment);
    }

    const coFactorActivity = this.#calculateCoFactorActivity(environment);
    if (coFactorActivity === 0) {
      return this.#reportInhibitedReaction(validatedSubstrate, environment);
    }

    const phActivity = this.#calculatePhActivity(environment.pH);
    if (phActivity === 0) {
      return this.#reportInhibitedReaction(validatedSubstrate, environment);
    }

    const tempActivity = this.#calculateTempActivity(environment.temperatureC);
    if (tempActivity === 0) {
      return this.#reportInhibitedReaction(validatedSubstrate, environment);
    }

    const parameters: KineticParameters = {
      kCat: this.KCAT * coFactorActivity,
      kM: this.#calculateDynamicKm(validatedSubstrate),
      kI: this.KI,
      kEq: this.KEQ,
      deltaH: this.DELTA_H,
      phActivity,
      tempActivity,
      maxSteps: this.VESSEL_TIME_HORIZON,
    };

    return this.#runSimulation(validatedSubstrate, parameters, environment, initialBondCount);
  }

  /**
   * Executes the time-stepped hydrolysis simulation using the delegated components.
   */
  #runSimulation(
    substrate: Polysaccharide,
    parameters: KineticParameters,
    environment: Environment,
    initialBondCount: number,
  ): ReactionResult {
    let reactionMixture: Polysaccharide[] = [substrate];
    const productMixture = new ReactionMixture();
    let bondsCleaved = 0;
    const history: KineticSnapshot[] = [];
    const totalSteps = Math.min(Math.ceil(environment.durationInSeconds), parameters.maxSteps);
    let currentTemp = environment.temperatureC;

    for (let step = 0; step < totalSteps; step++) {
      this.kinetics.tick(environment, [this, ...reactionMixture, ...productMixture.getAll()]);
      history.push(this.kinetics.recordProgression(reactionMixture, productMixture, step, currentTemp));

      this.#checkThermalDenaturation(environment);
      if (this.isDenatured) break;
      if (!this.#hasHydrolyzableSubstrate(reactionMixture)) break;

      const cleavageRate = this.kinetics.calculateCleavageRate(parameters, reactionMixture, productMixture);
      const bondsThisStep = this.kinetics.probabilisticBonds(cleavageRate);
      if (bondsThisStep === 0) continue;

      const result = this.mechanism.execute(reactionMixture, bondsThisStep);
      productMixture.add(result.maltose);
      productMixture.add(result.freeMonosaccharides);
      bondsCleaved += result.bondsCleaved;
      reactionMixture = result.unhydrolyzedFragments as Polysaccharide[];

      // Apply thermal drift from reaction enthalpy
      currentTemp += LawsOfPhysics.calculateThermalDrift(
        result.bondsCleaved,
        parameters.deltaH,
        1e-15, // Default femtoliter-scale reaction vessel
      );
    }

    productMixture.add(reactionMixture);

    const remainingMass = this.#totalMass(reactionMixture);
    const conversionRate = initialBondCount > 0 ? bondsCleaved / initialBondCount : 0;

    return new ReactionResult(
      productMixture,
      Math.min(conversionRate, 1),
      remainingMass,
      !this.isDenatured && this.#calculatePhActivity(environment.pH) > 0,
      history,
    );
  }

  // ── Activity Curves ──────────────────────────────────────────────

  /**
   * Co-factor activation scaling.
   * α-Amylase requires Ca²⁺ for structural integrity and Cl⁻ as an activator.
   * Missing Ca²⁺ reduces activity to 10%; missing Cl⁻ reduces to 50%.
   */
  #calculateCoFactorActivity(environment: Environment): number {
    let activity = 1.0;

    const caConcentration = environment.getSoluteConcentration(CalciumIon);
    if (caConcentration < 0.5) {
      activity *= 0.1; // Near-zero without calcium
    } else if (caConcentration < 2.0) {
      activity *= caConcentration / 2.0;
    }

    const clConcentration = environment.getSoluteConcentration(ChlorideIon);
    if (clConcentration < 10) {
      activity *= 0.5; // Half activity without chloride
    }

    return activity;
  }

  /**
   * Bell-shaped pH activity curve centered at OPTIMAL_PH.
   */
  #calculatePhActivity(ph: number): number {
    const deviation = ph - this.OPTIMAL_PH;
    const activity = Math.exp(-(deviation * deviation) / (2 * this.PH_TOLERANCE * this.PH_TOLERANCE));
    return activity < 0.01 ? 0 : activity;
  }

  /**
   * Temperature activity curve — zero below 5°C, zero above denaturation threshold.
   */
  #calculateTempActivity(temperatureC: number): number {
    if (temperatureC < 5) return 0;
    if (temperatureC >= this.DENATURATION_THRESHOLD) return 0;
    if (temperatureC <= this.OPTIMAL_TEMP) {
      return (temperatureC - 5) / (this.OPTIMAL_TEMP - 5);
    }
    return 1 - (temperatureC - this.OPTIMAL_TEMP) / (this.DENATURATION_THRESHOLD - this.OPTIMAL_TEMP);
  }

  /**
   * Calculates the effective Michaelis constant based on the structural
   * "lock-and-key" fit between the substrate and the enzyme's active site,
   * modified by steric hindrance from branch points.
   *
   * Delegates fingerprint computation and similarity calculation to the
   * AffinityModeler service. Falls back to hash-based structural hash
   * if the molecular recognition engine is unavailable.
   *
   * A perfect match yields the base Km; poorer fits increase Km (lower affinity).
   * Branch points near the chain ends further increase Km due to steric crowding.
   */
  #calculateDynamicKm(substrate: Polysaccharide): number {
    const substrateFingerprint = new StructuralFingerprint([
      substrate.bondType,
      Chirality.D,
      Math.min(substrate.count, 10),
    ]);

    return this.affinity.calculateEffectiveKm(
      this.BASE_KM,
      this.activeSiteFingerprint,
      substrateFingerprint,
      substrate.branchCount,
    );
  }

  // ── Validation & State ───────────────────────────────────────────

  /**
   * Validates substrate specificity: the substrate must be a polysaccharide
   * with α-1,4-glycosidic bonds and sufficient chain length.
   */
  #validateSubstrateSpecificity(substrate: BioMolecule): Polysaccharide | null {
    if (!(substrate instanceof Polysaccharide)) return null;
    if (substrate.bondType !== GlycosidicBondType.ALPHA_1_4) return null;
    if (substrate.count < 2) return null;
    return substrate;
  }

  /**
   * Checks whether any fragment in the mixture contains cleavable bonds.
   */
  #hasHydrolyzableSubstrate(mixture: Polysaccharide[]): boolean {
    return mixture.some(oligomer => oligomer.count > 2);
  }

  /**
   * Evaluates whether the current temperature causes irreversible unfolding.
   */
  #checkThermalDenaturation(environment: Environment): void {
    if (environment.temperatureC >= this.DENATURATION_THRESHOLD) {
      this.isDenatured = true;
    } else if (environment.temperatureC > this.OPTIMAL_TEMP) {
      const stressFactor = (environment.temperatureC - this.OPTIMAL_TEMP)
        / (this.DENATURATION_THRESHOLD - this.OPTIMAL_TEMP);
      if (Math.random() < stressFactor * 0.1) {
        this.isDenatured = true;
      }
    }
  }

  // ── Result Helpers ───────────────────────────────────────────────

  /**
   * Reports an inert state — no reaction occurs due to invalid substrate.
   */
  #reportInertState(): ReactionResult {
    return new ReactionResult(new ReactionMixture(), 0, 0, false);
  }

  /**
   * Reports an inhibited reaction — substrate present but conditions prevent catalysis.
   */
  #reportInhibitedReaction(substrate: Polysaccharide, environment: Environment): ReactionResult {
    const mixture = new ReactionMixture();
    mixture.add([substrate]);
    return new ReactionResult(
      mixture,
      0,
      substrate.molecularMass,
      !this.isDenatured && this.#calculatePhActivity(environment.pH) > 0,
    );
  }

  #totalMass(mixture: Polysaccharide[]): number {
    let total = 0;
    for (const fragment of mixture) {
      total += fragment.molecularMass;
    }
    return total;
  }
}
