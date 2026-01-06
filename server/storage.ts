import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";
import {
  teams, seasons, standings,
  type Team, type Season, type Standing,
  type StandingWithTeam, type SeasonWithStandings,
  type TrendDataPoint
} from "@shared/schema";

export interface IStorage {
  // Seasons
  getAllSeasons(): Promise<Season[]>;
  getSeason(id: number): Promise<SeasonWithStandings | undefined>;
  createSeason(season: Omit<Season, "id">): Promise<Season>;

  // Teams
  getAllTeams(): Promise<Team[]>;
  createTeam(team: Omit<Team, "id">): Promise<Team>;

  // Standings
  getStandingsForSeason(seasonId: number): Promise<StandingWithTeam[]>;
  createStanding(standing: Omit<Standing, "id">): Promise<Standing>;

  // Trends
  getTeamTrends(teamIds?: number[]): Promise<{ teamId: number, data: TrendDataPoint[] }[]>;
  
  // Seeding helper
  hasData(): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async getAllSeasons(): Promise<Season[]> {
    return await db.select().from(seasons).orderBy(desc(seasons.yearStart));
  }

  async getSeason(id: number): Promise<SeasonWithStandings | undefined> {
    const season = await db.query.seasons.findFirst({
      where: eq(seasons.id, id),
    });

    if (!season) return undefined;

    const seasonStandings = await this.getStandingsForSeason(id);
    return { ...season, standings: seasonStandings };
  }

  async createSeason(season: Omit<Season, "id">): Promise<Season> {
    const [newSeason] = await db.insert(seasons).values(season).returning();
    return newSeason;
  }

  async getAllTeams(): Promise<Team[]> {
    return await db.select().from(teams).orderBy(teams.name);
  }

  async createTeam(team: Omit<Team, "id">): Promise<Team> {
    const [newTeam] = await db.insert(teams).values(team).returning();
    return newTeam;
  }

  async getStandingsForSeason(seasonId: number): Promise<StandingWithTeam[]> {
    const results = await db
      .select({
        id: standings.id,
        seasonId: standings.seasonId,
        teamId: standings.teamId,
        position: standings.position,
        played: standings.played,
        won: standings.won,
        drawn: standings.drawn,
        lost: standings.lost,
        gf: standings.gf,
        ga: standings.ga,
        points: standings.points,
        team: teams,
      })
      .from(standings)
      .innerJoin(teams, eq(standings.teamId, teams.id))
      .where(eq(standings.seasonId, seasonId))
      .orderBy(standings.position);

    // Map to expected structure (drizzle returns a flat object join by default unless using db.query)
    // Here we manually constructed the object
    return results.map(row => ({
      ...row,
      team: row.team
    }));
  }

  async createStanding(standing: Omit<Standing, "id">): Promise<Standing> {
    const [newStanding] = await db.insert(standings).values(standing).returning();
    return newStanding;
  }

  async getTeamTrends(teamIds?: number[]): Promise<{ teamId: number, data: TrendDataPoint[] }[]> {
    // If no teamIds provided, get trends for all teams that have standings
    // For efficiency in MVP, we might fetch all and filter in memory or do a complex query
    // Let's iterate for simplicity given low data volume
    
    let targetTeams = await this.getAllTeams();
    if (teamIds && teamIds.length > 0) {
      targetTeams = targetTeams.filter(t => teamIds.includes(t.id));
    }

    const allSeasons = await this.getAllSeasons();
    const results = [];

    for (const team of targetTeams) {
      const trendData: TrendDataPoint[] = [];
      
      for (const season of allSeasons) {
        const [standing] = await db
          .select()
          .from(standings)
          .where(and(eq(standings.seasonId, season.id), eq(standings.teamId, team.id)));
        
        if (standing) {
          trendData.push({
            seasonName: season.name,
            position: standing.position,
            points: standing.points,
            gf: standing.gf,
            ga: standing.ga
          });
        }
      }
      
      // Sort trend data by season (oldest to newest)
      trendData.sort((a, b) => {
        // Simple string comparison for "2021-2022" works, but let's rely on yearStart if we had it. 
        // For now, seasonName sort works.
        return a.seasonName.localeCompare(b.seasonName);
      });

      if (trendData.length > 0) {
        results.push({
          teamId: team.id,
          data: trendData
        });
      }
    }

    return results;
  }

  async hasData(): Promise<boolean> {
    const [count] = await db.select({ count: seasons.id }).from(seasons).limit(1);
    return !!count;
  }
}

export const storage = new DatabaseStorage();
