import { db } from "./db";
import { matches, type Match, type MarketType, type Prediction } from "@shared/schema";
import { eq, and, or, desc } from "drizzle-orm";

// ============================================================
// NEAR-CERTAINTY FINDER ENGINE
//
// Identifies high-confidence betting opportunities by layering
// multiple statistical signals. Only surfaces picks where
// historical hit rate exceeds configurable thresholds.
// ============================================================

const MIN_SAMPLE_SIZE = 15;        // Minimum matches for a pattern to be reliable
const MIN_CONFIDENCE = 80;         // Minimum confidence to surface a pick (%)
const NEAR_CERTAINTY_THRESHOLD = 90; // "Near certainty" threshold (%)

export interface TeamProfile {
  team: string;
  totalMatches: number;
  homeMatches: number;
  awayMatches: number;
  // Home stats
  homeWinRate: number;
  homeDrawRate: number;
  homeLossRate: number;
  homeGoalsPerGame: number;
  homeConcededPerGame: number;
  homeOver25Rate: number;
  homeBttsRate: number;
  homeScoredRate: number;      // % of home games where they scored at least 1
  homeCleanSheetRate: number;
  // Away stats
  awayWinRate: number;
  awayDrawRate: number;
  awayLossRate: number;
  awayGoalsPerGame: number;
  awayConcededPerGame: number;
  awayOver25Rate: number;
  awayBttsRate: number;
  awayScoredRate: number;
  awayCleanSheetRate: number;
  // Form (last N games)
  formHomeWinRate: number;
  formAwayWinRate: number;
  formHomeGoalsPerGame: number;
  formAwayGoalsPerGame: number;
  formHomeConcededPerGame: number;
  formAwayConcededPerGame: number;
}

export interface H2HProfile {
  homeTeam: string;
  awayTeam: string;
  totalMatches: number;
  homeWinRate: number;
  drawRate: number;
  awayWinRate: number;
  avgHomeGoals: number;
  avgAwayGoals: number;
  over25Rate: number;
  bttsRate: number;
}

// Get all matches optionally filtered
async function getAllMatches(seasonIds?: number[]): Promise<Match[]> {
  if (seasonIds && seasonIds.length > 0) {
    const results: Match[] = [];
    for (const sid of seasonIds) {
      const seasonMatches = await db.select().from(matches).where(eq(matches.seasonId, sid));
      results.push(...seasonMatches);
    }
    return results;
  }
  return await db.select().from(matches);
}

