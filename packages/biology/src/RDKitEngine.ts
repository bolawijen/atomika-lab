import * as initRDKitModule from "@rdkit/rdkit";
import { Atom } from "@atomika-lab/core";

/**
 * RDKit molecule instance interface.
 * Represents a molecular structure managed by the RDKit library.
 */
export interface RDKitMol {
  get_substruct_matches(query: RDKitQmol): number[][];
  get_descriptors(): Record<string, unknown>;
  get_atom_with_idx(index: number): RDKitAtom | null;
  get_morgan_fp(radius: number): Uint8Array;
  delete(): void;
}

/**
 * RDKit query molecule interface for substructure matching.
 */
export interface RDKitQmol {
  delete(): void;
}

/**
 * RDKit atom interface.
 */
export interface RDKitAtom {
  get_chiral_tag(): string;
}

/**
 * RDKit module interface.
 */
export interface RDKitModule {
  get_mol(smiles: string): RDKitMol | null;
  get_qmol(smarts: string): RDKitQmol | null;
  tanimoto_similarity(fp1: Uint8Array, fp2: Uint8Array): number;
}

/**
 * Computational representation of molecular structures and stereochemistry.
 *
 * Provides substructure pattern matching (SMARTS), structural fingerprints
 * (Morgan/ECFP), and stereochemical descriptors for analyzing chemical
 * structures, verifying chirality, and quantifying molecular similarity.
 *
 * Initialized once and shared across all components requiring molecular
 * recognition capabilities.
 */
export class RDKitEngine {
  private static instance: RDKitEngine | null = null;
  private rdkit: RDKitModule | null = null;
  private initialized = false;

  private constructor() {}

  /**
   * Returns the chemical library instance.
   */
  static async getInstance(): Promise<RDKitEngine> {
    if (!RDKitEngine.instance) {
      RDKitEngine.instance = new RDKitEngine();
      await RDKitEngine.instance.initialize();
    }
    return RDKitEngine.instance;
  }

  /**
   * Registers atomic standards and chemical reference data.
   */
  private async initialize(): Promise<void> {
    if (this.initialized) return;
    this.rdkit = await (initRDKitModule as unknown as RDKitModule);
    this.initialized = true;
  }

  /**
   * Creates an RDKit molecule from a SMILES string.
   */
  createMolecule(smiles: string): RDKitMol | null {
    if (!this.initialized) throw new Error("RDKit not initialized");
    return this.rdkit!.get_mol(smiles);
  }

  /**
   * Finds all substructure matches for a SMARTS pattern in the given molecule.
   * Returns a sequence of atomic coordinates for each matched pattern.
   */
  matchSmarts(mol: RDKitMol, smartsPattern: string): number[][] {
    if (!this.initialized) throw new Error("RDKit not initialized");
    const query = this.rdkit!.get_qmol(smartsPattern);
    if (!query) return [];
    const matches = mol.get_substruct_matches(query);
    query.delete();
    return matches;
  }

  /**
   * Computes the Morgan fingerprint (ECFP-like) for a molecule.
   * Returns a binary fingerprint as a Uint8Array.
   */
  getMorganFingerprint(mol: RDKitMol, radius: number = 2): Uint8Array {
    if (!this.initialized) throw new Error("RDKit not initialized");
    return mol.get_morgan_fp(radius);
  }

  /**
   * Computes the Tanimoto similarity between two Morgan fingerprints.
   * Returns a value between 0 (no similarity) and 1 (identical).
   */
  tanimotoSimilarity(fp1: Uint8Array, fp2: Uint8Array): number {
    if (!this.initialized) throw new Error("RDKit not initialized");
    return this.rdkit!.tanimoto_similarity(fp1, fp2);
  }

  /**
   * Counts the number of chiral centers in the molecule.
   */
  countChiralCenters(mol: RDKitMol): number {
    if (!this.initialized) throw new Error("RDKit not initialized");
    const descriptors = mol.get_descriptors();
    return (descriptors.NumChiralCenters as number) || 0;
  }

  /**
   * Checks whether the molecule has the specified chirality at a given atom index.
   */
  getChiralTag(mol: RDKitMol, atomIndex: number): string {
    if (!this.initialized) throw new Error("RDKit not initialized");
    const atom = mol.get_atom_with_idx(atomIndex);
    if (!atom) return "";
    return atom.get_chiral_tag() || "";
  }

  /**
   * Parses a SMILES string and returns the atomic composition as a map.
   * Uses RDKit's formula descriptor for accurate atom counting.
   */
  getAtomicCompositionFromSmiles(smiles: string): Map<Atom, number> {
    if (!this.initialized) throw new Error("RDKit not initialized");
    const mol = this.rdkit!.get_mol(smiles);
    if (!mol) return new Map();

    const descriptors = mol.get_descriptors();
    const formula = (descriptors.formula as string) || "";
    mol.delete();

    return this.#parseFormula(formula);
  }

  /**
   * Returns the accurate molecular weight from RDKit.
   */
  getMolecularWeight(smiles: string): number {
    if (!this.initialized) throw new Error("RDKit not initialized");
    const mol = this.rdkit!.get_mol(smiles);
    if (!mol) return 0;
    const descriptors = mol.get_descriptors();
    const weight = (descriptors.amw as number) || 0;
    mol.delete();
    return weight;
  }

  /**
   * Calculates the LogP (octanol-water partition coefficient) for a molecule.
   * High LogP indicates hydrophobicity (low aqueous solubility).
   */
  getLogP(smiles: string): number | null {
    if (!this.initialized) throw new Error("RDKit not initialized");
    const mol = this.rdkit!.get_mol(smiles);
    if (!mol) return null;
    try {
      const value = mol.get_descriptors().MolLogP;
      return typeof value === "number" && Number.isFinite(value) ? value : null;
    } finally {
      mol.delete();
    }
  }

  /**
   * Parses a chemical formula into an atom count map.
   * E.g., "C6H12O6" → Map{C: 6, H: 12, O: 6}
   */
  #parseFormula(formula: string): Map<Atom, number> {
    const { ELEMENTS } = require("../../Element");
    const counts = new Map<Atom, number>();

    // Match element symbols followed by optional numbers
    const regex = /([A-Z][a-z]?)(\d*)/g;
    let match;

    while ((match = regex.exec(formula)) !== null) {
      const symbol = match[1];
      const count = match[2] ? parseInt(match[2], 10) : 1;

      // Find matching element in our registry
      for (const [, atom] of Object.entries(ELEMENTS)) {
        if ((atom as Atom).symbol === symbol) {
          counts.set(atom as Atom, (counts.get(atom as Atom) || 0) + count);
          break;
        }
      }
    }

    return counts;
  }
}
