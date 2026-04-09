import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import type { Prediction, Accumulator } from "@shared/schema";
import type { TeamProfile } from "../../../server/analysis";

export function usePredictionTeams() {
  return useQuery<string[]>({
    queryKey: [api.predictions.teams.path],
    queryFn: async () => {
      const res = await fetch(api.predictions.teams.path);
      if (!res.ok) throw new Error("Failed to fetch teams");
      return res.json();
    },
  });
}

export function useFixturePredictions(homeTeam: string | null, awayTeam: string | null) {
  return useQuery<Prediction[]>({
    queryKey: [api.predictions.fixture.path, homeTeam, awayTeam],
    enabled: !!homeTeam && !!awayTeam,
    queryFn: async () => {
      const res = await fetch(`${api.predictions.fixture.path}?homeTeam=${encodeURIComponent(homeTeam!)}&awayTeam=${encodeURIComponent(awayTeam!)}`);
      if (!res.ok) throw new Error("Failed to analyze fixture");
      return res.json();
    },
  });
}

export function useNearCertainties(minConfidence: number = 90) {
  return useQuery<Prediction[]>({
    queryKey: [api.predictions.nearCertainties.path, minConfidence],
    queryFn: async () => {
      const res = await fetch(`${api.predictions.nearCertainties.path}?minConfidence=${minConfidence}`);
      if (!res.ok) throw new Error("Failed to fetch near-certainties");
      return res.json();
    },
  });
}

export function useAccumulators(minConfidence: number = 90, minFolds: number = 5, maxFolds: number = 8) {
  return useQuery<Accumulator[]>({
    queryKey: [api.predictions.accumulators.path, minConfidence, minFolds, maxFolds],
    queryFn: async () => {
      const res = await fetch(`${api.predictions.accumulators.path}?minConfidence=${minConfidence}&minFolds=${minFolds}&maxFolds=${maxFolds}`);
      if (!res.ok) throw new Error("Failed to generate accumulators");
      return res.json();
    },
  });
}

export function useTeamProfile(teamName: string | null) {
  return useQuery<TeamProfile>({
    queryKey: [api.predictions.teamProfile.path, teamName],
    enabled: !!teamName,
    queryFn: async () => {
      const res = await fetch(`/api/predictions/team-profile/${encodeURIComponent(teamName!)}`);
      if (!res.ok) throw new Error("Failed to fetch team profile");
      return res.json();
    },
  });
}

export function useBacktest() {
  return useQuery<{
    singles: { total: number; hits: number; winRate: number; byMarket: Record<string, { total: number; hits: number; winRate: number }> };
    accumulators: { total: number; hits: number; winRate: number; byFoldSize: Record<number, { total: number; hits: number; winRate: number }> };
  }>({
    queryKey: [api.predictions.backtest.path],
    queryFn: async () => {
      const res = await fetch(api.predictions.backtest.path);
      if (!res.ok) throw new Error("Failed to run backtest");
      return res.json();
    },
  });
}

export function useSyncData() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.predictions.syncData.path, { method: 'POST' });
      if (!res.ok) throw new Error("Sync failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
    },
  });
}