// Build a statistical profile for a team
function buildTeamProfile(teamName: string, allMatches: Match[], formWindow: number = 10): TeamProfile {
  const homeGames = allMatches.filter(m => m.homeTeam === teamName);
  const awayGames = allMatches.filter(m => m.awayTeam === teamName);

  const homeWins = homeGames.filter(m => m.ftr === 'H').length;
  const homeDraws = homeGames.filter(m => m.ftr === 'D').length;
  const homeLosses = homeGames.filter(m => m.ftr === 'A').length;

  const awayWins = awayGames.filter(m => m.ftr === 'A').length;
  const awayDraws = awayGames.filter(m => m.ftr === 'D').length;
  const awayLosses = awayGames.filter(m => m.ftr === 'H').length;

  const homeGoalsFor = homeGames.reduce((s, m) => s + m.fthg, 0);
  const homeGoalsAgainst = homeGames.reduce((s, m) => s + m.ftag, 0);
  const awayGoalsFor = awayGames.reduce((s, m) => s + m.ftag, 0);
  const awayGoalsAgainst = awayGames.reduce((s, m) => s + m.fthg, 0);

  const homeOver25 = homeGames.filter(m => m.fthg + m.ftag > 2.5).length;
  const awayOver25 = awayGames.filter(m => m.fthg + m.ftag > 2.5).length;

  const homeBtts = homeGames.filter(m => m.fthg > 0 && m.ftag > 0).length;
  const awayBtts = awayGames.filter(m => m.fthg > 0 && m.ftag > 0).length;

  const homeScored = homeGames.filter(m => m.fthg > 0).length;
  const awayScored = awayGames.filter(m => m.ftag > 0).length;

  const homeCleanSheet = homeGames.filter(m => m.ftag === 0).length;
  const awayCleanSheet = awayGames.filter(m => m.fthg === 0).length;

  // Recent form - last N games in each venue
  const recentHome = homeGames.slice(-formWindow);
  const recentAway = awayGames.slice(-formWindow);

  const safe = (n: number, d: number) => d > 0 ? n / d : 0;

  return {
    team: teamName,
    totalMatches: homeGames.length + awayGames.length,
    homeMatches: homeGames.length,
    awayMatches: awayGames.length,
    homeWinRate: safe(homeWins, homeGames.length) * 100,
    homeDrawRate: safe(homeDraws, homeGames.length) * 100,
    homeLossRate: safe(homeLosses, homeGames.length) * 100,
    homeGoalsPerGame: safe(homeGoalsFor, homeGames.length),
    homeConcededPerGame: safe(homeGoalsAgainst, homeGames.length),
    homeOver25Rate: safe(homeOver25, homeGames.length) * 100,
    homeBttsRate: safe(homeBtts, homeGames.length) * 100,
    homeScoredRate: safe(homeScored, homeGames.length) * 100,
    homeCleanSheetRate: safe(homeCleanSheet, homeGames.length) * 100,
    awayWinRate: safe(awayWins, awayGames.length) * 100,
    awayDrawRate: safe(awayDraws, awayGames.length) * 100,
    awayLossRate: safe(awayLosses, awayGames.length) * 100,
    awayGoalsPerGame: safe(awayGoalsFor, awayGames.length),
    awayConcededPerGame: safe(awayGoalsAgainst, awayGames.length),
    awayOver25Rate: safe(awayOver25, awayGames.length) * 100,
    awayBttsRate: safe(awayBtts, awayGames.length) * 100,
    awayScoredRate: safe(awayScored, awayGames.length) * 100,
    awayCleanSheetRate: safe(awayCleanSheet, awayGames.length) * 100,
    formHomeWinRate: safe(recentHome.filter(m => m.ftr === 'H').length, recentHome.length) * 100,
    formAwayWinRate: safe(recentAway.filter(m => m.ftr === 'A').length, recentAway.length) * 100,
    formHomeGoalsPerGame: safe(recentHome.reduce((s, m) => s + m.fthg, 0), recentHome.length),
    formAwayGoalsPerGame: safe(recentAway.reduce((s, m) => s + m.ftag, 0), recentAway.length),
    formHomeConcededPerGame: safe(recentHome.reduce((s, m) => s + m.ftag, 0), recentHome.length),
    formAwayConcededPerGame: safe(recentAway.reduce((s, m) => s + m.fthg, 0), recentAway.length),
  };
}

// Build H2H profile between two teams
function buildH2HProfile(homeTeam: string, awayTeam: string, allMatches: Match[]): H2HProfile {
  // Only exact venue matches (homeTeam at home vs awayTeam away)
  const h2hExact = allMatches.filter(m => m.homeTeam === homeTeam && m.awayTeam === awayTeam);
  // Also consider reversed fixtures for broader picture
  const h2hReversed = allMatches.filter(m => m.homeTeam === awayTeam && m.awayTeam === homeTeam);
  const allH2H = [...h2hExact, ...h2hReversed];

  const safe = (n: number, d: number) => d > 0 ? n / d : 0;

  // For exact venue H2H
  const homeWins = h2hExact.filter(m => m.ftr === 'H').length;
  const draws = h2hExact.filter(m => m.ftr === 'D').length;
  const awayWins = h2hExact.filter(m => m.ftr === 'A').length;

  return {
    homeTeam,
    awayTeam,
    totalMatches: h2hExact.length,
    homeWinRate: safe(homeWins, h2hExact.length) * 100,
    drawRate: safe(draws, h2hExact.length) * 100,
    awayWinRate: safe(awayWins, h2hExact.length) * 100,
    avgHomeGoals: safe(h2hExact.reduce((s, m) => s + m.fthg, 0), h2hExact.length),
    avgAwayGoals: safe(h2hExact.reduce((s, m) => s + m.ftag, 0), h2hExact.length),
    over25Rate: safe(h2hExact.filter(m => m.fthg + m.ftag > 2.5).length, h2hExact.length) * 100,
    bttsRate: safe(h2hExact.filter(m => m.fthg > 0 && m.ftag > 0).length, h2hExact.length) * 100,
  };
}

