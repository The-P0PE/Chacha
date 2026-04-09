import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import {
  getAvailableTeams,
  getPredictionsForFixture,
  findNearCertainties,
  getTeamProfile,
  backtestEngine,
} from "./analysis";
import { generateAccumulators, generateAccumulatorsForFixtures } from "./accumulator";
import { fetchAndProcessAllSeasons } from "./scrape";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // === SEASONS ===
  app.get(api.seasons.list.path, async (_req, res) => {
    const seasons = await storage.getAllSeasons();
    res.json(seasons);
  });

  app.get(api.seasons.get.path, async (req, res) => {
    const id = parseInt(req.params.id);
    const season = await storage.getSeason(id);
    if (!season) {
      return res.status(404).json({ message: "Season not found" });
    }
    res.json(season);
  });

  // === TEAMS ===
  app.get(api.teams.list.path, async (_req, res) => {
    const teams = await storage.getAllTeams();
    res.json(teams);
  });

  // === TRENDS ===
  app.get(api.trends.get.path, async (req, res) => {
    let teamIds: number[] | undefined;

    if (req.query.teamIds && typeof req.query.teamIds === 'string') {
        teamIds = req.query.teamIds.split(',').map(Number).filter(n => !isNaN(n));
    }

    const trends = await storage.getTeamTrends(teamIds);
    const allTeams = await storage.getAllTeams();
    const teamMap = new Map(allTeams.map(t => [t.id, t.name]));

    const response = trends.map(t => ({
      teamName: teamMap.get(t.teamId) || "Unknown Team",
      data: t.data
    }));

    res.json(response);
  });

  // === PREDICTIONS ENGINE ===

  // Get available teams from match data
  app.get(api.predictions.teams.path, async (_req, res) => {
    try {
      const teams = await getAvailableTeams();
      res.json(teams);
    } catch (error) {
      res.status(500).json({ message: "Failed to get teams", error: String(error) });
    }
  });

  // Analyze a specific fixture
  app.get(api.predictions.fixture.path, async (req, res) => {
    const { homeTeam, awayTeam } = req.query;
    if (!homeTeam || !awayTeam || typeof homeTeam !== 'string' || typeof awayTeam !== 'string') {
      return res.status(400).json({ message: "homeTeam and awayTeam query params required" });
    }
    try {
      const predictions = await getPredictionsForFixture(homeTeam, awayTeam);
      res.json(predictions);
    } catch (error) {
      res.status(500).json({ message: "Analysis failed", error: String(error) });
    }
  });

  // Find all near-certainties
  app.get(api.predictions.nearCertainties.path, async (req, res) => {
    const minConfidence = req.query.minConfidence ? Number(req.query.minConfidence) : 90;
    try {
      const predictions = await findNearCertainties(minConfidence);
      res.json(predictions);
    } catch (error) {
      res.status(500).json({ message: "Analysis failed", error: String(error) });
    }
  });

  // Generate accumulators from all possible fixtures
  app.get(api.predictions.accumulators.path, async (req, res) => {
    const minConfidence = req.query.minConfidence ? Number(req.query.minConfidence) : 90;
    const minFolds = req.query.minFolds ? Number(req.query.minFolds) : 5;
    const maxFolds = req.query.maxFolds ? Number(req.query.maxFolds) : 8;
    try {
      const accumulators = await generateAccumulators(minConfidence, minFolds, maxFolds);
      res.json(accumulators);
    } catch (error) {
      res.status(500).json({ message: "Failed to generate accumulators", error: String(error) });
    }
  });

  // Generate accumulators for specific fixtures
  app.post(api.predictions.fixtureAccumulators.path, async (req, res) => {
    const { fixtures, minFolds = 5, maxFolds = 8 } = req.body;
    if (!fixtures || !Array.isArray(fixtures)) {
      return res.status(400).json({ message: "fixtures array required in body" });
    }
    try {
      const accumulators = await generateAccumulatorsForFixtures(fixtures, minFolds, maxFolds);
      res.json(accumulators);
    } catch (error) {
      res.status(500).json({ message: "Failed to generate accumulators", error: String(error) });
    }
  });

  // Get team profile
  app.get(api.predictions.teamProfile.path, async (req, res) => {
    const teamName = decodeURIComponent(req.params.team);
    try {
      const profile = await getTeamProfile(teamName);
      if (!profile) {
        return res.status(404).json({ message: "Team not found" });
      }
      res.json(profile);
    } catch (error) {
      res.status(500).json({ message: "Failed to get profile", error: String(error) });
    }
  });

  // Backtest
  app.get(api.predictions.backtest.path, async (req, res) => {
    const seasonId = req.query.seasonId ? Number(req.query.seasonId) : undefined;
    try {
      const results = await backtestEngine(seasonId);
      res.json(results);
    } catch (error) {
      res.status(500).json({ message: "Backtest failed", error: String(error) });
    }
  });

  // Sync/scrape data
  app.post(api.predictions.syncData.path, async (_req, res) => {
    try {
      await fetchAndProcessAllSeasons();
      res.json({ message: "Data sync complete" });
    } catch (error) {
      res.status(500).json({ message: "Sync failed", error: String(error) });
    }
  });

  // === SEED DATA ON STARTUP ===
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  if (await storage.hasData()) return;

  console.log("Seeding database with EPL data...");

  // 1. Create Teams
  const teamData = [
    { name: "Manchester City", shortName: "MCI", logoUrl: null, primaryColor: "#6CABDD" },
    { name: "Arsenal", shortName: "ARS", logoUrl: null, primaryColor: "#EF0107" },
    { name: "Liverpool", shortName: "LIV", logoUrl: null, primaryColor: "#C8102E" },
    { name: "Aston Villa", shortName: "AVL", logoUrl: null, primaryColor: "#95BBE5" },
    { name: "Tottenham Hotspur", shortName: "TOT", logoUrl: null, primaryColor: "#132257" },
    { name: "Chelsea", shortName: "CHE", logoUrl: null, primaryColor: "#034694" },
    { name: "Newcastle United", shortName: "NEW", logoUrl: null, primaryColor: "#241F20" },
    { name: "Manchester United", shortName: "MUN", logoUrl: null, primaryColor: "#DA291C" },
    { name: "Brighton & Hove Albion", shortName: "BHA", logoUrl: null, primaryColor: "#0057B8" },
  ];

  const teamsMap = new Map();
  for (const t of teamData) {
    const created = await storage.createTeam(t);
    teamsMap.set(t.name, created.id);
  }

  // 2. Create Seasons
  const seasonsData = [
    { name: "2023-2024", yearStart: 2023 },
    { name: "2022-2023", yearStart: 2022 },
    { name: "2021-2022", yearStart: 2021 },
  ];

  const seasonsMap = new Map();
  for (const s of seasonsData) {
    const created = await storage.createSeason(s);
    seasonsMap.set(s.name, created.id);
  }

  // 3. Create Standings
  const standings2324 = [
    { team: "Manchester City", pos: 1, p: 38, w: 28, d: 7, l: 3, gf: 96, ga: 34, pts: 91 },
    { team: "Arsenal", pos: 2, p: 38, w: 28, d: 5, l: 5, gf: 91, ga: 29, pts: 89 },
    { team: "Liverpool", pos: 3, p: 38, w: 24, d: 10, l: 4, gf: 86, ga: 41, pts: 82 },
    { team: "Aston Villa", pos: 4, p: 38, w: 20, d: 8, l: 10, gf: 76, ga: 61, pts: 68 },
    { team: "Tottenham Hotspur", pos: 5, p: 38, w: 20, d: 6, l: 12, gf: 74, ga: 61, pts: 66 },
    { team: "Chelsea", pos: 6, p: 38, w: 18, d: 9, l: 11, gf: 77, ga: 63, pts: 63 },
    { team: "Newcastle United", pos: 7, p: 38, w: 18, d: 6, l: 14, gf: 85, ga: 62, pts: 60 },
    { team: "Manchester United", pos: 8, p: 38, w: 18, d: 6, l: 14, gf: 57, ga: 58, pts: 60 },
  ];

  const standings2223 = [
    { team: "Manchester City", pos: 1, p: 38, w: 28, d: 5, l: 5, gf: 94, ga: 33, pts: 89 },
    { team: "Arsenal", pos: 2, p: 38, w: 26, d: 6, l: 6, gf: 88, ga: 43, pts: 84 },
    { team: "Manchester United", pos: 3, p: 38, w: 23, d: 6, l: 9, gf: 58, ga: 43, pts: 75 },
    { team: "Newcastle United", pos: 4, p: 38, w: 19, d: 14, l: 5, gf: 68, ga: 33, pts: 71 },
    { team: "Liverpool", pos: 5, p: 38, w: 19, d: 10, l: 9, gf: 75, ga: 47, pts: 67 },
    { team: "Brighton & Hove Albion", pos: 6, p: 38, w: 18, d: 8, l: 12, gf: 72, ga: 53, pts: 62 },
    { team: "Aston Villa", pos: 7, p: 38, w: 18, d: 7, l: 13, gf: 51, ga: 46, pts: 61 },
    { team: "Tottenham Hotspur", pos: 8, p: 38, w: 18, d: 6, l: 14, gf: 70, ga: 63, pts: 60 },
  ];

  const standings2122 = [
    { team: "Manchester City", pos: 1, p: 38, w: 29, d: 6, l: 3, gf: 99, ga: 26, pts: 93 },
    { team: "Liverpool", pos: 2, p: 38, w: 28, d: 8, l: 2, gf: 94, ga: 26, pts: 92 },
    { team: "Chelsea", pos: 3, p: 38, w: 21, d: 11, l: 6, gf: 76, ga: 33, pts: 74 },
    { team: "Tottenham Hotspur", pos: 4, p: 38, w: 22, d: 5, l: 11, gf: 69, ga: 40, pts: 71 },
    { team: "Arsenal", pos: 5, p: 38, w: 22, d: 3, l: 13, gf: 61, ga: 48, pts: 69 },
    { team: "Manchester United", pos: 6, p: 38, w: 16, d: 10, l: 12, gf: 57, ga: 57, pts: 58 },
  ];

  const allStandings = [
    { season: "2023-2024", data: standings2324 },
    { season: "2022-2023", data: standings2223 },
    { season: "2021-2022", data: standings2122 },
  ];

  for (const seasonSet of allStandings) {
    const seasonId = seasonsMap.get(seasonSet.season);
    for (const row of seasonSet.data) {
      const teamId = teamsMap.get(row.team);
      if (teamId) {
        await storage.createStanding({
          seasonId,
          teamId,
          position: row.pos,
          played: row.p,
          won: row.w,
          drawn: row.d,
          lost: row.l,
          gf: row.gf,
          ga: row.ga,
          points: row.pts
        });
      }
    }
  }

  console.log("Seeding complete!");
}
