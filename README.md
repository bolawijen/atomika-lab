# atomika-lab

A Bun TypeScript monorepo for chemical, biochemical, biological and pharmacological simulations.

## Setup

```bash
bun install
bun run check
bun test
```

Run the integrated demonstrations with:

```bash
bun run index.ts
```

## Use case: glyoxylic-acid hair straightening

```bash
bun run example:glyoxylic-acid
```

The example models an absorbed glyoxylate load entering the metabolic pool, the HAO1, AGXT, GRHPR and LDH branches, and idealized calcium-oxalate supersaturation. PLP availability represents the active vitamin B6 cofactor used by AGXT. Thiamine is not represented as an AGXT cofactor.

Exposure uptake, heating at the hair iron, renal clearance, urine chemistry beyond the supplied concentrations, and clinical kidney injury are not inferred by this pathway model. The example values are illustrative, not measured human doses or a clinical prediction.

Scientific references:
- [Human glyoxylate metabolism revisited (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11670150/)
- [ANSES: glyoxylic acid in hair-straightening products (23 January 2025)](https://www.anses.fr/en/news/alert-confirmed-glyoxylic-acid-hair-straightening-products)
- [Hair straightening and acute kidney injury: case series (2025)](https://pubmed.ncbi.nlm.nih.gov/40875963/)
- [Calcium oxalate monohydrate solubility data](https://discovery.ucl.ac.uk/id/eprint/1317927/)