// ============================================================
// CONFIDENCE SCORING
//
// Each market is scored by combining multiple signals:
// 1. Overall historical rate (weighted heavily)
// 2. Recent form (weighted moderately)
// 3. H2H record (weighted if sample size is good)
// 4. Implied probability from market odds (cross-validation)
// ============================================================

interface SignalWeight {
  overall: number;
  form: number;
  h2h: number;
  odds: number;
}

const WEIGHTS: SignalWeight = {
  overall: 0.40,
  form: 0.30,
  h2h: 0.15,
  odds: 0.15,
};

function computeConfidence(
  overallRate: number,
  formRate: number,
  h2hRate: number | null,
  impliedProb: number | null,
  sampleSize: number,
  h2hSampleSize: number
): number {
  let totalWeight = 0;
  let weightedSum = 0;

  // Overall signal
  if (sampleSize >= MIN_SAMPLE_SIZE) {
    weightedSum += WEIGHTS.overall * overallRate;
    totalWeight += WEIGHTS.overall;
  }

  // Form signal
  weightedSum += WEIGHTS.form * formRate;
  totalWeight += WEIGHTS.form;

  // H2H signal (only if enough data)
  if (h2hRate !== null && h2hSampleSize >= 3) {
    weightedSum += WEIGHTS.h2h * h2hRate;
    totalWeight += WEIGHTS.h2h;
  }

  // Odds-implied signal
  if (impliedProb !== null && impliedProb > 0) {
    weightedSum += WEIGHTS.odds * impliedProb;
    totalWeight += WEIGHTS.odds;
  }

  return totalWeight > 0 ? weightedSum / totalWeight : 0;
}

function oddsToImpliedProb(odds: number | null): number | null {
  if (!odds || odds <= 1) return null;
  return (1 / odds) * 100;
}

