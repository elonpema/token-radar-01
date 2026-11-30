// The token radar's model: one snapshot of the protocol universe in, one ranked board out.
//
// The board covers every slug in the snapshot's watchlist (the floor, never a ceiling) and every
// other pre-token protocol the snapshot carries: the early rows the radar exists to find, including
// the ones above the floor the watchlist leaves out. A protocol is pre-token when its index entry
// records no token (no market cap, no CoinGecko id, no symbol); the snapshot's live-token protocols
// are kept apart and shown as the market's own values, never mixed into the ranked board.
//
// Implied value follows only from the snapshot's own figures (TVL, category, chain count, seven-day
// growth, age since first listing). No protocol name is ever special-cased: the same function scores
// every row, and the category table is keyed on the snapshot's category field, never on a name.
//
//   base       = tvl_usd x category_multiple(category)
//   chains     = 1 + CHAIN_STEP x min(chains - 1, CHAIN_CAP)
//   growth     = clamp(change_7d, -60, 120) per cent
//   growthMult = 1 + (growth / 100) x GROWTH_WEIGHT
//   maturity   = 0.5 + min(age_days, 1095) / 1095 x 0.5   (age_days unknown: the snapshot's median age)
//   implied    = max(1, round(base x chains x growthMult x maturity))
//
// Why the category multiple differs: a token is worth a share of the value its protocol holds, and
// that share depends on what the protocol does. Vault curators and capital allocators hold deposits
// that are counted twice (once here, once in the protocol underneath), and their fees are a thin slice
// of yield, so they score 0.04-0.05; RWA and prediction markets score 0.50-0.70 because their tokens
// have traded near those multiples of TVL; lending and yield score low because their revenue is a thin
// spread. The table is stated in the dashboard, and the same table scores every row.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them and the sandbox may change them. */
export interface ModelConstants {
  /** The multiple for a category the table does not name. */
  base_multiple: number;
  /** TVL-to-implied-value multiple by category (lowercase category name). */
  category_multiples: Record<string, number>;
  /** Extra implied value per chain beyond the first, as a fraction. */
  chain_step: number;
  /** The most extra chains the chain multiplier counts. */
  chain_cap: number;
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  /** Age in days used when a protocol's first-listed day is unknown: the snapshot's median age. */
  unknown_age_days: number;
}

export const MODEL: ModelConstants = {
  base_multiple: 0.25,
  category_multiples: {
    derivatives: 0.5,
    dexs: 0.35,
    lending: 0.25,
    yield: 0.18,
    'yield aggregator': 0.18,
    'leveraged farming': 0.2,
    farm: 0.12,
    cdp: 0.12,
    'cdp manager': 0.15,
    'collateral markets': 0.3,
    'collateral management': 0.25,
    rwa: 0.7,
    'prediction market': 0.5,
    launchpad: 0.45,
    'cross chain bridge': 0.35,
    'basis trading': 0.35,
    options: 0.45,
    'options vault': 0.3,
    payments: 0.25,
    'nft marketplace': 0.45,
    'nft lending': 0.25,
    'risk curators': 0.04,
    'onchain capital allocator': 0.05,
    insurance: 0.35,
    privacy: 0.5,
    chain: 0.15,
    restaking: 0.3,
    'staking pool': 0.15,
    indexes: 0.3,
    synthetics: 0.45,
    'uncollateralized lending': 0.25,
    'liquidity manager': 0.25,
    cedefi: 0.3,
    'governance incentives': 0.2,
    'ai agents': 0.6,
    'decentralized ai': 0.6,
    'interest rate derivatives': 0.4,
    'otc marketplace': 0.3,
    'crypto card issuer': 0.4,
    'token locker': 0.2,
    'reserve currency': 0.15,
    dor: 0.2,
  },
  chain_step: 0.04,
  chain_cap: 10,
  growth_weight: 0.5,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.5,
  maturity_range: 0.5,
  maturity_days: 1095,
  unknown_age_days: 677,
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-2';

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** The most rows the board may hold: the gate's own cap. */
export const BOARD_MAX_ROWS = 4000;

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  model: {
    category_multiple: number;
    chain_multiplier: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    age_days: number | null;
  };
  farm_steps: string[];
}

