import { type Prediction, type Accumulator } from "@shared/schema";
import { findNearCertainties, getPredictionsForFixture } from "./analysis";

// ============================================================
// ACCUMULATOR BUILDER
//
// Constructs multi-fold accumulators from near-certainty picks.
// Key rules:
// 1. Max one selection per fixture (avoid correlated legs)
// 2. Diversify markets (don't stack 5x home wins)
// 3. Compound probability must stay above tier thresholds
// 4. Minimum 5 folds for the target use case
// ============================================================

const TIER_THRESHOLDS = {
  platinum: 88,  // 88%+ compound confidence
  gold: 82,      // 82%+
  silver: 75,    // 75%+
};

function getTier(confidence: number): "platinum" | "gold" | "silver" | null {
  if (confidence >= TIER_THRESHOLDS.platinum) return "platinum";
  if (confidence >= TIER_THRESHOLDS.gold) return "gold";
  if (confidence >= TIER_THRESHOLDS.silver) return "silver";
  return null;
}

function compoundConfidence(legs: Prediction[]): number {
  // Multiply probabilities (as fractions), return as percentage
  const compound = legs.reduce((acc, leg) => acc * (leg.confidence / 100), 1);
  return compound * 100;
}

function fixtureKey(p: Prediction): string {
  return `${p.homeTeam}-${p.awayTeam}`;
}