// Generate predictions for a fixture
function analyzeFixture(
  homeTeam: string,
  awayTeam: string,
  homeProfile: TeamProfile,
  awayProfile: TeamProfile,
  h2h: H2HProfile,
  avgOdds?: { homeWin?: number; draw?: number; awayWin?: number; over25?: number; under25?: number }
): Prediction[] {
  const predictions: Prediction[] = [];
  const homeTotal = homeProfile.homeMatches;
  const awayTotal = awayProfile.awayMatches;

  // --- HOME WIN ---
  const homeWinConf = computeConfidence(
    homeProfile.homeWinRate,
    homeProfile.formHomeWinRate,
    h2h.totalMatches > 0 ? h2h.homeWinRate : null,
    oddsToImpliedProb(avgOdds?.homeWin || null),
    homeTotal,
    h2h.totalMatches
  );
  if (homeWinConf >= MIN_CONFIDENCE) {
    predictions.push({
      homeTeam, awayTeam,
      market: "home_win",
      marketLabel: `${homeTeam} to Win`,
      confidence: Math.round(homeWinConf * 10) / 10,
      historicalHitRate: Math.round(homeProfile.homeWinRate * 10) / 10,
      sampleSize: homeTotal,
      impliedOdds: homeWinConf > 0 ? Math.round((100 / homeWinConf) * 100) / 100 : 0,
      reasoning: buildReasoning("home_win", homeProfile, awayProfile, h2h),
    });
  }

  // --- AWAY WIN ---
  const awayWinConf = computeConfidence(
    awayProfile.awayWinRate,
    awayProfile.formAwayWinRate,
    h2h.totalMatches > 0 ? h2h.awayWinRate : null,
    oddsToImpliedProb(avgOdds?.awayWin || null),
    awayTotal,
    h2h.totalMatches
  );
  if (awayWinConf >= MIN_CONFIDENCE) {
    predictions.push({
      homeTeam, awayTeam,
      market: "away_win",
      marketLabel: `${awayTeam} to Win`,
      confidence: Math.round(awayWinConf * 10) / 10,
      historicalHitRate: Math.round(awayProfile.awayWinRate * 10) / 10,
      sampleSize: awayTotal,
      impliedOdds: awayWinConf > 0 ? Math.round((100 / awayWinConf) * 100) / 100 : 0,
      reasoning: buildReasoning("away_win", homeProfile, awayProfile, h2h),
    });
  }

  // --- DOUBLE CHANCE 1X (Home or Draw) ---
  const dc1xOverall = homeProfile.homeWinRate + homeProfile.homeDrawRate;
  const dc1xForm = homeProfile.formHomeWinRate + (100 - homeProfile.formHomeWinRate) * 0.3; // rough form estimate
  const dc1xH2H = h2h.totalMatches > 0 ? h2h.homeWinRate + h2h.drawRate : null;
  const dc1xConf = computeConfidence(dc1xOverall, dc1xForm, dc1xH2H, null, homeTotal, h2h.totalMatches);
  if (dc1xConf >= MIN_CONFIDENCE) {
    predictions.push({
      homeTeam, awayTeam,
      market: "double_chance_1x",
      marketLabel: `${homeTeam} or Draw`,
      confidence: Math.round(dc1xConf * 10) / 10,
      historicalHitRate: Math.round(dc1xOverall * 10) / 10,
      sampleSize: homeTotal,
      impliedOdds: dc1xConf > 0 ? Math.round((100 / dc1xConf) * 100) / 100 : 0,
      reasoning: buildReasoning("double_chance_1x", homeProfile, awayProfile, h2h),
    });
  }

  // --- DOUBLE CHANCE X2 (Away or Draw) ---
  const dcx2Overall = awayProfile.awayWinRate + awayProfile.awayDrawRate;
  const dcx2Form = awayProfile.formAwayWinRate + (100 - awayProfile.formAwayWinRate) * 0.3;
  const dcx2H2H = h2h.totalMatches > 0 ? h2h.awayWinRate + h2h.drawRate : null;
  const dcx2Conf = computeConfidence(dcx2Overall, dcx2Form, dcx2H2H, null, awayTotal, h2h.totalMatches);
  if (dcx2Conf >= MIN_CONFIDENCE) {
    predictions.push({
      homeTeam, awayTeam,
      market: "double_chance_x2",
      marketLabel: `${awayTeam} or Draw`,
      confidence: Math.round(dcx2Conf * 10) / 10,
      historicalHitRate: Math.round(dcx2Overall * 10) / 10,
      sampleSize: awayTotal,
      impliedOdds: dcx2Conf > 0 ? Math.round((100 / dcx2Conf) * 100) / 100 : 0,
      reasoning: buildReasoning("double_chance_x2", homeProfile, awayProfile, h2h),
    });
  }

  // --- OVER 2.5 GOALS ---
  const over25Overall = (homeProfile.homeOver25Rate + awayProfile.awayOver25Rate) / 2;
  const over25Form = ((homeProfile.formHomeGoalsPerGame + homeProfile.formHomeConcededPerGame) > 2.5 ? 80 : 40) * 0.5 +
                     ((awayProfile.formAwayGoalsPerGame + awayProfile.formAwayConcededPerGame) > 2.5 ? 80 : 40) * 0.5;
  const over25H2H = h2h.totalMatches > 0 ? h2h.over25Rate : null;
  const over25Conf = computeConfidence(over25Overall, over25Form, over25H2H, oddsToImpliedProb(avgOdds?.over25 || null), Math.min(homeTotal, awayTotal), h2h.totalMatches);
  if (over25Conf >= MIN_CONFIDENCE) {
    predictions.push({
      homeTeam, awayTeam,
      market: "over_25",
      marketLabel: "Over 2.5 Goals",
      confidence: Math.round(over25Conf * 10) / 10,
      historicalHitRate: Math.round(over25Overall * 10) / 10,
      sampleSize: Math.min(homeTotal, awayTotal),
      impliedOdds: over25Conf > 0 ? Math.round((100 / over25Conf) * 100) / 100 : 0,
      reasoning: buildReasoning("over_25", homeProfile, awayProfile, h2h),
    });
  }

  // --- UNDER 2.5 GOALS ---
  const under25Overall = 100 - over25Overall;
  const under25Form = 100 - over25Form;
  const under25H2H = h2h.totalMatches > 0 ? 100 - h2h.over25Rate : null;
  const under25Conf = computeConfidence(under25Overall, under25Form, under25H2H, oddsToImpliedProb(avgOdds?.under25 || null), Math.min(homeTotal, awayTotal), h2h.totalMatches);
  if (under25Conf >= MIN_CONFIDENCE) {
    predictions.push({
      homeTeam, awayTeam,
      market: "under_25",
      marketLabel: "Under 2.5 Goals",
      confidence: Math.round(under25Conf * 10) / 10,
      historicalHitRate: Math.round(under25Overall * 10) / 10,
      sampleSize: Math.min(homeTotal, awayTotal),
      impliedOdds: under25Conf > 0 ? Math.round((100 / under25Conf) * 100) / 100 : 0,
      reasoning: buildReasoning("under_25", homeProfile, awayProfile, h2h),
    });
  }

  // --- BTTS YES ---
  const bttsOverall = (homeProfile.homeBttsRate + awayProfile.awayBttsRate) / 2;
  const bttsForm = ((homeProfile.formHomeGoalsPerGame > 0.8 && awayProfile.formAwayGoalsPerGame > 0.8) ? 75 : 40);
  const bttsH2H = h2h.totalMatches > 0 ? h2h.bttsRate : null;
  const bttsConf = computeConfidence(bttsOverall, bttsForm, bttsH2H, null, Math.min(homeTotal, awayTotal), h2h.totalMatches);
  if (bttsConf >= MIN_CONFIDENCE) {
    predictions.push({
      homeTeam, awayTeam,
      market: "btts_yes",
      marketLabel: "Both Teams to Score",
      confidence: Math.round(bttsConf * 10) / 10,
      historicalHitRate: Math.round(bttsOverall * 10) / 10,
      sampleSize: Math.min(homeTotal, awayTotal),
      impliedOdds: bttsConf > 0 ? Math.round((100 / bttsConf) * 100) / 100 : 0,
      reasoning: buildReasoning("btts_yes", homeProfile, awayProfile, h2h),
    });
  }

  // --- BTTS NO ---
  const bttsNoOverall = 100 - bttsOverall;
  const bttsNoForm = 100 - bttsForm;
  const bttsNoH2H = h2h.totalMatches > 0 ? 100 - h2h.bttsRate : null;
  const bttsNoConf = computeConfidence(bttsNoOverall, bttsNoForm, bttsNoH2H, null, Math.min(homeTotal, awayTotal), h2h.totalMatches);
  if (bttsNoConf >= MIN_CONFIDENCE) {
    predictions.push({
      homeTeam, awayTeam,
      market: "btts_no",
      marketLabel: "BTTS No",
      confidence: Math.round(bttsNoConf * 10) / 10,
      historicalHitRate: Math.round(bttsNoOverall * 10) / 10,
      sampleSize: Math.min(homeTotal, awayTotal),
      impliedOdds: bttsNoConf > 0 ? Math.round((100 / bttsNoConf) * 100) / 100 : 0,
      reasoning: buildReasoning("btts_no", homeProfile, awayProfile, h2h),
    });
  }

  // --- HOME TEAM OVER 0.5 GOALS (Home to score at least 1) ---
  const homeScoreConf = computeConfidence(
    homeProfile.homeScoredRate,
    homeProfile.formHomeGoalsPerGame > 0.5 ? 90 : 50,
    null,
    null,
    homeTotal,
    0
  );
  if (homeScoreConf >= MIN_CONFIDENCE) {
    predictions.push({
      homeTeam, awayTeam,
      market: "home_over_05",
      marketLabel: `${homeTeam} to Score`,
      confidence: Math.round(homeScoreConf * 10) / 10,
      historicalHitRate: Math.round(homeProfile.homeScoredRate * 10) / 10,
      sampleSize: homeTotal,
      impliedOdds: homeScoreConf > 0 ? Math.round((100 / homeScoreConf) * 100) / 100 : 0,
      reasoning: [`${homeTeam} scored in ${homeProfile.homeScoredRate.toFixed(0)}% of home games`, `Avg ${homeProfile.homeGoalsPerGame.toFixed(1)} goals per home game`],
    });
  }

  // --- AWAY TEAM OVER 0.5 GOALS ---
  const awayScoreConf = computeConfidence(
    awayProfile.awayScoredRate,
    awayProfile.formAwayGoalsPerGame > 0.5 ? 90 : 50,
    null,
    null,
    awayTotal,
    0
  );
  if (awayScoreConf >= MIN_CONFIDENCE) {
    predictions.push({
      homeTeam, awayTeam,
      market: "away_over_05",
      marketLabel: `${awayTeam} to Score`,
      confidence: Math.round(awayScoreConf * 10) / 10,
      historicalHitRate: Math.round(awayProfile.awayScoredRate * 10) / 10,
      sampleSize: awayTotal,
      impliedOdds: awayScoreConf > 0 ? Math.round((100 / awayScoreConf) * 100) / 100 : 0,
      reasoning: [`${awayTeam} scored in ${awayProfile.awayScoredRate.toFixed(0)}% of away games`, `Avg ${awayProfile.awayGoalsPerGame.toFixed(1)} goals per away game`],
    });
  }

  return predictions.sort((a, b) => b.confidence - a.confidence);
}

