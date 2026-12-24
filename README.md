<p align="center">
  <img src="https://raw.githubusercontent.com/Dexter-DAO/dexter-x402-sdk/main/assets/dexter-wordmark.svg" alt="Dexter" width="240">
</p>

<h1 align="center">The AI Balance Sheet</h1>

<p align="center">
  Who bears the losses if financing for AI data centers dries up? Follow the contracts between seven sectors in a 3D model based on 51 SEC filings.
</p>

<p align="center">
  <a href="https://stress.dexter.cash"><strong>Open The AI Balance Sheet</strong></a> ·
  <a href="https://dexter.cash">Dexter</a> ·
  <a href="https://github.com/Dexter-DAO/dexter-article-evidence">Research &amp; Evidence</a> ·
  <a href="https://dexter.cash/papers">Public Filings</a>
</p>

<p align="center">
  <img src="docs/walkthrough.png" alt="The first walkthrough step shows the companies financing the AI buildout in 2026." width="100%">
</p>

## Start at the table

Choose **Next** to move from the signed contracts in 2026 to a credit crunch in 2028. The large number shows total modeled losses for 2026–2032. The year on the timeline controls what you see on the table. Click a building or a sector label to read its filing figures and see the ratios behind its warning.

**Skip**, **Explore** or **Esc** leaves you at the current step. You can also take over by dragging the scene, changing the credit rules or picking a year. The app remembers dismissal for this tab. **Walkthrough** starts the five steps again with the original credit crunch settings.

