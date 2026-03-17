import axios from "axios";
import { parse } from "csv-parse/sync";
import { db } from "./db";
import { teams, seasons, standings, matches } from "@shared/schema";
import { eq, and } from "drizzle-orm";

// Cover 6 seasons for robust statistical analysis
const SEASON_URLS = [
  { name: "2024-2025", url: "https://www.football-data.co.uk/mmz4281/2425/E0.csv", year: 2024 },
  { name: "2023-2024", url: "https://www.football-data.co.uk/mmz4281/2324/E0.csv", year: 2023 },
  { name: "2022-2023", url: "https://www.football-data.co.uk/mmz4281/2223/E0.csv", year: 2022 },
  { name: "2021-2022", url: "https://www.football-data.co.uk/mmz4281/2122/E0.csv", year: 2021 },
  { name: "2020-2021", url: "https://www.football-data.co.uk/mmz4281/2021/E0.csv", year: 2020 },
  { name: "2019-2020", url: "https://www.football-data.co.uk/mmz4281/1920/E0.csv", year: 2019 },
];

function safeInt(val: string | undefined): number | null {
  if (!val || val.trim() === '') return null;
  const n = parseInt(val);
  return isNaN(n) ? null : n;
}

function safeFloat(val: string | undefined): number | null {
  if (!val || val.trim() === '') return null;
  const n = parseFloat(val);
  return isNaN(n) ? null : n;
}

export async function fetchAndProcessAllSeasons() {
  console.log("Starting comprehensive data fetch from Football-Data.co.uk...");

  for (const s of SEASON_URLS) {
    console.log(`Processing season ${s.name}...`);
    try {
      const response = await axios.get(s.url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
        }
      });
      const records: Record<string, string>[] = parse(response.data, {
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

        if (isNaN(fthg) || isNaN(ftag) || !res) continue;

        // Accumulate standings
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

        // Store individual match data
        const existingMatch = await db.select().from(matches).where(
          and(
            eq(matches.seasonId, season.id),
            eq(matches.homeTeam, homeTeam),
            eq(matches.awayTeam, awayTeam),
            eq(matches.matchDate, row.Date || '')
          )
        ).limit(1);

        if (existingMatch.length === 0) {
          await db.insert(matches).values({
            seasonId: season.id,
            matchDate: row.Date || '',
            homeTeam,
            awayTeam,
            fthg,
            ftag,
            ftr: res,
            hthg: safeInt(row.HTHG),
            htag: safeInt(row.HTAG),
            htr: row.HTR || null,
            homeShots: safeInt(row.HS),
            awayShots: safeInt(row.AS),
            homeShotsTarget: safeInt(row.HST),
            awayShotsTarget: safeInt(row.AST),
            homeCorners: safeInt(row.HC),
            awayCorners: safeInt(row.AC),
            homeFouls: safeInt(row.HF),
            awayFouls: safeInt(row.AF),
            homeYellow: safeInt(row.HY),
            awayYellow: safeInt(row.AY),
            homeRed: safeInt(row.HR),
            awayRed: safeInt(row.AR),
            // Try multiple bookmaker columns for odds
            oddsHomeWin: safeFloat(row.B365H) || safeFloat(row.BWH) || safeFloat(row.PSH),
            oddsDraw: safeFloat(row.B365D) || safeFloat(row.BWD) || safeFloat(row.PSD),
            oddsAwayWin: safeFloat(row.B365A) || safeFloat(row.BWA) || safeFloat(row.PSA),
            oddsOver25: safeFloat(row['B365>2.5']) || safeFloat(row['P>2.5']),
            oddsUnder25: safeFloat(row['B365<2.5']) || safeFloat(row['P<2.5']),
          });
        }
      }

      // Sort and store standings
      const sortedTeams = Object.entries(teamStats).map(([name, stats]) => ({
        name,
        ...stats,
      })).sort((a: any, b: any) => {
        if (b.pts !== a.pts) return b.pts - a.pts;
        const gdA = a.gf - a.ga;
        const gdB = b.gf - b.ga;
        if (gdB !== gdA) return gdB - gdA;
        return b.gf - a.gf;
      });

      // Upsert teams and standings
      for (let i = 0; i < sortedTeams.length; i++) {
        const tData = sortedTeams[i] as any;
        let [team] = await db.select().from(teams).where(eq(teams.name, tData.name)).limit(1);
        if (!team) {
          [team] = await db.insert(teams).values({
            name: tData.name,
            shortName: tData.name.substring(0, 3).toUpperCase(),
            primaryColor: "#CCCCCC"
          }).returning();
        }

        const [existing] = await db.select().from(standings).where(
          and(eq(standings.seasonId, season.id), eq(standings.teamId, team.id))
        ).limit(1);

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

      console.log(`Season ${s.name}: ${records.length} matches processed, ${sortedTeams.length} teams`);
    } catch (error) {
      console.error(`Error processing season ${s.name}:`, error);
    }
  }
  console.log("Data sync complete!");
}

// Run directly if called as script
const isDirectRun = process.argv[1]?.endsWith('scrape.ts') || process.argv[1]?.endsWith('scrape.js');
if (isDirectRun) {
  fetchAndProcessAllSeasons().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
}