function buildReasoning(market: MarketType, home: TeamProfile, away: TeamProfile, h2h: H2HProfile): string[] {
  const reasons: string[] = [];
  switch (market) {
    case "home_win":
      reasons.push(`${home.team} win ${home.homeWinRate.toFixed(0)}% at home (${home.homeMatches} games)`);
      reasons.push(`${away.team} win ${away.awayWinRate.toFixed(0)}% away`);
      if (home.formHomeWinRate > 60) reasons.push(`Strong recent form: ${home.formHomeWinRate.toFixed(0)}% home wins in last 10`);
      if (h2h.totalMatches > 0) reasons.push(`H2H: ${home.team} wins ${h2h.homeWinRate.toFixed(0)}% at this venue`);
      break;
    case "away_win":
      reasons.push(`${away.team} win ${away.awayWinRate.toFixed(0)}% away (${away.awayMatches} games)`);
      reasons.push(`${home.team} lose ${home.homeLossRate.toFixed(0)}% at home`);
      if (away.formAwayWinRate > 60) reasons.push(`Strong away form: ${away.formAwayWinRate.toFixed(0)}% wins in last 10`);
      break;
    case "double_chance_1x":
      reasons.push(`${home.team} win or draw ${(home.homeWinRate + home.homeDrawRate).toFixed(0)}% at home`);
      reasons.push(`${away.team} win only ${away.awayWinRate.toFixed(0)}% away`);
      break;
    case "double_chance_x2":
      reasons.push(`${away.team} win or draw ${(away.awayWinRate + away.awayDrawRate).toFixed(0)}% away`);
      reasons.push(`${home.team} lose or draw ${(home.homeLossRate + home.homeDrawRate).toFixed(0)}% at home`);
      break;
    case "over_25":
      reasons.push(`${home.team} home games: ${home.homeOver25Rate.toFixed(0)}% over 2.5`);
      reasons.push(`${away.team} away games: ${away.awayOver25Rate.toFixed(0)}% over 2.5`);
      reasons.push(`${home.team} avg ${home.homeGoalsPerGame.toFixed(1)} GF, ${home.homeConcededPerGame.toFixed(1)} GA at home`);
      break;
    case "under_25":
      reasons.push(`${home.team} home games: ${(100 - home.homeOver25Rate).toFixed(0)}% under 2.5`);
      reasons.push(`${away.team} away games: ${(100 - away.awayOver25Rate).toFixed(0)}% under 2.5`);
      break;
    case "btts_yes":
      reasons.push(`BTTS in ${home.homeBttsRate.toFixed(0)}% of ${home.team} home games`);
      reasons.push(`BTTS in ${away.awayBttsRate.toFixed(0)}% of ${away.team} away games`);
      break;
    case "btts_no":
      reasons.push(`No BTTS in ${(100 - home.homeBttsRate).toFixed(0)}% of ${home.team} home games`);
      reasons.push(`No BTTS in ${(100 - away.awayBttsRate).toFixed(0)}% of ${away.team} away games`);
      break;
  }
  return reasons;
}

