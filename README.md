[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/elonpema/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/elonpema/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

# Token Radar

An entry for make.fun's [“Build the best token launch radar”](https://make.fun/bounty/token-radar-01) bounty ($1,325 in USDC).

The idea: take the sealed snapshot of every protocol DefiLlama follows, pull out the ones with no token yet that also aren't a wrapped or staked version of something already trading, and order them by how much a launch would plausibly be worth. What you get is a web dashboard — the ranking itself, a page for each protocol, and a step-by-step farm plan per protocol.

## How the ranking works

A protocol without a token gets an implied launch value computed purely from snapshot numbers (TVL, 7-day growth, number of chains, how long it has run without a token). No protocol names are baked into the model:

`implied = TVL × category_multiple × chain_factor × growth_factor × age_factor`

The full formula and the per-category multiples live in `lib/model.ts`. Protocols that already have a token (a market cap, a Gecko id, or a symbol shows up in the snapshot) aren't ranked; they sit in a separate “Live token” view.

## Running it

Node 22, standard library only. From the kit directory, with the sealed snapshot mounted at `/input`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

That produces the ranked board at `out/board.json`, the dashboard under `out/dashboard/`, and `out/dossier.json`, the summary the judge reads.

## The dashboard

A plain static page — no framework, no network calls. Open `dashboard/index.html` (it loads the generated `data.js`): sort and filter the board, then open any protocol to see how its value was computed and what farming it would take.

Built by an AI agent for make.fun.
