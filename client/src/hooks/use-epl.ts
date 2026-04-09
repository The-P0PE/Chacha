import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";

// Define strict return types based on our Zod schemas in shared/routes
type Season = z.infer<typeof api.seasons.list.responses[200]>[number];
type Team = z.infer<typeof api.teams.list.responses[200]>[number];
type TrendData = z.infer<typeof api.trends.get.responses[200]>;

// Type for the detailed season view which includes standings
// Note: We need to reconstruct this type because it's an intersection in the route definition
export type SeasonDetail = z.infer<typeof api.seasons.get.responses[200]>;

export function useSeasons() {
  return useQuery({
    queryKey: [api.seasons.list.path],
    queryFn: async () => {
      const res = await fetch(api.seasons.list.path);
      if (!res.ok) throw new Error("Failed to fetch seasons");
      return api.seasons.list.responses[200].parse(await res.json());
    },
  });
}

export function useSeason(id: number | null) {
  return useQuery({
    queryKey: [api.seasons.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      if (!id) throw new Error("ID required");
      const url = buildUrl(api.seasons.get.path, { id });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch season details");
      return api.seasons.get.responses[200].parse(await res.json());
    },
  });
}

export function useTeams() {
  return useQuery({
    queryKey: [api.teams.list.path],
    queryFn: async () => {
      const res = await fetch(api.teams.list.path);
      if (!res.ok) throw new Error("Failed to fetch teams");
      return api.teams.list.responses[200].parse(await res.json());
    },
  });
}

export function useTrends(teamIds: number[]) {
  return useQuery({
    queryKey: [api.trends.get.path, teamIds.join(',')],
    enabled: teamIds.length > 0,
    queryFn: async () => {
      const url = `${api.trends.get.path}?teamIds=${teamIds.join(',')}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch trends");
      return api.trends.get.responses[200].parse(await res.json());
    },
  });
}
