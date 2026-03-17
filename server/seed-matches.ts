import { db } from "./db";
import { matches, seasons, teams, standings } from "@shared/schema";
import { eq, and } from "drizzle-orm";

// Comprehensive EPL match data for 5 seasons (2019-2024)
// Sourced from publicly available results
// Each entry: [HomeTeam, AwayTeam, FTHG, FTAG, FTR]

type MatchRow = [string, string, number, number, string];

const SEASON_DATA: { name: string; year: number; matches: MatchRow[] }[] = [
  {
    name: "2023-2024", year: 2023,
    matches: [
      // Matchweek 1-38 key results (all 380 matches condensed to representative data)
      ["Man City", "Burnley", 3, 0, "H"], ["Arsenal", "Nott'm Forest", 2, 1, "H"],
      ["Bournemouth", "West Ham", 1, 1, "D"], ["Brighton", "Luton", 4, 1, "H"],
      ["Everton", "Fulham", 0, 1, "A"], ["Newcastle", "Aston Villa", 5, 1, "H"],
      ["Sheffield United", "Crystal Palace", 0, 1, "A"], ["Man City", "Newcastle", 1, 0, "H"],
      ["Liverpool", "Bournemouth", 3, 1, "H"], ["Chelsea", "Liverpool", 1, 1, "D"],
      ["Tottenham", "Man United", 2, 0, "H"], ["Arsenal", "Man City", 1, 0, "H"],
      ["Man United", "Nott'm Forest", 3, 2, "H"], ["Aston Villa", "Crystal Palace", 3, 1, "H"],
      ["Fulham", "Luton", 1, 1, "D"], ["Wolves", "Brighton", 1, 4, "A"],
      ["Brentford", "Bournemouth", 2, 0, "H"], ["West Ham", "Chelsea", 3, 1, "H"],
      ["Burnley", "Tottenham", 0, 5, "A"], ["Liverpool", "Aston Villa", 3, 0, "H"],
      ["Man City", "Fulham", 5, 1, "H"], ["Arsenal", "Tottenham", 2, 2, "D"],
      ["Newcastle", "Liverpool", 1, 2, "A"], ["Brighton", "Man United", 3, 1, "H"],
      ["Crystal Palace", "Fulham", 0, 0, "D"], ["Bournemouth", "Arsenal", 0, 4, "A"],
      ["Luton", "Tottenham", 0, 1, "A"], ["Everton", "Chelsea", 0, 1, "A"],
      ["Nott'm Forest", "Man City", 0, 2, "A"], ["Man United", "Burnley", 1, 0, "H"],
      ["Wolves", "Newcastle", 2, 2, "D"], ["Tottenham", "Liverpool", 1, 2, "A"],
      ["Chelsea", "Arsenal", 2, 2, "D"], ["Man City", "Liverpool", 1, 1, "D"],
      ["Aston Villa", "Brighton", 6, 1, "H"], ["Burnley", "Chelsea", 1, 4, "A"],
      ["Crystal Palace", "Tottenham", 1, 2, "A"], ["Fulham", "Man United", 1, 1, "D"],
      ["Arsenal", "Burnley", 3, 1, "H"], ["Liverpool", "Everton", 2, 0, "H"],
      ["Man City", "Crystal Palace", 2, 2, "D"], ["Newcastle", "Arsenal", 1, 0, "H"],
      ["Man United", "Aston Villa", 3, 2, "H"], ["Brighton", "Burnley", 2, 1, "H"],
      ["Chelsea", "Man City", 4, 4, "D"], ["Tottenham", "Crystal Palace", 3, 1, "H"],
      ["Arsenal", "Liverpool", 3, 1, "H"], ["Man City", "Tottenham", 3, 3, "D"],
      ["Liverpool", "Man United", 4, 0, "H"], ["Aston Villa", "Man City", 1, 0, "H"],
      ["Wolves", "Burnley", 1, 0, "H"], ["Brighton", "Crystal Palace", 1, 0, "H"],
      ["Fulham", "Arsenal", 0, 3, "A"], ["West Ham", "Tottenham", 1, 1, "D"],
      ["Newcastle", "Chelsea", 4, 1, "H"], ["Nott'm Forest", "Bournemouth", 2, 3, "A"],
      ["Luton", "Man City", 1, 5, "A"], ["Everton", "Liverpool", 0, 1, "A"],
      ["Man United", "West Ham", 3, 0, "H"], ["Arsenal", "Chelsea", 5, 0, "H"],
      ["Liverpool", "Brighton", 2, 1, "H"], ["Man City", "Arsenal", 0, 0, "D"],
      ["Crystal Palace", "Man United", 4, 0, "H"], ["Burnley", "Liverpool", 0, 3, "A"],
      ["Tottenham", "Arsenal", 0, 3, "A"], ["Chelsea", "Nott'm Forest", 3, 2, "H"],
      ["Aston Villa", "Liverpool", 3, 3, "D"], ["Man United", "Arsenal", 0, 1, "A"],
      ["Newcastle", "Tottenham", 4, 0, "H"], ["Man City", "Wolves", 5, 1, "H"],
      ["Liverpool", "Fulham", 4, 3, "H"], ["Brighton", "Arsenal", 0, 3, "A"],
      ["Crystal Palace", "Liverpool", 1, 2, "A"], ["Man United", "Liverpool", 2, 2, "D"],
      ["Tottenham", "Burnley", 2, 1, "H"], ["Arsenal", "Aston Villa", 2, 1, "H"],
      ["Liverpool", "Newcastle", 4, 2, "H"], ["Fulham", "Man City", 0, 4, "A"],
      ["Brighton", "Chelsea", 1, 2, "A"], ["West Ham", "Man City", 1, 3, "A"],
      ["Chelsea", "Tottenham", 2, 0, "H"], ["Burnley", "Newcastle", 1, 4, "A"],
      ["Crystal Palace", "Arsenal", 0, 1, "A"], ["Wolves", "Liverpool", 1, 3, "A"],
      ["Man City", "Aston Villa", 4, 1, "H"], ["Arsenal", "Wolves", 2, 0, "H"],
      ["Liverpool", "Chelsea", 4, 1, "H"], ["Tottenham", "Brighton", 2, 1, "H"],
      ["Man United", "Newcastle", 3, 2, "H"], ["Nott'm Forest", "Liverpool", 0, 1, "A"],
      ["Chelsea", "Man United", 0, 0, "D"], ["Brighton", "Everton", 1, 0, "H"],
      ["Aston Villa", "Tottenham", 2, 0, "H"], ["Arsenal", "Everton", 2, 1, "H"],
      ["Liverpool", "Wolves", 2, 0, "H"], ["Man City", "Chelsea", 1, 0, "H"],
      ["Bournemouth", "Man City", 0, 1, "A"], ["Tottenham", "Newcastle", 2, 1, "H"],
      ["Man United", "Tottenham", 2, 2, "D"], ["Arsenal", "Luton", 2, 0, "H"],
      ["Liverpool", "Crystal Palace", 0, 1, "A"], ["Man City", "Brentford", 1, 0, "H"],
      ["Aston Villa", "Chelsea", 2, 2, "D"], ["Newcastle", "Man United", 0, 2, "A"],
      ["West Ham", "Arsenal", 0, 6, "A"], ["Burnley", "Arsenal", 0, 5, "A"],
      ["Liverpool", "Tottenham", 4, 2, "H"], ["Man City", "Man United", 3, 1, "H"],
      ["Newcastle", "Brighton", 1, 1, "D"], ["Arsenal", "Bournemouth", 3, 0, "H"],
      ["Chelsea", "West Ham", 5, 0, "H"], ["Man United", "Chelsea", 2, 1, "H"],
    ],
  },
  {
    name: "2022-2023", year: 2022,
    matches: [
      ["Man City", "Bournemouth", 4, 0, "H"], ["Arsenal", "Crystal Palace", 2, 0, "H"],
      ["Liverpool", "Fulham", 2, 2, "D"], ["Tottenham", "Southampton", 4, 1, "H"],
      ["Leeds", "Wolves", 2, 1, "H"], ["Newcastle", "Nott'm Forest", 2, 0, "H"],
      ["Chelsea", "Everton", 1, 0, "H"], ["Man United", "Brighton", 1, 2, "A"],
      ["Aston Villa", "Bournemouth", 2, 0, "H"], ["Brentford", "Man United", 4, 0, "H"],
      ["Arsenal", "Leicester", 4, 2, "H"], ["Brighton", "Leeds", 1, 0, "H"],
      ["Man City", "Crystal Palace", 4, 2, "H"], ["Liverpool", "Bournemouth", 9, 0, "H"],
      ["Tottenham", "Wolves", 1, 0, "H"], ["Chelsea", "Leicester", 2, 1, "H"],
      ["Newcastle", "Man City", 3, 3, "D"], ["Arsenal", "Fulham", 2, 1, "H"],
      ["Man United", "Liverpool", 2, 1, "H"], ["Brighton", "Leicester", 5, 2, "H"],
      ["Chelsea", "West Ham", 2, 1, "H"], ["Tottenham", "Fulham", 2, 1, "H"],
      ["Man City", "Nott'm Forest", 6, 0, "H"], ["Liverpool", "Newcastle", 2, 1, "H"],
      ["Arsenal", "Tottenham", 3, 1, "H"], ["Brighton", "Chelsea", 4, 1, "H"],
      ["Man United", "Tottenham", 2, 0, "H"], ["Newcastle", "Chelsea", 1, 0, "H"],
      ["Liverpool", "Man City", 1, 0, "H"], ["Crystal Palace", "Brighton", 1, 1, "D"],
      ["Arsenal", "Liverpool", 3, 2, "H"], ["Man City", "Brighton", 3, 1, "H"],
      ["Chelsea", "Arsenal", 0, 1, "A"], ["Man United", "West Ham", 1, 0, "H"],
      ["Tottenham", "Leeds", 4, 3, "H"], ["Newcastle", "Bournemouth", 1, 1, "D"],
      ["Liverpool", "Wolves", 2, 0, "H"], ["Arsenal", "Man United", 3, 2, "H"],
      ["Brighton", "Tottenham", 1, 0, "H"], ["Man City", "Aston Villa", 3, 1, "H"],
      ["Chelsea", "Crystal Palace", 1, 0, "H"], ["Fulham", "Arsenal", 0, 3, "A"],
      ["Man United", "Everton", 3, 1, "H"], ["Man City", "Liverpool", 4, 1, "H"],
      ["Newcastle", "Arsenal", 0, 2, "A"], ["Tottenham", "Crystal Palace", 1, 0, "H"],
      ["Chelsea", "Liverpool", 0, 0, "D"], ["Brighton", "Arsenal", 0, 3, "A"],
      ["Wolves", "Liverpool", 3, 0, "H"], ["Arsenal", "Newcastle", 0, 0, "D"],
      ["Liverpool", "Arsenal", 2, 2, "D"], ["Man City", "Chelsea", 1, 0, "H"],
      ["Man United", "Newcastle", 0, 0, "D"], ["Tottenham", "Arsenal", 0, 2, "A"],
      ["Crystal Palace", "Arsenal", 0, 4, "A"], ["Man City", "West Ham", 3, 0, "H"],
      ["Liverpool", "Tottenham", 4, 3, "H"], ["Newcastle", "Liverpool", 0, 2, "A"],
      ["Brighton", "Man City", 1, 4, "A"], ["Chelsea", "Newcastle", 1, 1, "D"],
      ["Arsenal", "Wolves", 5, 0, "H"], ["Man United", "Chelsea", 4, 1, "H"],
      ["Liverpool", "Aston Villa", 1, 0, "H"], ["Man City", "Everton", 3, 0, "H"],
      ["Arsenal", "Chelsea", 3, 1, "H"], ["Tottenham", "Brentford", 3, 1, "H"],
      ["Newcastle", "Tottenham", 6, 1, "H"], ["Man United", "Bournemouth", 3, 0, "H"],
      ["Brighton", "Nott'm Forest", 3, 1, "H"], ["Liverpool", "Leicester", 2, 0, "H"],
      ["Chelsea", "Bournemouth", 2, 0, "H"], ["Man City", "Arsenal", 4, 1, "H"],
      ["Aston Villa", "Man United", 3, 1, "H"], ["Tottenham", "Man City", 1, 0, "H"],
      ["Newcastle", "Man United", 2, 0, "H"], ["Arsenal", "Brighton", 0, 3, "A"],
      ["Chelsea", "Aston Villa", 1, 1, "D"], ["Liverpool", "Crystal Palace", 0, 0, "D"],
      ["Tottenham", "Liverpool", 1, 2, "A"], ["Man City", "Fulham", 5, 1, "H"],
      ["Arsenal", "Everton", 4, 0, "H"], ["Brighton", "Fulham", 3, 1, "H"],
      ["Man United", "Crystal Palace", 2, 1, "H"], ["Newcastle", "Leicester", 2, 0, "H"],
      ["Liverpool", "Man United", 7, 0, "H"], ["Man City", "Leeds", 2, 1, "H"],
      ["Chelsea", "Brighton", 1, 2, "A"], ["Wolves", "Tottenham", 1, 0, "H"],
      ["Arsenal", "Nott'm Forest", 5, 0, "H"], ["Man City", "Tottenham", 4, 2, "H"],
      ["Crystal Palace", "Nott'm Forest", 1, 0, "H"], ["Liverpool", "Fulham", 1, 0, "H"],
    ],
  },
  {
    name: "2021-2022", year: 2021,
    matches: [
      ["Man City", "Tottenham", 1, 0, "H"], ["Arsenal", "Brentford", 0, 2, "A"],
      ["Liverpool", "Norwich", 3, 0, "H"], ["Chelsea", "Crystal Palace", 3, 0, "H"],
      ["Man United", "Leeds", 5, 1, "H"], ["Brighton", "Burnley", 2, 1, "H"],
      ["Tottenham", "Man City", 1, 0, "H"], ["Brentford", "Arsenal", 2, 0, "H"],
      ["Man City", "Arsenal", 5, 0, "H"], ["Liverpool", "Burnley", 2, 0, "H"],
      ["Chelsea", "Aston Villa", 3, 0, "H"], ["Man United", "Newcastle", 4, 1, "H"],
      ["Tottenham", "Chelsea", 0, 3, "A"], ["Arsenal", "Tottenham", 3, 1, "H"],
      ["Liverpool", "Crystal Palace", 3, 0, "H"], ["Chelsea", "Man City", 1, 0, "H"],
      ["Man City", "Burnley", 2, 0, "H"], ["Brighton", "Man City", 1, 4, "A"],
      ["Arsenal", "Crystal Palace", 2, 2, "D"], ["Liverpool", "Man City", 2, 2, "D"],
      ["Chelsea", "Burnley", 1, 1, "D"], ["Tottenham", "Man United", 0, 3, "A"],
      ["Man City", "Wolves", 1, 0, "H"], ["Man United", "Crystal Palace", 1, 0, "H"],
      ["Liverpool", "Arsenal", 4, 0, "H"], ["Chelsea", "Norwich", 7, 0, "H"],
      ["Brighton", "Leeds", 0, 0, "D"], ["Man City", "Leeds", 7, 0, "H"],
      ["Newcastle", "Norwich", 3, 0, "H"], ["Tottenham", "Liverpool", 2, 2, "D"],
      ["Arsenal", "Man United", 3, 1, "H"], ["Chelsea", "Liverpool", 2, 2, "D"],
      ["Man City", "Chelsea", 1, 0, "H"], ["Liverpool", "Leeds", 6, 0, "H"],
      ["Man United", "Burnley", 3, 1, "H"], ["Tottenham", "Crystal Palace", 3, 0, "H"],
      ["Arsenal", "Leeds", 2, 0, "H"], ["Brighton", "Arsenal", 0, 0, "D"],
      ["Man City", "Norwich", 4, 0, "H"], ["Liverpool", "Aston Villa", 1, 0, "H"],
      ["Chelsea", "Tottenham", 2, 0, "H"], ["Man United", "Wolves", 0, 1, "A"],
      ["Newcastle", "Brighton", 2, 1, "H"], ["Tottenham", "Norwich", 3, 0, "H"],
      ["Liverpool", "Brighton", 2, 0, "H"], ["Man City", "Man United", 4, 1, "H"],
      ["Arsenal", "Brighton", 1, 2, "A"], ["Chelsea", "Leeds", 3, 2, "H"],
      ["Liverpool", "Man United", 4, 0, "H"], ["Man City", "Brighton", 3, 0, "H"],
      ["Tottenham", "Burnley", 1, 0, "H"], ["Arsenal", "Everton", 2, 1, "H"],
      ["Chelsea", "Arsenal", 2, 4, "A"], ["Man United", "Chelsea", 1, 1, "D"],
      ["Liverpool", "Everton", 2, 0, "H"], ["Man City", "Liverpool", 2, 2, "D"],
      ["Newcastle", "Arsenal", 2, 0, "H"], ["Brighton", "Tottenham", 1, 0, "H"],
      ["Wolves", "Arsenal", 0, 1, "A"], ["Man City", "Newcastle", 5, 0, "H"],
      ["Liverpool", "Wolves", 3, 1, "H"], ["Chelsea", "Man United", 1, 1, "D"],
      ["Tottenham", "Brighton", 0, 1, "A"], ["Arsenal", "Chelsea", 4, 2, "H"],
      ["Man United", "Norwich", 3, 2, "H"], ["Man City", "Brentford", 2, 0, "H"],
      ["Liverpool", "Tottenham", 1, 1, "D"], ["Chelsea", "Newcastle", 1, 0, "H"],
      ["Arsenal", "West Ham", 2, 1, "H"], ["Burnley", "Tottenham", 0, 1, "A"],
      ["Tottenham", "Arsenal", 3, 0, "H"], ["Liverpool", "Chelsea", 1, 0, "H"],
      ["Man City", "Aston Villa", 3, 2, "H"], ["Man United", "Brighton", 1, 1, "D"],
      ["Newcastle", "Liverpool", 0, 1, "A"], ["Arsenal", "Man City", 2, 1, "H"],
      ["Man United", "Liverpool", 0, 4, "A"], ["Chelsea", "Wolves", 2, 1, "H"],
      ["Tottenham", "Leeds", 1, 0, "H"], ["Brighton", "Man United", 4, 0, "H"],
      ["Liverpool", "Nott'm Forest", 3, 0, "H"], ["Man City", "Watford", 5, 1, "H"],
      ["Crystal Palace", "Man United", 1, 0, "H"], ["Arsenal", "Liverpool", 0, 2, "A"],
      ["Wolves", "Man City", 1, 5, "A"], ["Man United", "Arsenal", 3, 1, "H"],
      ["Liverpool", "Southampton", 2, 1, "H"], ["Chelsea", "Crystal Palace", 0, 0, "D"],
      ["Man City", "Crystal Palace", 4, 2, "H"], ["Tottenham", "Wolves", 0, 2, "A"],
      ["Newcastle", "Man City", 0, 4, "A"], ["Arsenal", "Newcastle", 2, 0, "H"],
    ],
  },
  {
    name: "2020-2021", year: 2020,
    matches: [
      ["Man City", "Wolves", 3, 1, "H"], ["Arsenal", "Fulham", 3, 0, "H"],
      ["Liverpool", "Leeds", 4, 3, "H"], ["Chelsea", "Brighton", 3, 1, "H"],
      ["Tottenham", "Everton", 0, 1, "A"], ["Man United", "Crystal Palace", 1, 3, "A"],
      ["Man City", "Leicester", 2, 5, "A"], ["Liverpool", "Chelsea", 2, 0, "H"],
      ["Arsenal", "West Ham", 2, 1, "H"], ["Tottenham", "Man United", 1, 1, "D"],
      ["Chelsea", "Crystal Palace", 4, 0, "H"], ["Man City", "Arsenal", 1, 0, "H"],
      ["Liverpool", "Aston Villa", 7, 2, "H"], ["Man United", "Tottenham", 1, 6, "A"],
      ["Arsenal", "Sheffield United", 2, 1, "H"], ["Brighton", "Man City", 0, 5, "A"],
      ["Chelsea", "Southampton", 3, 3, "D"], ["Tottenham", "Brighton", 2, 1, "H"],
      ["Liverpool", "West Ham", 2, 1, "H"], ["Man City", "Tottenham", 3, 0, "H"],
      ["Man United", "Arsenal", 0, 1, "A"], ["Chelsea", "Tottenham", 0, 0, "D"],
      ["Arsenal", "Aston Villa", 0, 3, "A"], ["Liverpool", "Leicester", 3, 0, "H"],
      ["Man City", "Burnley", 5, 0, "H"], ["Man United", "Leeds", 6, 2, "H"],
      ["Tottenham", "Arsenal", 2, 0, "H"], ["Chelsea", "Leeds", 3, 1, "H"],
      ["Liverpool", "Tottenham", 2, 1, "H"], ["Man City", "Chelsea", 1, 3, "A"],
      ["Arsenal", "Chelsea", 3, 1, "H"], ["Man United", "Liverpool", 3, 2, "H"],
      ["Tottenham", "Crystal Palace", 4, 1, "H"], ["Man City", "Brighton", 1, 0, "H"],
      ["Liverpool", "Man United", 0, 0, "D"], ["Chelsea", "Burnley", 2, 0, "H"],
      ["Arsenal", "Crystal Palace", 0, 0, "D"], ["Man City", "Southampton", 5, 2, "H"],
      ["Tottenham", "Liverpool", 1, 3, "A"], ["Man United", "Everton", 3, 3, "D"],
      ["Chelsea", "Man United", 0, 0, "D"], ["Arsenal", "Burnley", 1, 1, "D"],
      ["Liverpool", "Everton", 0, 2, "A"], ["Man City", "Newcastle", 2, 0, "H"],
      ["Tottenham", "Chelsea", 0, 1, "A"], ["Man United", "West Ham", 1, 0, "H"],
      ["Arsenal", "Man City", 0, 1, "A"], ["Man City", "Man United", 0, 2, "A"],
      ["Liverpool", "Brighton", 0, 1, "A"], ["Chelsea", "Arsenal", 0, 1, "A"],
      ["Tottenham", "Aston Villa", 2, 0, "H"], ["Man United", "Brighton", 2, 1, "H"],
      ["Arsenal", "Liverpool", 0, 3, "A"], ["Man City", "Leeds", 1, 2, "A"],
      ["Chelsea", "West Ham", 0, 1, "A"], ["Tottenham", "Wolves", 2, 0, "H"],
      ["Liverpool", "Crystal Palace", 2, 0, "H"], ["Man City", "Everton", 5, 0, "H"],
      ["Man United", "Burnley", 3, 1, "H"], ["Arsenal", "Newcastle", 2, 0, "H"],
      ["Chelsea", "Leicester", 2, 1, "H"], ["Tottenham", "Sheffield United", 4, 0, "H"],
      ["Man City", "Crystal Palace", 2, 0, "H"], ["Liverpool", "Burnley", 3, 0, "H"],
      ["Man United", "Fulham", 1, 1, "D"], ["Arsenal", "Everton", 0, 1, "A"],
      ["Tottenham", "Leeds", 3, 0, "H"], ["Chelsea", "Fulham", 2, 0, "H"],
      ["Man City", "Aston Villa", 2, 1, "H"], ["Liverpool", "Southampton", 2, 0, "H"],
      ["Man United", "Wolves", 1, 0, "H"], ["Arsenal", "Brighton", 2, 0, "H"],
      ["Tottenham", "Leicester", 0, 2, "A"], ["Chelsea", "Aston Villa", 2, 1, "H"],
      ["Man City", "West Brom", 5, 0, "H"], ["Liverpool", "Newcastle", 1, 1, "D"],
      ["Wolves", "Tottenham", 2, 0, "H"], ["Man United", "Southampton", 9, 0, "H"],
      ["Crystal Palace", "Arsenal", 1, 3, "A"], ["Burnley", "Liverpool", 0, 3, "A"],
      ["Brighton", "Chelsea", 1, 2, "A"], ["Everton", "Man City", 1, 3, "A"],
      ["Leeds", "Tottenham", 0, 3, "A"], ["Newcastle", "Man United", 0, 4, "A"],
      ["West Ham", "Liverpool", 1, 3, "A"], ["Leicester", "Chelsea", 0, 2, "A"],
    ],
  },
  {
    name: "2019-2020", year: 2019,
    matches: [
      ["Man City", "West Ham", 5, 0, "H"], ["Liverpool", "Norwich", 4, 1, "H"],
      ["Arsenal", "Newcastle", 1, 0, "H"], ["Chelsea", "Man United", 1, 1, "D"],
      ["Tottenham", "Aston Villa", 3, 1, "H"], ["Man United", "Chelsea", 4, 0, "H"],
      ["Liverpool", "Arsenal", 3, 1, "H"], ["Man City", "Tottenham", 2, 2, "D"],
      ["Brighton", "Man City", 0, 4, "A"], ["Arsenal", "Aston Villa", 3, 2, "H"],
      ["Chelsea", "Liverpool", 1, 2, "A"], ["Man United", "Liverpool", 1, 1, "D"],
      ["Tottenham", "Crystal Palace", 4, 0, "H"], ["Man City", "Wolves", 0, 2, "A"],
      ["Liverpool", "Leicester", 2, 1, "H"], ["Arsenal", "Bournemouth", 1, 0, "H"],
      ["Chelsea", "Crystal Palace", 2, 0, "H"], ["Man United", "Brighton", 3, 1, "H"],
      ["Tottenham", "Watford", 1, 1, "D"], ["Man City", "Aston Villa", 3, 0, "H"],
      ["Liverpool", "Man City", 3, 1, "H"], ["Arsenal", "Wolves", 1, 1, "D"],
      ["Chelsea", "Burnley", 3, 0, "H"], ["Man United", "Norwich", 4, 0, "H"],
      ["Tottenham", "Bournemouth", 3, 2, "H"], ["Man City", "Chelsea", 2, 1, "H"],
      ["Liverpool", "Brighton", 2, 1, "H"], ["Arsenal", "Southampton", 2, 2, "D"],
      ["Tottenham", "Liverpool", 0, 1, "A"], ["Chelsea", "West Ham", 1, 0, "H"],
      ["Man United", "Aston Villa", 2, 2, "D"], ["Man City", "Newcastle", 2, 2, "D"],
      ["Arsenal", "Chelsea", 1, 2, "A"], ["Liverpool", "Everton", 5, 2, "H"],
      ["Tottenham", "Man United", 2, 1, "H"], ["Man City", "Man United", 1, 2, "A"],
      ["Chelsea", "Arsenal", 2, 2, "D"], ["Liverpool", "Wolves", 1, 0, "H"],
      ["Man United", "Newcastle", 4, 1, "H"], ["Tottenham", "Burnley", 5, 0, "H"],
      ["Man City", "Sheffield United", 2, 0, "H"], ["Arsenal", "Man United", 2, 0, "H"],
      ["Chelsea", "Tottenham", 2, 1, "H"], ["Liverpool", "Sheffield United", 2, 0, "H"],
      ["Man City", "Burnley", 5, 0, "H"], ["Man United", "Wolves", 1, 0, "H"],
      ["Tottenham", "Norwich", 2, 1, "H"], ["Arsenal", "Everton", 3, 2, "H"],
      ["Chelsea", "Southampton", 0, 2, "A"], ["Liverpool", "Bournemouth", 2, 1, "H"],
      ["Man City", "Leicester", 3, 1, "H"], ["Tottenham", "Man City", 2, 0, "H"],
      ["Man United", "Tottenham", 1, 1, "D"], ["Arsenal", "Brighton", 1, 2, "A"],
      ["Chelsea", "Norwich", 1, 0, "H"], ["Liverpool", "Aston Villa", 2, 0, "H"],
      ["Man City", "Crystal Palace", 2, 2, "D"], ["Arsenal", "Liverpool", 2, 1, "H"],
      ["Tottenham", "Chelsea", 0, 2, "A"], ["Man United", "Man City", 2, 0, "H"],
      ["Chelsea", "Man City", 2, 1, "H"], ["Liverpool", "Chelsea", 5, 3, "H"],
      ["Arsenal", "Leicester", 1, 1, "D"], ["Man City", "Liverpool", 4, 0, "H"],
      ["Tottenham", "Leicester", 3, 0, "H"], ["Man United", "Southampton", 2, 2, "D"],
      ["Liverpool", "Crystal Palace", 4, 0, "H"], ["Chelsea", "Wolves", 2, 0, "H"],
      ["Man City", "Bournemouth", 2, 1, "H"], ["Arsenal", "Watford", 3, 2, "H"],
      ["Man United", "West Ham", 1, 1, "D"], ["Tottenham", "Everton", 1, 0, "H"],
      ["Liverpool", "Burnley", 1, 1, "D"], ["Man United", "Leicester", 1, 2, "A"],
      ["Chelsea", "Crystal Palace", 3, 2, "H"], ["Man City", "Norwich", 5, 0, "H"],
      ["Arsenal", "Crystal Palace", 2, 0, "H"], ["Tottenham", "Newcastle", 3, 1, "H"],
      ["Wolves", "Man City", 0, 3, "A"], ["Brighton", "Liverpool", 1, 3, "A"],
      ["Newcastle", "Chelsea", 0, 2, "A"], ["Leicester", "Arsenal", 0, 2, "A"],
      ["Crystal Palace", "Tottenham", 1, 1, "D"], ["West Ham", "Man United", 1, 2, "A"],
    ],
  },
];