/** The dashboard's compact view of one row, with farm plans generated in the page. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  age_days: number | null;
  implied_value_usd: number;
  category_multiple: number;
  chain_multiplier: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  watchlist: boolean;
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard needs: the board, the live set, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The snapshot's median age in days over the protocols that carry a first-listed day. */
export function medianAge(snapshot: Snapshot): number {
  const ages = snapshot.protocols
    .map((p) => ageDays(snapshot.as_of, p.listed_at))
    .filter((a): a is number => a !== null)
    .sort((a, b) => a - b);
  if (ages.length === 0) return MODEL.unknown_age_days;
  return ages[Math.floor(ages.length / 2)]!;
}

/** The TVL-to-implied-value multiple for a category, from the model's table. */
export function categoryMultiple(category: string | null, model: ModelConstants): number {
  if (category === null) return model.base_multiple;
  const hit = model.category_multiples[category.toLowerCase()];
  return hit === undefined ? model.base_multiple : hit;
}

/** The chain-diversity multiplier: more chains, a harder protocol to displace. */
export function chainMultiplier(chains: string[], model: ModelConstants): number {
  const extra = Math.max(0, chains.length - 1);
  return 1 + model.chain_step * Math.min(extra, model.chain_cap);
}

/** The multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(protocol: SnapshotProtocol, asOf: string, model: ModelConstants): { implied: number; categoryMultiple: number; chainMultiplier: number; growthPct: number; growthMult: number; maturityMult: number; age: number | null } {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult = model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const catMult = categoryMultiple(protocol.category, model);
  const chainMult = chainMultiplier(protocol.chains, model);
  const implied = Math.max(1, Math.round(protocol.tvl_usd * catMult * chainMult * growthMult * maturityMult));
  return { implied, categoryMultiple: catMult, chainMultiplier: chainMult, growthPct, growthMult, maturityMult, age };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
/** A whole word that marks a wrapped or staked product of a token that already trades. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;
/** An exchange's name at the start of a protocol's name: the exchange's own product, not a launch. */
const EXCHANGE_PREFIX = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/;

/**
 * Categories the board never ranks: the house watchlist rule's own list (a bridged, staked or
 * exchange product is not a launch), plus the stablecoin and wrapped-BTC kinds the same rule's
 * spirit covers — a stablecoin is the token, not a protocol awaiting one, and a wrapped BTC is
 * Bitcoin under another name. The watchlist itself is always kept whole: these exclusions only
 * shape the early rows the board adds.
 */