// ============================================================
// PUBLIC API
// ============================================================

// Get all unique teams from match data
export async function getAvailableTeams(): Promise<string[]> {
  const allMatches = await getAllMatches();
  const teamSet = new Set<string>();
  allMatches.forEach(m => { teamSet.add(m.homeTeam); teamSet.add(m.awayTeam); });
  return Array.from(teamSet).sort();
}

// Analyze a specific fixture
export async function getPredictionsForFixture(homeTeam: string, awayTeam: string): Promise<Prediction[]> {
  const allMatches = await getAllMatches();
  const homeProfile = buildTeamProfile(homeTeam, allMatches);
  const awayProfile = buildTeamProfile(awayTeam, allMatches);
  const h2h = buildH2HProfile(homeTeam, awayTeam, allMatches);

  // Get average odds from recent matches for these teams as reference
  const recentHomeOdds = allMatches.filter(m => m.homeTeam === homeTeam).slice(-5);
  const avgOdds = {
    homeWin: recentHomeOdds.length > 0 ? recentHomeOdds.reduce((s, m) => s + (m.oddsHomeWin || 0), 0) / recentHomeOdds.length : undefined,
    draw: recentHomeOdds.length > 0 ? recentHomeOdds.reduce((s, m) => s + (m.oddsDraw || 0), 0) / recentHomeOdds.length : undefined,
    awayWin: recentHomeOdds.length > 0 ? recentHomeOdds.reduce((s, m) => s + (m.oddsAwayWin || 0), 0) / recentHomeOdds.length : undefined,
  };

  return analyzeFixture(homeTeam, awayTeam, homeProfile, awayProfile, h2h, avgOdds);
}