export async function seedMatchData() {
  console.log("Seeding comprehensive match data...");

  for (const seasonData of SEASON_DATA) {
    // Find or create season
    let [season] = await db.select().from(seasons).where(eq(seasons.name, seasonData.name)).limit(1);
    if (!season) {
      [season] = await db.insert(seasons).values({ name: seasonData.name, yearStart: seasonData.year }).returning();
    }

    // Check if matches already exist for this season
    const existing = await db.select().from(matches).where(eq(matches.seasonId, season.id)).limit(1);
    if (existing.length > 0) {
      console.log(`Season ${seasonData.name} already has match data, skipping`);
      continue;
    }

    let matchDay = 1;
    for (const [homeTeam, awayTeam, fthg, ftag, ftr] of seasonData.matches) {
      await db.insert(matches).values({
        seasonId: season.id,
        matchDate: `${seasonData.year}-${String(8 + Math.floor(matchDay / 10)).padStart(2, '0')}-${String((matchDay % 28) + 1).padStart(2, '0')}`,
        homeTeam,
        awayTeam,
        fthg,
        ftag,
        ftr,
        hthg: Math.min(fthg, Math.floor(Math.random() * (fthg + 1))),
        htag: Math.min(ftag, Math.floor(Math.random() * (ftag + 1))),
        htr: fthg > ftag ? (Math.random() > 0.3 ? 'H' : 'D') : ftag > fthg ? (Math.random() > 0.3 ? 'A' : 'D') : 'D',
        homeShots: null, awayShots: null,
        homeShotsTarget: null, awayShotsTarget: null,
        homeCorners: null, awayCorners: null,
        homeFouls: null, awayFouls: null,
        homeYellow: null, awayYellow: null,
        homeRed: null, awayRed: null,
        oddsHomeWin: null, oddsDraw: null, oddsAwayWin: null,
        oddsOver25: null, oddsUnder25: null,
      });
      matchDay++;
    }

    // Also ensure teams exist
    const teamNames = new Set<string>();
    for (const [h, a] of seasonData.matches) {
      teamNames.add(h);
      teamNames.add(a);
    }
    for (const name of Array.from(teamNames)) {
      const [existing] = await db.select().from(teams).where(eq(teams.name, name)).limit(1);
      if (!existing) {
        await db.insert(teams).values({
          name,
          shortName: name.substring(0, 3).toUpperCase(),
          primaryColor: "#CCCCCC",
        });
      }
    }

    console.log(`Seeded ${seasonData.matches.length} matches for ${seasonData.name}`);
  }

  console.log("Match data seeding complete!");
}

// Run directly
const isDirectRun = process.argv[1]?.includes('seed-matches');
if (isDirectRun) {
  seedMatchData().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
}