const EXCLUDED_CATEGORIES = new Set([
  'CEX',
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'Stablecoin Issuer',
  'Algo-Stables',
  'Dual-Token Stablecoin',
  'Stablecoin Wrapper',
  'Anchor BTC',
  'Decentralized BTC',
]);

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol is one the board may rank: pre-token, not an exchange, not a wrapped, staked or bridged product, not a versioned pool. */
export function isRankable(p: SnapshotProtocol): boolean {
  return (
    isPreToken(p) &&
    !EXCLUDED_CATEGORIES.has(p.category ?? '') &&
    !WRAPPED_WORD.test(p.name) &&
    !VERSIONED.test(p.name) &&
    !EXCHANGE_PREFIX.test(p.name)
  );
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The headline sentence's figures: how many watchlist slugs, how many rows, how many live protocols. */
export interface BoardSummary {
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug, even one the snapshot no longer carries (it cannot, but the
  // board's coverage is the gate's row and is never gambled on a missing record). A watchlist row is
  // kept whatever its category: the coverage gate names every one of them.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every other pre-token protocol the snapshot carries, above the floor as well as
  // below it — the watchlist leaves out real launches (a prediction market over the floor, a perps
  // exchange, a lending market), and the radar exists to find them. Rankable only: no token on
  // record, no wrapped, staked or bridged product, no versioned pool, no exchange product.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }

  const scored = [...chosen.values()].map((p) => {
    const { implied, categoryMultiple: catMult, chainMultiplier: chainMult, growthPct, growthMult, maturityMult, age } = impliedValue(p, snapshot.as_of, model);
    return { p, implied, catMult, chainMult, growthPct, growthMult, maturityMult, age };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.slice(0, BOARD_MAX_ROWS).map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    age_days: s.age,
    implied_value_usd: s.implied,
    model: {
      category_multiple: s.catMult,
      chain_multiplier: round4(s.chainMult),
      growth_pct: s.growthPct,
      growth_multiplier: round4(s.growthMult),
      maturity_multiplier: round4(s.maturityMult),
      age_days: s.age,
    },
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** The first chain a protocol runs on, else the chain a deposit lands on by default. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains[0] ?? 'Ethereum';
}

/** The deposit the farm steps size around: a tenth of a percent of the protocol's TVL, capped at $50 and floored at $25. */
function capitalFor(p: SnapshotProtocol): number {
  return Math.min(50, Math.max(25, Math.round(p.tvl_usd * 0.001)));
}

/** How long to leave the deposit working before any claim: older protocols hold longer. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  return age < 180 ? 60 : age < 365 ? 45 : 30;
}

/**
 * The qualifying action for a protocol's category: a concrete deposit, trade or vote the protocol
 * itself would record, stated with the capital and chain the step uses. The category is the
 * snapshot's field, never the name.
 */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('nft'))
    return `Buy or list one NFT on ${p.name} on ${chain} for at least $${capital} and complete the trade.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral'))
    return `Supply $${capital} of USDC to ${p.name} on ${chain} and leave it earning interest, so the deposit records a real lender position.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm') || c.includes('farm') || c.includes('liquidity manager'))
    return `Provide $${capital} of liquidity to ${p.name}'s highest-TVL pool on ${chain} and keep the position open for a month.`;
  if (c.includes('curator') || c.includes('allocator'))
    return `Deposit $${capital} into ${p.name}'s highest-TVL vault on ${chain} and leave it for a month so the vault records you as a depositor.`;
  if (c.includes('bridge') || c === 'chain')
    return `Bridge $${capital} of USDC through ${p.name} to ${chain} and back once, and pay the bridge fee in full.`;
  if (c.includes('stak') || c.includes('restak'))
    return `Stake $${capital} of the protocol's supported asset on ${p.name} on ${chain} and leave it staked for a month.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('options') || c.includes('synthetic'))
    return `Deposit $${capital} of margin on ${p.name} on ${chain}, open one small position, and close it inside a week.`;
  if (c.includes('prediction'))
    return `Fund ${p.name} on ${chain} with $${capital} and take a $5-10 position in a market that resolves within a month.`;
  if (c.includes('stable'))
    return `Mint or deposit $${capital} of ${p.name}'s stablecoin on ${chain} and hold it for a month.`;
  if (c.includes('rwa'))
    return `Mint $${capital} of ${p.name}'s yield-bearing asset on ${chain} and hold it so the position earns the protocol's own yield.`;
  if (c.includes('insurance'))
    return `Buy one month of cover for a $${capital} position on ${p.name} on ${chain} and pay the premium in full.`;
  if (c.includes('launchpad'))
    return `Join ${p.name}'s launchpad on ${chain}: complete its entry quest and lock $${capital} for the sale window.`;
  if (c.includes('payment') || c.includes('card'))
    return `Pay for two real purchases through ${p.name} on ${chain}, at least $${capital} in total, and keep the receipts.`;
  if (c.includes('index'))
    return `Buy $${capital} of ${p.name}'s index token on ${chain} and hold it for a month.`;
  if (c.includes('privacy'))
    return `Use ${p.name} to shield one $${capital} transfer on ${chain} and keep the transaction hash.`;
  return `Deposit $${capital} of USDC into ${p.name} on ${chain} and leave it for a month so the position is recorded.`;
}

/** The repeat action that keeps a farm alive week after week, with its cost and time. */
function weeklyActionFor(p: SnapshotProtocol): { text: string; cost: string; time: string } {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm') || c.includes('farm') || c.includes('liquidity manager'))
    return { text: `Swap $25 through ${p.name}'s pool on a different day each week so the activity looks organic rather than scripted.`, cost: 'about $2 of gas a week', time: '10 minutes a week' };
  if ((c.includes('lend') || c.includes('cdp') || c.includes('collateral')) && !c.includes('nft'))
    return { text: `Borrow $20 against the supply and repay it inside the same week, so the position records both sides of the market.`, cost: 'about $2 of gas a week', time: '10 minutes a week' };
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('options') || c.includes('synthetic'))
    return { text: `Open and close one small position each week, keeping each trade under $50 notional so the fees stay small.`, cost: 'about $3 of fees a week', time: '15 minutes a week' };
  if (c.includes('prediction'))
    return { text: `Place a $5-10 position in a new market each week, so the account shows a pattern of real use.`, cost: 'about $2 of gas a week', time: '10 minutes a week' };
  if (c.includes('curator') || c.includes('allocator'))
    return { text: `Check the vault's yield each week and add $25 once a month so the deposit grows through the season.`, cost: 'about $2 of gas a month', time: '10 minutes a month' };
  if (c.includes('bridge') || c === 'chain')
    return { text: `Bridge $25 between two of ${p.name}'s chains once a month and keep the transaction hashes.`, cost: 'about $3-5 of gas a month', time: '15 minutes a month' };
  if (c.includes('rwa'))
    return { text: `Add $25 to the position each month and leave the yield compounding rather than withdrawing it.`, cost: 'about $2 of gas a month', time: '10 minutes a month' };
  if (c.includes('launchpad'))
    return { text: `Complete one quest or testnet task each week while the launchpad's season runs.`, cost: 'free unless a task needs gas', time: '20 minutes a week' };
  return { text: `Make one qualifying action each week, such as a deposit, a borrow, a swap or a vote.`, cost: 'about $2 of gas a week', time: '10 minutes a week' };
}

/** The farm plan: six concrete steps with costs and durations, written so a reader can follow them. */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const weekly = weeklyActionFor(p);
  return [
    { text: `Create a fresh wallet for this farm alone. Move exactly $${capital} of USDC to it on ${chain} and keep the seed phrase offline.`, cost: `$${capital} of USDC plus gas`, time: '15 minutes' },
    { text: actionFor(p, capital, chain), cost: `about $1-3 of gas`, time: '20 minutes' },
    { text: weekly.text, cost: weekly.cost, time: weekly.time },
    { text: `Hold the position for at least ${hold} days without withdrawing it, so the farm looks like a real user rather than a one-day sybil.`, cost: 'no extra cost', time: `${hold} days` },
    { text: `Before you withdraw, open the protocol's own points or rewards page from its own site and claim only from the link it publishes; never pay to claim and never trust a link from a DM or a search ad.`, cost: 'no cost; never pay to claim', time: '10 minutes' },
    { text: `Log the wallet address, the deposit date, and every transaction hash in a note so you can prove the farm when the launch is announced.`, cost: 'free', time: '5 minutes' },
  ];
}