// Generate a unique ID for an accumulator
function generateId(): string {
  return `acc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

// Build accumulators from a pool of predictions
export function buildAccumulators(
  predictions: Prediction[],
  minFolds: number = 5,
  maxFolds: number = 8,
  targetTier: "platinum" | "gold" | "silver" = "silver"
): Accumulator[] {
  const accumulators: Accumulator[] = [];

  // Sort by confidence descending
  const sorted = [...predictions].sort((a, b) => b.confidence - a.confidence);

  // Group by fixture to enforce max one per fixture
  const byFixture = new Map<string, Prediction[]>();
  for (const pred of sorted) {
    const key = fixtureKey(pred);
    if (!byFixture.has(key)) byFixture.set(key, []);
    byFixture.get(key)!.push(pred);
  }

  // Get the best pick per fixture
  const bestPerFixture: Prediction[] = [];
  for (const [, preds] of Array.from(byFixture)) {
    bestPerFixture.push(preds[0]); // already sorted by confidence
  }

  // Sort fixtures by confidence
  bestPerFixture.sort((a, b) => b.confidence - a.confidence);

  if (bestPerFixture.length < minFolds) return [];

  // Strategy 1: Top N most confident picks
  for (let foldSize = minFolds; foldSize <= Math.min(maxFolds, bestPerFixture.length); foldSize++) {
    const legs = bestPerFixture.slice(0, foldSize);
    const compound = compoundConfidence(legs);
    const tier = getTier(compound);

    if (tier && tierRank(tier) >= tierRank(targetTier)) {
      accumulators.push({
        id: generateId(),
        legs,
        combinedConfidence: Math.round(compound * 10) / 10,
        expectedHitRate: Math.round(compound * 10) / 10,
        tier,
      });
    }
  }

  // Strategy 2: Market-diversified accumulators
  // Try to pick from different market types
  const marketGroups = new Map<string, Prediction[]>();
  for (const pred of bestPerFixture) {
    if (!marketGroups.has(pred.market)) marketGroups.set(pred.market, []);
    marketGroups.get(pred.market)!.push(pred);
  }

  const diverseLegs: Prediction[] = [];
  const usedFixtures = new Set<string>();
  const marketKeys = Array.from(marketGroups.keys()).sort((a, b) => {
    // Prioritize safer markets
    const safeOrder = ["double_chance_1x", "home_over_05", "away_over_05", "double_chance_x2", "home_win", "under_25", "over_25", "btts_yes", "btts_no", "away_win"];
    return safeOrder.indexOf(a) - safeOrder.indexOf(b);
  });

  for (const market of marketKeys) {
    const preds = marketGroups.get(market)!;
    for (const pred of preds) {
      const key = fixtureKey(pred);
      if (!usedFixtures.has(key)) {
        diverseLegs.push(pred);
        usedFixtures.add(key);
        break; // one per market type
      }
    }
    if (diverseLegs.length >= maxFolds) break;
  }

  // If we have enough diverse legs, add a few more from highest confidence
  if (diverseLegs.length < maxFolds) {
    for (const pred of bestPerFixture) {
      const key = fixtureKey(pred);
      if (!usedFixtures.has(key)) {
        diverseLegs.push(pred);
        usedFixtures.add(key);
        if (diverseLegs.length >= maxFolds) break;
      }
    }
  }

  if (diverseLegs.length >= minFolds) {
    diverseLegs.sort((a, b) => b.confidence - a.confidence);
    for (let foldSize = minFolds; foldSize <= Math.min(maxFolds, diverseLegs.length); foldSize++) {
      const legs = diverseLegs.slice(0, foldSize);
      const compound = compoundConfidence(legs);
      const tier = getTier(compound);

      if (tier && tierRank(tier) >= tierRank(targetTier)) {
        // Check we haven't already added an identical accumulator
        const existingKeys = accumulators.map(a => a.legs.map(l => `${fixtureKey(l)}:${l.market}`).sort().join('|'));
        const newKey = legs.map(l => `${fixtureKey(l)}:${l.market}`).sort().join('|');

        if (!existingKeys.includes(newKey)) {
          accumulators.push({
            id: generateId(),
            legs,
            combinedConfidence: Math.round(compound * 10) / 10,
            expectedHitRate: Math.round(compound * 10) / 10,
            tier,
          });
        }
      }
    }
  }

  // Strategy 3: Safety-first accumulator (only double chance + team to score markets)
  const safeMarkets = ["double_chance_1x", "double_chance_x2", "home_over_05", "away_over_05"];
  const safePicks = bestPerFixture.filter(p => safeMarkets.includes(p.market));

  if (safePicks.length >= minFolds) {
    for (let foldSize = minFolds; foldSize <= Math.min(maxFolds, safePicks.length); foldSize++) {
      const legs = safePicks.slice(0, foldSize);
      const compound = compoundConfidence(legs);
      const tier = getTier(compound);

      if (tier) {
        const existingKeys = accumulators.map(a => a.legs.map(l => `${fixtureKey(l)}:${l.market}`).sort().join('|'));
        const newKey = legs.map(l => `${fixtureKey(l)}:${l.market}`).sort().join('|');

        if (!existingKeys.includes(newKey)) {
          accumulators.push({
            id: generateId(),
            legs,
            combinedConfidence: Math.round(compound * 10) / 10,
            expectedHitRate: Math.round(compound * 10) / 10,
            tier,
          });
        }
      }
    }
  }

  // Sort by tier then confidence
  return accumulators.sort((a, b) => {
    const tierDiff = tierRank(b.tier) - tierRank(a.tier);
    if (tierDiff !== 0) return tierDiff;
    return b.combinedConfidence - a.combinedConfidence;
  });
}

function tierRank(tier: string): number {
  switch (tier) {
    case "platinum": return 3;
    case "gold": return 2;
    case "silver": return 1;
    default: return 0;
  }
}

// Main entry: find near-certainties and build accumulators
export async function generateAccumulators(
  minConfidence: number = 90,
  minFolds: number = 5,
  maxFolds: number = 8
): Promise<Accumulator[]> {
  const predictions = await findNearCertainties(minConfidence);
  return buildAccumulators(predictions, minFolds, maxFolds);
}

// Generate accumulators for specific fixtures
export async function generateAccumulatorsForFixtures(
  fixtures: { homeTeam: string; awayTeam: string }[],
  minFolds: number = 5,
  maxFolds: number = 8
): Promise<Accumulator[]> {
  const allPredictions: Prediction[] = [];

  for (const fixture of fixtures) {
    const preds = await getPredictionsForFixture(fixture.homeTeam, fixture.awayTeam);
    allPredictions.push(...preds);
  }

  return buildAccumulators(allPredictions, minFolds, maxFolds);
}
