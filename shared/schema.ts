import { pgTable, text, serial, integer, real, date, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===
export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  logoUrl: text("logo_url"),
  primaryColor: text("primary_color").default("#000000"),
});

export const seasons = pgTable("seasons", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // e.g., "2023-2024"
  yearStart: integer("year_start").notNull(),
});

export const standings = pgTable("standings", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id").notNull(),
  teamId: integer("team_id").notNull(),
  position: integer("position").notNull(),
  played: integer("played").notNull(),
  won: integer("won").notNull(),
  drawn: integer("drawn").notNull(),
  lost: integer("lost").notNull(),
  gf: integer("gf").notNull(),
  ga: integer("ga").notNull(),
  points: integer("points").notNull(),
});

// Match-level data for analysis engine
export const matches = pgTable("matches", {
  id: serial("id").primaryKey(),
  seasonId: integer("season_id").notNull(),
  matchDate: text("match_date").notNull(),
  homeTeam: text("home_team").notNull(),
  awayTeam: text("away_team").notNull(),
  fthg: integer("fthg").notNull(),        // Full time home goals
  ftag: integer("ftag").notNull(),        // Full time away goals
  ftr: text("ftr").notNull(),             // Full time result: H/D/A
  hthg: integer("hthg"),                  // Half time home goals
  htag: integer("htag"),                  // Half time away goals
  htr: text("htr"),                       // Half time result
  homeShots: integer("home_shots"),
  awayShots: integer("away_shots"),
  homeShotsTarget: integer("home_shots_target"),
  awayShotsTarget: integer("away_shots_target"),
  homeCorners: integer("home_corners"),
  awayCorners: integer("away_corners"),
  homeFouls: integer("home_fouls"),
  awayFouls: integer("away_fouls"),
  homeYellow: integer("home_yellow"),
  awayYellow: integer("away_yellow"),
  homeRed: integer("home_red"),
  awayRed: integer("away_red"),
  // Betting odds (Bet365 as primary reference)
  oddsHomeWin: real("odds_home_win"),
  oddsDraw: real("odds_draw"),
  oddsAwayWin: real("odds_away_win"),
  oddsOver25: real("odds_over_25"),
  oddsUnder25: real("odds_under_25"),
});

// === RELATIONS ===
// (Simple app, manual joins in storage or simple ID references are fine)

// === BASE SCHEMAS ===
export const insertTeamSchema = createInsertSchema(teams).omit({ id: true });
export const insertSeasonSchema = createInsertSchema(seasons).omit({ id: true });
export const insertStandingSchema = createInsertSchema(standings).omit({ id: true });
export const insertMatchSchema = createInsertSchema(matches).omit({ id: true });

// === EXPLICIT API CONTRACT TYPES ===
export type Team = typeof teams.$inferSelect;
export type Season = typeof seasons.$inferSelect;
export type Standing = typeof standings.$inferSelect;
export type Match = typeof matches.$inferSelect;

export type StandingWithTeam = Standing & { team: Team };

export type SeasonWithStandings = Season & {
  standings: StandingWithTeam[];
};

export type TrendDataPoint = {
  seasonName: string;
  position: number;
  points: number;
  gf: number;
  ga: number;
};

export type TeamTrend = {
  teamName: string;
  data: TrendDataPoint[];
};

// === PREDICTION TYPES ===
export type MarketType = "home_win" | "away_win" | "draw" | "over_25" | "under_25" | "btts_yes" | "btts_no" | "double_chance_1x" | "double_chance_x2" | "home_over_05" | "away_over_05";

export type Prediction = {
  homeTeam: string;
  awayTeam: string;
  market: MarketType;
  marketLabel: string;
  confidence: number;         // 0-100
  historicalHitRate: number;  // 0-100, how often this pattern hit historically
  sampleSize: number;         // number of historical matches analyzed
  impliedOdds: number;        // decimal odds implied by confidence
  reasoning: string[];        // human-readable explanations
};

export type Accumulator = {
  id: string;
  legs: Prediction[];
  combinedConfidence: number;  // compound probability
  expectedHitRate: number;     // based on backtest
  tier: "platinum" | "gold" | "silver";  // confidence tier
};

export type BacktestResult = {
  totalAccumulators: number;
  winners: number;
  losers: number;
  winRate: number;
  averageLegs: number;
  byTier: {
    tier: string;
    total: number;
    winners: number;
    winRate: number;
  }[];
};
