import { describe, expect, test } from "bun:test";
import {
  ChemicalMixture, Environment, HydrogenPeroxide, MolecularOxygen,
  Proton, Water, CalciumIon, CalciumOxalateMonohydrate,
} from "@atomika-lab/core";
import { ProteinChain } from "./ProteinChain";
import {
  Alanine, FlavinMononucleotide, Glycine, Glycolate, Glyoxylate,
  GlyoxylateHydrate, GlyoxylicAcid, NADPH, NADPPlus, Oxalate,
  Pyruvate, Pyridoxal5Phosphate,
} from "./metabolites/GlyoxylateMetabolites";
import {
  CalciumOxalateMonohydrateFormation, GlycolateOxidationByHAO1,
  GlyoxylateDismutationByLDH, GlyoxylateHydration,
  GlyoxylateReductionByGRHPR, GlyoxylateTransaminationByAGXT,
  GlyoxylicAcidDissociation,
} from "./reactions/GlyoxylateReactions";
import {
  AlanineGlyoxylateAminotransferase, GlycolateOxidase,
  GlyoxylateReductaseHydroxypyruvateReductase, LactateDehydrogenase,
} from "./enzyme/GlyoxylateEnzymes";
import { ReactionVessel } from "./ReactionVessel";

function createNetwork() {
  const acid = new GlyoxylicAcid();
  const glyoxylate = new Glyoxylate();
  const proton = new Proton();
  const water = new Water();
  const hydrate = new GlyoxylateHydrate();
  const glycolate = new Glycolate();
  const oxygen = new MolecularOxygen();
  const peroxide = new HydrogenPeroxide();
  const alanine = new Alanine();
  const glycine = new Glycine();
  const pyruvate = new Pyruvate();
  const nadph = new NADPH();
  const nadp = new NADPPlus();
  const oxalate = new Oxalate();
  const calcium = new CalciumIon();
  const solid = new CalciumOxalateMonohydrate();

  return {
    acid, glyoxylate, proton, water, hydrate, glycolate, oxygen, peroxide,
    alanine, glycine, pyruvate, nadph, nadp, oxalate, calcium, solid,
    reactions: [
      new GlyoxylicAcidDissociation(acid, glyoxylate, proton),
      new GlyoxylateHydration(glyoxylate, water, hydrate),
      new GlycolateOxidationByHAO1(glycolate, oxygen, glyoxylate, peroxide),
      new GlyoxylateTransaminationByAGXT(glyoxylate, alanine, glycine, pyruvate),
      new GlyoxylateReductionByGRHPR(glyoxylate, nadph, proton, glycolate, nadp),
      new GlyoxylateDismutationByLDH(hydrate, glyoxylate, glycolate, oxalate, proton),
      new CalciumOxalateMonohydrateFormation(calcium, oxalate, water, solid),
    ],
  };
}

