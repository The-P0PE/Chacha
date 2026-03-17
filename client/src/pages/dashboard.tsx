import { useState } from "react";
import { useSeasons, useSeason, useTeams, useTrends } from "@/hooks/use-epl";
import { StandingsTable } from "@/components/standings-table";
import { TrendsChart } from "@/components/trends-chart";
import { StatCard } from "@/components/ui/card-stats";
import { Trophy, TrendingUp, Users, Calendar, ChevronDown, Check, Target } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<"standings" | "trends">("standings");
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | null>(null);
  const [selectedTeamIds, setSelectedTeamIds] = useState<number[]>([]);
  const [isTeamSelectorOpen, setIsTeamSelectorOpen] = useState(false);

  // Queries
  const { data: seasons, isLoading: loadingSeasons } = useSeasons();
  const { data: currentSeason, isLoading: loadingSeason } = useSeason(
    selectedSeasonId || seasons?.[0]?.id || null
  );
  const { data: teams } = useTeams();
  const { data: trends } = useTrends(selectedTeamIds);

  // Initialize defaults once data loads
  if (seasons && !selectedSeasonId && seasons.length > 0) {
    setSelectedSeasonId(seasons[seasons.length - 1].id); // Default to latest season
  }

  // Pre-select top 6 teams for trends if empty
  if (teams && selectedTeamIds.length === 0 && activeTab === "trends") {
    // Just pick first 4 for a good default view
    setSelectedTeamIds(teams.slice(0, 4).map(t => t.id));
  }

  const toggleTeamSelection = (id: number) => {
    if (selectedTeamIds.includes(id)) {
      if (selectedTeamIds.length > 1) { // Prevent deselecting last one
        setSelectedTeamIds(prev => prev.filter(tid => tid !== id));
      }
    } else {
      if (selectedTeamIds.length < 5) { // Limit to 5 for clarity
        setSelectedTeamIds(prev => [...prev, id]);
      }
    }
  };

  const champion = currentSeason?.standings?.find(s => s.position === 1)?.team;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-900 via-slate-900 to-black pt-12 pb-24 px-4 sm:px-6 lg:px-8 border-b border-white/5">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1522770179533-24471fcdba45?q=80&w=2000&auto=format&fit=crop')] opacity-10 bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />
        
        <div className="relative max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 border border-primary/20 text-primary text-xs font-semibold uppercase tracking-wider mb-4">
                Premier League Analytics
              </div>
              <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight">
                <span className="text-gradient">Matchday</span> Intelligence
              </h1>
              <p className="mt-4 text-lg text-muted-foreground max-w-2xl">
                Comprehensive analysis of EPL performance data across the last three seasons.
                Explore standings, compare team trajectories, and visualize dominance.
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <a
                href="/predictions"
                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-sm transition-colors"
              >
                <Target className="w-4 h-4" />
                Predictions
              </a>
              <div className="flex gap-2 bg-white/5 p-1 rounded-xl backdrop-blur-sm border border-white/10">
                <button
                  onClick={() => setActiveTab("standings")}
                  className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                    activeTab === "standings"
                      ? "bg-primary text-white shadow-lg shadow-primary/25"
                      : "text-muted-foreground hover:text-white hover:bg-white/5"
                  }`}
                >
                  Standings
                </button>
                <button
                  onClick={() => setActiveTab("trends")}
                  className={`px-6 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                    activeTab === "trends"
                      ? "bg-primary text-white shadow-lg shadow-primary/25"
                      : "text-muted-foreground hover:text-white hover:bg-white/5"
                  }`}
                >
                  Team Trends
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-10">
        <AnimatePresence mode="wait">
          {activeTab === "standings" ? (
            <motion.div
              key="standings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              {/* Stats Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <StatCard 
                  label="Current Season"
                  value={currentSeason?.name || "Loading..."}
                  icon={<Calendar className="w-5 h-5" />}
                />
                <StatCard 
                  label="League Leader"
                  value={champion?.name || "-"}
                  icon={<Trophy className="w-5 h-5" />}
                  className="from-indigo-900/50 to-purple-900/50 bg-gradient-to-br"
                />
                <StatCard 
                  label="Total Matches"
                  value={currentSeason?.standings?.reduce((acc, s) => acc + s.played, 0) / 2 || 0}
                  icon={<TrendingUp className="w-5 h-5" />}
                />
              </div>

              {/* Controls */}
              <div className="flex justify-end mb-6">
                <div className="relative group">
                  <select
                    value={selectedSeasonId || ""}
                    onChange={(e) => setSelectedSeasonId(Number(e.target.value))}
                    className="appearance-none pl-4 pr-10 py-2.5 bg-card border border-white/10 rounded-xl text-white font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer hover:bg-white/5 transition-colors"
                  >
                    {seasons?.map(season => (
                      <option key={season.id} value={season.id}>
                        {season.name} Season
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                </div>
              </div>

              {/* Table */}
              {loadingSeason ? (
                <div className="h-96 flex items-center justify-center">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : currentSeason?.standings ? (
                <StandingsTable data={currentSeason.standings} />
              ) : (
                <div className="p-12 text-center text-muted-foreground bg-card rounded-2xl">
                  Select a season to view standings
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="trends"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Sidebar Controls */}
                <div className="lg:col-span-1 space-y-6">
                  <div className="glass-card p-6 rounded-2xl">
                    <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                      <Users className="w-4 h-4 text-primary" />
                      Select Teams
                    </h3>
                    <p className="text-xs text-muted-foreground mb-4">
                      Compare up to 5 teams across seasons.
                    </p>
                    <div className="space-y-2 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                      {teams?.map(team => {
                        const isSelected = selectedTeamIds.includes(team.id);
                        return (
                          <button
                            key={team.id}
                            onClick={() => toggleTeamSelection(team.id)}
                            className={`w-full flex items-center justify-between p-3 rounded-lg text-sm transition-all ${
                              isSelected 
                                ? "bg-primary/20 text-white border border-primary/50" 
                                : "text-muted-foreground hover:bg-white/5 hover:text-white"
                            }`}
                          >
                            <span className="font-medium">{team.name}</span>
                            {isSelected && <Check className="w-4 h-4 text-primary" />}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* Charts */}
                <div className="lg:col-span-3 space-y-8">
                  {trends ? (
                    <>
                      <TrendsChart data={trends} type="points" />
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <TrendsChart data={trends} type="position" />
                        <TrendsChart data={trends} type="goals" />
                      </div>
                    </>
                  ) : (
                    <div className="h-96 glass-card rounded-2xl flex items-center justify-center">
                      <div className="flex flex-col items-center gap-4 text-muted-foreground">
                        <TrendingUp className="w-12 h-12 opacity-20" />
                        <p>Select teams to view comparison data</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