// Find ALL near-certainties across possible fixtures
export async function findNearCertainties(minConfidence: number = NEAR_CERTAINTY_THRESHOLD): Promise<Prediction[]> {
  const allMatches = await getAllMatches();
  const teamNames = Array.from(new Set(allMatches.map(m => m.homeTeam))).sort();

  // Build profiles once
  const profiles = new Map<string, TeamProfile>();
  for (const team of teamNames) {
    profiles.set(team, buildTeamProfile(team, allMatches));
  }

  const allPredictions: Prediction[] = [];

  // Analyze every possible fixture combination
  for (const homeTeam of teamNames) {
    for (const awayTeam of teamNames) {
      if (homeTeam === awayTeam) continue;

      const homeProfile = profiles.get(homeTeam)!;
      const awayProfile = profiles.get(awayTeam)!;
      const h2h = buildH2HProfile(homeTeam, awayTeam, allMatches);

      const predictions = analyzeFixture(homeTeam, awayTeam, homeProfile, awayProfile, h2h);
      allPredictions.push(...predictions.filter(p => p.confidence >= minConfidence));
    }
  }

  return allPredictions.sort((a, b) => b.confidence - a.confidence);
}

// Get team profile for display
export async function getTeamProfile(teamName: string): Promise<TeamProfile | null> {
  const allMatches = await getAllMatches();
  const profile = buildTeamProfile(teamName, allMatches);
  return profile.totalMatches > 0 ? profile : null;
}

// ============================================================
// BACKTESTING ENGINE
//
// Tests the engine against historical data by:
// 1. Using data UP TO a certain point to make predictions
// 2. Checking those predictions against actual results
// ============================================================

export interface SingleBacktestResult {
  prediction: Prediction;
  actualResult: string;
  hit: boolean;
}

export interface AccumulatorBacktestResult {
  legs: SingleBacktestResult[];
  allHit: boolean;
  tier: string;
  combinedConfidence: number;
}

function didPredictionHit(prediction: Prediction, match: Match): boolean {
  const totalGoals = match.fthg + match.ftag;
  switch (prediction.market) {
    case "home_win": return match.ftr === 'H';
    case "away_win": return match.ftr === 'A';
    case "draw": return match.ftr === 'D';
    case "over_25": return totalGoals > 2.5;
    case "under_25": return totalGoals < 2.5;
    case "btts_yes": return match.fthg > 0 && match.ftag > 0;
    case "btts_no": return match.fthg === 0 || match.ftag === 0;
    case "double_chance_1x": return match.ftr === 'H' || match.ftr === 'D';
    case "double_chance_x2": return match.ftr === 'A' || match.ftr === 'D';
    case "home_over_05": return match.fthg > 0;
    case "away_over_05": return match.ftag > 0;
    default: return false;
  }
}

