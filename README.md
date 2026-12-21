# tommanmaz.github.io

Source of <https://tommanmaz.github.io>: Tommaso Mannelli Mazzoli's homepage
and two benchmark collections for combinatorial optimization. The site is
static (plain HTML, CSS and JavaScript, no build step) and is served by
GitHub Pages from `main`.

## Benchmark collections

| Collection | Start here | Contents |
|---|---|---|
| **BDSP**, the Bus Driver Scheduling Problem | [bdsp.html](https://tommanmaz.github.io/bdsp.html) | 285 instances (65 realistic, 220 synthetic), best known solutions, lower bounds, an in-browser validator |
| **QAP**, the Quadratic Assignment Problem | [qap.html](https://tommanmaz.github.io/qap.html) | An unofficial, verified update of the [QAPLIB](https://doi.org/10.7488/ds/3428) tables: 136 instances with best known values, a permutation for each, optimality status and lower bounds |

Both collections are also plain files with stable URLs, described under
"Data Access" on each collection page.

## Where the data are

BDSP:

- `data/instances.json`: index of all instances (generated; do not edit).
- `downloads/instances/<name>.json`: instance definitions.
- `sols/<name>.csv`: best archived solution of each instance that has one.
- `bounds/lower_bounds.json`: lower bounds computed outside the original pipeline.
- `submissions/accepted.json`: record of accepted community solutions.

QAP:

- `data/qap_ledger.json`: the source of truth, edited by hand.
- `data/qap_instances.json`: index generated from the ledger (do not edit).
- `downloads/qap/instances/<name>.dat`: official QAPLIB instance files, unchanged.
- `downloads/qap/solutions/<name>.sln`: one verified permutation per instance.

## Checking the data yourself

The checks need Python and Node.js (CI uses Python 3.11 and Node.js 24), and
no other setup except one Python package for the BDSP validator:

```bash
pip install sortedcontainers
```

QAP: recompute every best known value from its permutation, and check the
browser code against the published values.

```bash
python scripts/build_qap_data.py
node scripts/qap_parity_test.js
```

BDSP: check the JavaScript validator against the stored results and against
the Python reference validator, also on infeasible solutions.

```bash
node scripts/parity_test.js --python
node scripts/fuzz_parity.js --seed 42 --per-instance 12
```

The same checks run in GitHub Actions (`.github/workflows/`).

To browse the site locally:

```bash
python -m http.server 8000
```

## Contributing a better solution

- **BDSP**: [open a submission issue](https://github.com/TomManMaz/tommanmaz.github.io/issues/new?template=new-bks.yml)
  with your solution CSV. A bot validates it and, if it is feasible and
  strictly better, publishes it with credit to your GitHub account. See the
  [submission guide](submissions/README.md).
- **QAP**: [open a QAP issue](https://github.com/TomManMaz/tommanmaz.github.io/issues/new?template=new-qap-bks.yml)
  with the permutation, or with the reference for a new proof or lower
  bound. These are reviewed by hand.

## Citing

Each collection's landing page has a "How to Cite" section:
[BDSP](https://tommanmaz.github.io/bdsp.html),
[QAP](https://tommanmaz.github.io/qap.html).

## Contact

<tommanmaz.math@gmail.com>