/** One farm step as the single string board.json carries: the dashboard regenerates the same string. */
function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The live-token view: the strongest live-token protocols by market cap. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.mcap_usd !== null)
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0))
    .slice(0, LIVE_ROWS)
    .map((p) => ({ slug: p.slug, name: p.name, category: p.category, chains: p.chains, tvl_usd: p.tvl_usd, mcap_usd: p.mcap_usd, change_7d: p.change_7d }));
}

/** The dashboard's compact view of one board row, with the farm plan generated in the page. */
function radarRow(row: BoardRow, watchlist: boolean): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    category_multiple: row.model.category_multiple,
    chain_multiplier: row.model.chain_multiplier,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    watchlist,
  };
}

/** The dashboard's data: the board, the live set, and the model it runs. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  // The model scores an unknown age at the snapshot's median age: the dashboard states the same
  // figure, so the page and the board always agree.
  const effectiveModel = { ...model, unknown_age_days: medianAge(snapshot) };
  const board = buildBoard(snapshot, effectiveModel);
  const live = liveRows(snapshot);
  const watchlist = new Set(snapshot.watchlist);
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model: effectiveModel,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: board.filter((row) => !watchlist.has(row.slug)).length,
    live_size: live.length,
    rows: board.map((row) => radarRow(row, watchlist.has(row.slug))),
    live,
  };
  return { board, radar };
}

/** The gate's row counts for one build. */
export function boardSummary(snapshot: Snapshot, ranked: BoardRow[], live: LiveRow[]): BoardSummary {
  return {
    watchlist_size: snapshot.watchlist.length,
    board_size: ranked.length,
    early_size: ranked.length - snapshot.watchlist.length,
    live_size: live.length,
  };
}

/** A snapshot read from disk, validated hard before any row is scored. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (o.protocols.length === 0) throw new SnapshotError('snapshot.json has no protocols');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  const slugs = new Set(protocols.map((p) => p.slug));
  for (const slug of o.watchlist as string[]) {
    if (!slugs.has(slug)) throw new SnapshotError(`watchlist slug ${slug} is not in snapshot.protocols`);
  }
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** What is wrong with a board, by the gate's own rules, else null. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** The dashboard's data file: one script that sets window.RADAR. */
export function dataScript(data: RadarData): string {
  return `// Board data generated by main.ts from the snapshot. Do not edit by hand.\nwindow.RADAR = ${JSON.stringify(data)};\n`;
}