export async function backtestEngine(testSeasonId?: number): Promise<{
  singles: { total: number; hits: number; winRate: number; byMarket: Record<string, { total: number; hits: number; winRate: number }> };
  accumulators: { total: number; hits: number; winRate: number; byFoldSize: Record<number, { total: number; hits: number; winRate: number }> };
}> {
  const allMatches = await getAllMatches();

  // Use the latest season as test data, everything else as training
  const seasonIds = Array.from(new Set(allMatches.map(m => m.seasonId))).sort();
  const testId = testSeasonId || seasonIds[seasonIds.length - 1];
  const trainingMatches = allMatches.filter(m => m.seasonId !== testId);
  const testMatches = allMatches.filter(m => m.seasonId === testId);

  if (trainingMatches.length === 0 || testMatches.length === 0) {
    return {
      singles: { total: 0, hits: 0, winRate: 0, byMarket: {} },
      accumulators: { total: 0, hits: 0, winRate: 0, byFoldSize: {} },
    };
  }

  // Build profiles from training data
  const teamNames = Array.from(new Set(trainingMatches.map(m => m.homeTeam)));
  const profiles = new Map<string, TeamProfile>();
  for (const team of teamNames) {
    profiles.set(team, buildTeamProfile(team, trainingMatches));
  }

  // Generate predictions for each test match and check results
  const singleResults: SingleBacktestResult[] = [];
  const matchPredictions: Map<string, { predictions: Prediction[], match: Match }> = new Map();

  for (const match of testMatches) {
    const homeProfile = profiles.get(match.homeTeam);
    const awayProfile = profiles.get(match.awayTeam);
    if (!homeProfile || !awayProfile) continue;

    const h2h = buildH2HProfile(match.homeTeam, match.awayTeam, trainingMatches);
    const predictions = analyzeFixture(match.homeTeam, match.awayTeam, homeProfile, awayProfile, h2h);

    const highConfPreds = predictions.filter(p => p.confidence >= NEAR_CERTAINTY_THRESHOLD);

    for (const pred of highConfPreds) {
      const hit = didPredictionHit(pred, match);
      singleResults.push({ prediction: pred, actualResult: match.ftr, hit });
    }

    if (highConfPreds.length > 0) {
      matchPredictions.set(`${match.homeTeam}-${match.awayTeam}-${match.matchDate}`, {
        predictions: highConfPreds,
        match,
      });
    }
  }

  // Simulate accumulators: take the best prediction per match, group into 5-fold accas
  const bestPerMatch: SingleBacktestResult[] = [];
  for (const [, { predictions, match }] of Array.from(matchPredictions)) {
    const bestPred = predictions[0]; // highest confidence
    const hit = didPredictionHit(bestPred, match);
    bestPerMatch.push({ prediction: bestPred, actualResult: match.ftr, hit });
  }

  // Build accumulators from consecutive matches
  const accResults: { foldSize: number; allHit: boolean }[] = [];
  for (let foldSize = 3; foldSize <= 7; foldSize++) {
    for (let i = 0; i <= bestPerMatch.length - foldSize; i++) {
      const legs = bestPerMatch.slice(i, i + foldSize);
      const allHit = legs.every(l => l.hit);
      accResults.push({ foldSize, allHit });
    }
  }

  // Compile stats
  const byMarket: Record<string, { total: number; hits: number; winRate: number }> = {};
  for (const r of singleResults) {
    const key = r.prediction.market;
    if (!byMarket[key]) byMarket[key] = { total: 0, hits: 0, winRate: 0 };
    byMarket[key].total++;
    if (r.hit) byMarket[key].hits++;
  }
  for (const key of Object.keys(byMarket)) {
    byMarket[key].winRate = byMarket[key].total > 0 ? Math.round((byMarket[key].hits / byMarket[key].total) * 1000) / 10 : 0;
  }

  const byFoldSize: Record<number, { total: number; hits: number; winRate: number }> = {};
  for (const r of accResults) {
    if (!byFoldSize[r.foldSize]) byFoldSize[r.foldSize] = { total: 0, hits: 0, winRate: 0 };
    byFoldSize[r.foldSize].total++;
    if (r.allHit) byFoldSize[r.foldSize].hits++;
  }
  for (const key of Object.keys(byFoldSize)) {
    const k = Number(key);
    byFoldSize[k].winRate = byFoldSize[k].total > 0 ? Math.round((byFoldSize[k].hits / byFoldSize[k].total) * 1000) / 10 : 0;
  }

  return {
    singles: {
      total: singleResults.length,
      hits: singleResults.filter(r => r.hit).length,
      winRate: singleResults.length > 0 ? Math.round((singleResults.filter(r => r.hit).length / singleResults.length) * 1000) / 10 : 0,
      byMarket,
    },
    accumulators: {
      total: accResults.length,
      hits: accResults.filter(r => r.allHit).length,
      winRate: accResults.length > 0 ? Math.round((accResults.filter(r => r.allHit).length / accResults.length) * 1000) / 10 : 0,
      byFoldSize,
    },
  };
}