describe("glyoxylate reaction network", () => {
  test("all reaction equations conserve each element and net charge", () => {
    const network = createNetwork();
    for (const reaction of network.reactions) {
      expect(() => reaction.assertBalanced()).not.toThrow();
      expect([...reaction.getAtomBalance().values()].every(value => value === 0)).toBe(true);
      expect(reaction.getChargeBalance()).toBe(0);
    }
  });

  test("HAO1 consumes glycolate and oxygen and produces glyoxylate and peroxide", () => {
    const network = createNetwork();
    const enzyme = new GlycolateOxidase(new ProteinChain(), new FlavinMononucleotide());
    const mixture = new ChemicalMixture();
    mixture.add(network.glycolate, 2e-6);
    mixture.add(network.oxygen, 2e-6);
    const vessel = new ReactionVessel(new Environment({ temperatureC: 37, pH: 7.2 }));

    enzyme.catalyze(network.reactions[2]!, vessel, mixture, 0.5e-6);

    expect(mixture.getAmount(network.glycolate)).toBeCloseTo(1.5e-6);
    expect(mixture.getAmount(network.oxygen)).toBeCloseTo(1.5e-6);
    expect(mixture.getAmount(network.glyoxylate)).toBeCloseTo(0.5e-6);
    expect(mixture.getAmount(network.peroxide)).toBeCloseTo(0.5e-6);
  });

  test("AGXT uses bound PLP as a cofactor, not a net reactant", () => {
    const network = createNetwork();
    const plp = new Pyridoxal5Phosphate();
    const enzyme = new AlanineGlyoxylateAminotransferase(new ProteinChain(), plp);
    const mixture = new ChemicalMixture();
    mixture.add(network.glyoxylate, 1e-6);
    mixture.add(network.alanine, 1e-6);
    const vessel = new ReactionVessel(new Environment({ temperatureC: 37, pH: 7.2 }));

    enzyme.catalyze(network.reactions[3]!, vessel, mixture, 0.25e-6);

    expect(mixture.getAmount(network.glycine)).toBeCloseTo(0.25e-6);
    expect(mixture.getAmount(network.pyruvate)).toBeCloseTo(0.25e-6);
    expect(plp.state).toBeNull();
    enzyme.onTimeSecondChanged(new Environment({ temperatureC: 37, pH: 7.2 }));
    expect(plp.state?.elapsedSeconds).toBe(1);
  });

  test("GRHPR consumes NADPH and produces NADP+ while reducing glyoxylate", () => {
    const network = createNetwork();
    const enzyme = new GlyoxylateReductaseHydroxypyruvateReductase(new ProteinChain());
    const mixture = new ChemicalMixture();
    mixture.add(network.glyoxylate, 1e-6);
    mixture.add(network.nadph, 1e-6);
    mixture.add(network.proton, 1e-6);
    const vessel = new ReactionVessel(new Environment({ temperatureC: 37, pH: 7.2 }));

    enzyme.catalyze(network.reactions[4]!, vessel, mixture, 0.4e-6);

    expect(mixture.getAmount(network.glycolate)).toBeCloseTo(0.4e-6);
    expect(mixture.getAmount(network.nadp)).toBeCloseTo(0.4e-6);
    expect(mixture.getAmount(network.nadph)).toBeCloseTo(0.6e-6);
  });

  test("LDH-associated dismutation produces glycolate and oxalate", () => {
    const network = createNetwork();
    const enzyme = new LactateDehydrogenase(new ProteinChain());
    const mixture = new ChemicalMixture();
    mixture.add(network.hydrate, 1e-6);
    mixture.add(network.glyoxylate, 1e-6);
    const vessel = new ReactionVessel(new Environment({ temperatureC: 37, pH: 7.2 }));

    enzyme.catalyze(network.reactions[5]!, vessel, mixture, 0.25e-6);

    expect(mixture.getAmount(network.glycolate)).toBeCloseTo(0.25e-6);
    expect(mixture.getAmount(network.oxalate)).toBeCloseTo(0.25e-6);
    expect(mixture.getAmount(network.proton)).toBeCloseTo(0.25e-6);
  });

  test("enzyme substrate specificity rejects other enzyme reactions", () => {
    const network = createNetwork();
    const enzyme = new GlycolateOxidase(new ProteinChain(), new FlavinMononucleotide());
    const vessel = new ReactionVessel(new Environment({ temperatureC: 37, pH: 7.2 }));
    expect(() => enzyme.catalyze(network.reactions[3]!, vessel, new ChemicalMixture(), 0)).toThrow(TypeError);
  });

  test("insufficient reactants reject execution without partial mutation", () => {
    const network = createNetwork();
    const mixture = new ChemicalMixture();
    mixture.add(network.glycolate, 1e-6);
    const vessel = new ReactionVessel(new Environment({ temperatureC: 37, pH: 7.2 }));

    expect(() => vessel.applyReaction(network.reactions[2]!, mixture, 0.5e-6)).toThrow(RangeError);
    expect(mixture.getAmount(network.glycolate)).toBe(1e-6);
    expect(mixture.getAmount(network.oxygen)).toBe(0);
  });

  test("rate prediction is unavailable without measured activation energy", () => {
    const network = createNetwork();
    expect(() => network.reactions[2]!.calculateRateConstant(310.15, 1e6)).toThrow();
  });
});
