import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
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

// === RELATIONS ===
// (Simple app, manual joins in storage or simple ID references are fine)

// === BASE SCHEMAS ===
export const insertTeamSchema = createInsertSchema(teams).omit({ id: true });
export const insertSeasonSchema = createInsertSchema(seasons).omit({ id: true });
export const insertStandingSchema = createInsertSchema(standings).omit({ id: true });

// === EXPLICIT API CONTRACT TYPES ===
export type Team = typeof teams.$inferSelect;
export type Season = typeof seasons.$inferSelect;
export type Standing = typeof standings.$inferSelect;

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
