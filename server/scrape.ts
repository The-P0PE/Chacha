import axios from "axios";
import { parse } from "csv-parse/sync";
import { db } from "./db";
import { teams, seasons, standings } from "@shared/schema";
import { eq, and } from "drizzle-orm";

const SEASON_URLS = [
  { name: "2023-2024", url: "https://www.football-data.co.uk/mmz4281/2324/E0.csv", year: 2023 },
  { name: "2022-2023", url: "https://www.football-data.co.uk/mmz4281/2223/E0.csv", year: 2022 },
  { name: "2021-2022", url: "https://www.football-data.co.uk/mmz4281/2122/E0.csv", year: 2021 },
];

async function fetchAndProcess() {
  console.log("Starting data fetch from Football-Data.co.uk...");

  for (const s of SEASON_URLS) {
    console.log(`Processing season ${s.name}...`);
    try {
      const response = await axios.get(s.url);
      const records = parse(response.data, {
        columns: true,
        skip_empty_lines: true,
      });

      // Find or create season
      let [season] = await db.select().from(seasons).where(eq(seasons.name, s.name)).limit(1);
      if (!season) {
        [season] = await db.insert(seasons).values({ name: s.name, yearStart: s.year }).returning();
      }

      const teamStats: Record<string, any> = {};

      for (const row of records) {
        const homeTeam = row.HomeTeam;
        const awayTeam = row.AwayTeam;
        const fthg = parseInt(row.FTHG);
        const ftag = parseInt(row.FTAG);
        const res = row.FTR;

        if (!teamStats[homeTeam]) teamStats[homeTeam] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
        if (!teamStats[awayTeam]) teamStats[awayTeam] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };

        teamStats[homeTeam].p++;
        teamStats[awayTeam].p++;
        teamStats[homeTeam].gf += fthg;
        teamStats[homeTeam].ga += ftag;
        teamStats[awayTeam].gf += ftag;
        teamStats[awayTeam].ga += fthg;

        if (res === 'H') {
          teamStats[homeTeam].w++;
          teamStats[homeTeam].pts += 3;
          teamStats[awayTeam].l++;
        } else if (res === 'A') {
          teamStats[awayTeam].w++;
          teamStats[awayTeam].pts += 3;
          teamStats[homeTeam].l++;
        } else {
          teamStats[homeTeam].d++;
          teamStats[homeTeam].pts += 1;
          teamStats[awayTeam].d++;
          teamStats[awayTeam].pts += 1;
        }
      }

      // Convert teamStats to sorted list
      const sortedTeams = Object.entries(teamStats).map(([name, stats]) => ({
        name,
        ...stats,
      })).sort((a, b) => {
        if (b.pts !== a.pts) return b.pts - a.pts;
        const gdA = a.gf - a.ga;
        const gdB = b.gf - b.ga;
        if (gdB !== gdA) return gdB - gdA;
        return b.gf - a.gf;
      });

      // Update teams and standings
      for (let i = 0; i < sortedTeams.length; i++) {
        const tData = sortedTeams[i];
        let [team] = await db.select().from(teams).where(eq(teams.name, tData.name)).limit(1);
        if (!team) {
          [team] = await db.insert(teams).values({
            name: tData.name,
            shortName: tData.name.substring(0, 3).toUpperCase(),
            primaryColor: "#CCCCCC"
          }).returning();
        }

        // Check if standing exists
        const [existing] = await db.select().from(standings).where(and(eq(standings.seasonId, season.id), eq(standings.teamId, team.id))).limit(1);
        const standingData = {
          seasonId: season.id,
          teamId: team.id,
          position: i + 1,
          played: tData.p,
          won: tData.w,
          drawn: tData.d,
          lost: tData.l,
          gf: tData.gf,
          ga: tData.ga,
          points: tData.pts,
        };

        if (existing) {
          await db.update(standings).set(standingData).where(eq(standings.id, existing.id));
        } else {
          await db.insert(standings).values(standingData);
        }
      }
    } catch (error) {
      console.error(`Error processing season ${s.name}:`, error);
    }
  }
  console.log("Data sync complete!");
}

fetchAndProcess();