**Share** copies the current settings into a link. Any URL with a query string opens directly, including [the 2032 Loss Basement with Dexter](https://stress.dexter.cash/?s=T2&r=cf2_full_dexter&y=2032&view=basement). The credit rule IDs remain `baseline`, `cf1_micro_only` and `cf2_full_dexter`.

<p align="center">
  <img src="docs/diorama-2028-peak.png" alt="In 2028, Oracle's credit line freezes and insurers lose $18B in capital." width="100%">
</p>

---

## Credit rules

Under **Today**, each lender sets terms separately. **Uncapped Credit** lets suppliers borrow faster, but several lenders can rely on the same guarantee. **With Dexter**, lenders share one limit on each backer's commitments and reserves earn Treasury interest.

The 2025–2026 builds and signed 2026–2027 orders stay fixed. New credit rules take effect in 2027. The model sets the cap using December 2026 balance sheets before running any scenario.

| Credit rules | T1–T5 expected capacity | T1–T5 expected losses | Loss per GW | 500 simulations: mean loss (median / 90th percentile) | Broadcom / NVIDIA breach rates | Lower losses than Today |
| --- | ---: | ---: | ---: | :---: | :---: | ---: |
| **Today** | 96.23 GW | $360.53B | $3.546B | $275.04B ($221.11B / $490.41B) | 4.2% / 4.8% | Reference |
| **Uncapped Credit** | 100.78 GW | $416.10B | $3.973B | $302.78B ($237.13B / $556.51B) | 9.6% / 11.6% | 0/500 |
| **With Dexter** | 94.73 GW | $259.73B | $2.775B | $205.97B ($179.14B / $336.56B) | 0.0% / 0.2% | 500/500 |

The first three columns of results weight the five presets by their probabilities. Loss per GW averages each scenario's loss per GW. The last three columns use a separate set of 500 simulations. Select the large loss figure to see those results.

In the walkthrough's **T2 Credit Crunch**, losses rise by $112.0B with Uncapped Credit and fall by $112.7B with Dexter, both compared with Today. Dexter matches today's capacity in T2, T3 and T5, adds 1.36 GW in T1 and reduces construction from 120.00 to 90.45 GW in the T4 overbuilding crash.

---

## Reading the buildings

The lines on the table trace payments and purchase orders. Arcs above it show loan guarantees. Under Uncapped Credit the arcs split into competing claims. With Dexter the green bands show guarantees that share a limit.

- Red cracks appear on Broadcom (AVGO) or NVIDIA (NVDA) when the company fails its modeled solvency test. The tests cover 2027–28 for Broadcom and 2029–30 for NVIDIA.
- Oracle's twin towers close their shutters when interest coverage falls below 3.0x and its $10B credit line freezes.
- The glass tank beside Applied Digital shows the share of Delta Forge's $989M reserve still in escrow. CoreWeave's building contracts when lenders cut its loan.
- The lights at the labs track spending on computing power. The cash label shows how much Anthropic has left.
- The shutters at Apollo and Athene show rising capital requirements. Dark floors show how much capital insurers lose.
- The banks' label shows available cash. Across the table, power lines turn amber when costs pass to electricity customers.

### Loss Basement

Choose **Loss Basement** or drag below the horizon. Each tower hangs under a sector. Its floors show annual losses from 2026 through the selected year. All seven towers use the same dollar scale.

**Today:** T2 losses reach $454.5B by 2032. The largest annual hit to insurer capital is $18.0B.

<p align="center">
  <img src="public/og-preview.png" alt="The Loss Basement shows $454.5B of losses under today's rules, including $127.0B for neoclouds." width="100%">
</p>

**With Dexter:** Losses fall to $341.8B. The largest annual hit to insurer capital falls to $14.7B.

<p align="center">
  <img src="docs/loss-basement-full-dexter.png" alt="With Dexter, the loss towers shrink and the total falls by $112.7B." width="100%">
</p>

---

## Break Broadcom

Open **Controls** and choose **Break Broadcom**. The app selects T2 Credit Crunch, Uncapped Credit and 2028, then opens the chipmakers' filing drawer. Compare Broadcom's binding chip orders of $123.82B over 24 months with its cash and borrowing capacity.

Move **AI revenue vs. forecast** one step below and above 1.00x. Broadcom stays solvent at 0.95x, fails its test at 1.00x and returns to solvency at 1.05x. The reversal comes from the model's 2027 limit on available cash.

---

## Mobile Layout

Tap a building for its filings. The sliders icon at the bottom left opens Controls. The row above the years lets you switch credit rules and camera views without leaving the scene.

<p align="center">
  <img src="docs/mobile-views.png" alt="iPhone views of Diorama, Loss Basement, and Top-Down Map on stress.dexter.cash" width="100%">
</p>

---

## Parity Verification

The parity script compares `src/engine/simulationEngine.ts` with the Track `15.3 v3.1` Python reference for five scenarios and three sets of credit rules. It reads the bundled results in `scripts/parity-reference-track15.3-v3.1.json`:

```bash
npm install
npm run verify:parity
```

Expected result: `15/15` trajectory-regimes pass with `maxLossDiff=$0.0000B`, `maxGwDiff=0.0000 GW`, `maxAvgoDiff=0.0000`, and `maxNvdaDiff=0.0000`. Pass `DEXTER_THESIS_PATH=/path/to/dexter-thesis` to verify directly against a local Python research checkout.

---

## Local Development

Requires Node 20+. All calculations run locally in the browser with no backend or API keys.

```bash
npm install
npm run dev       # Local server at http://127.0.0.1:4173
npm run build     # Type-check (tsc -b) and production bundle into dist/
```

Static production assets in `dist/` deploy directly to nginx, Cloudflare Pages, or Vercel (`vercel.json` included). Social previews use `/og-preview.png` and `/og-preview.mp4` (`1600x900`).

---

## Scope and Disclosure

- **Evidence Boundary:** Contract terms, maturities, escrow locks, guarantees, and covenants are extracted from 60 SHA-256-verified documents across 51 SEC EDGAR filings through December 2026. All 2026-2032 trajectories, losses, insurer drains, and counterfactual deltas are modeled projections conditional on stated parameters, not investment advice or audited statements.
- **No Market Positions:** Dexter Labs Corporation holds no short positions, options, credit default swaps, or active directional bets in any issuer analyzed.
- **Company Marks:** Company names, tickers, and schematic architectural silhouettes identify public issuers analyzed from SEC filings strictly for research visualization; no affiliation or endorsement is implied.
