import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";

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
    
    // Check if teamIds query param exists and parse it
    // Note: shared/routes.ts defines input as object with optional teamIds string
    // Express query params are strings
    if (req.query.teamIds && typeof req.query.teamIds === 'string') {
        teamIds = req.query.teamIds.split(',').map(Number).filter(n => !isNaN(n));
    }

    const trends = await storage.getTeamTrends(teamIds);
    
    // Map to API response format (teamName + data)
    // We need to look up team names. 
    // Optimization: storage.getTeamTrends could return names, but let's just fetch teams again or refactor storage.
    // For MVP, simple fetch all teams map is fast enough.
    const allTeams = await storage.getAllTeams();
    const teamMap = new Map(allTeams.map(t => [t.id, t.name]));

    const response = trends.map(t => ({
      teamName: teamMap.get(t.teamId) || "Unknown Team",
      data: t.data
    }));

    res.json(response);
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
    { name: "Manchester City", shortName: "MCI", primaryColor: "#6CABDD" },
    { name: "Arsenal", shortName: "ARS", primaryColor: "#EF0107" },
    { name: "Liverpool", shortName: "LIV", primaryColor: "#C8102E" },
    { name: "Aston Villa", shortName: "AVL", primaryColor: "#95BBE5" }, // Using simplified colors
    { name: "Tottenham Hotspur", shortName: "TOT", primaryColor: "#132257" },
    { name: "Chelsea", shortName: "CHE", primaryColor: "#034694" },
    { name: "Newcastle United", shortName: "NEW", primaryColor: "#241F20" },
    { name: "Manchester United", shortName: "MUN", primaryColor: "#DA291C" },
    { name: "Brighton & Hove Albion", shortName: "BHA", primaryColor: "#0057B8" },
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

  // 3. Create Standings (Top 6-8 per season based on search results)
  
  // 2023-2024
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

  // 2022-2023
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

  // 2021-2022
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
      // Skip if team not in our subset (e.g. Brighton in 23-24 might not be in our initial list if we missed it)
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
