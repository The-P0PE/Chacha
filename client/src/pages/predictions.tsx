import { useState } from "react";
import {
  usePredictionTeams,
  useFixturePredictions,
  useNearCertainties,
  useAccumulators,
  useBacktest,
  useSyncData,
} from "@/hooks/use-predictions";
import type { Prediction, Accumulator } from "@shared/schema";
import { motion, AnimatePresence } from "framer-motion";
import {
  Target,
  Zap,
  TrendingUp,
  Shield,
  ChevronDown,
  RefreshCw,
  BarChart3,
  Layers,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowLeft,
} from "lucide-react";

type TabType = "certainties" | "accumulators" | "analyzer" | "backtest";

function ConfidenceMeter({ value, size = "md" }: { value: number; size?: "sm" | "md" | "lg" }) {
  const sizeClasses = { sm: "w-12 h-12", md: "w-16 h-16", lg: "w-20 h-20" };
  const textClasses = { sm: "text-xs", md: "text-sm", lg: "text-lg" };
  const radius = size === "sm" ? 20 : size === "lg" ? 34 : 27;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  const color = value >= 95 ? "#10b981" : value >= 90 ? "#22c55e" : value >= 85 ? "#84cc16" : value >= 80 ? "#eab308" : "#f97316";

  return (
    <div className={`relative ${sizeClasses[size]} flex items-center justify-center`}>
      <svg className="transform -rotate-90 w-full h-full">
        <circle cx="50%" cy="50%" r={radius} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
        <circle
          cx="50%" cy="50%" r={radius} fill="none"
          stroke={color} strokeWidth="3" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <span className={`absolute font-bold ${textClasses[size]}`} style={{ color }}>{value.toFixed(0)}%</span>
    </div>
  );
}

function TierBadge({ tier }: { tier: string }) {
  const styles = {
    platinum: "bg-gradient-to-r from-slate-300 to-slate-100 text-slate-900",
    gold: "bg-gradient-to-r from-yellow-500 to-amber-400 text-amber-900",
    silver: "bg-gradient-to-r from-gray-400 to-gray-300 text-gray-800",
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${styles[tier as keyof typeof styles] || styles.silver}`}>
      {tier}
    </span>
  );
}

function MarketBadge({ market }: { market: string }) {
  const colors: Record<string, string> = {
    home_win: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    away_win: "bg-red-500/20 text-red-400 border-red-500/30",
    double_chance_1x: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    double_chance_x2: "bg-teal-500/20 text-teal-400 border-teal-500/30",
    over_25: "bg-orange-500/20 text-orange-400 border-orange-500/30",
    under_25: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    btts_yes: "bg-pink-500/20 text-pink-400 border-pink-500/30",
    btts_no: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
    home_over_05: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
    away_over_05: "bg-amber-500/20 text-amber-400 border-amber-500/30",
  };
  const labels: Record<string, string> = {
    home_win: "1", away_win: "2", double_chance_1x: "1X", double_chance_x2: "X2",
    over_25: "O2.5", under_25: "U2.5", btts_yes: "BTTS", btts_no: "BTTS No",
    home_over_05: "H0.5+", away_over_05: "A0.5+",
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-semibold border ${colors[market] || "bg-white/10 text-white/60"}`}>
      {labels[market] || market}
    </span>
  );
}

function PredictionCard({ prediction }: { prediction: Prediction }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <motion.div
      layout
      className="glass-card rounded-xl p-4 hover:bg-white/[0.04] transition-colors cursor-pointer"
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex items-center gap-4">
        <ConfidenceMeter value={prediction.confidence} size="sm" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <MarketBadge market={prediction.market} />
            <span className="text-sm font-semibold text-white truncate">{prediction.marketLabel}</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {prediction.homeTeam} vs {prediction.awayTeam}
          </p>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground">Hit Rate</div>
          <div className="text-sm font-bold text-white">{prediction.historicalHitRate}%</div>
          <div className="text-xs text-muted-foreground mt-0.5">{prediction.sampleSize} games</div>
        </div>
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-3 pt-3 border-t border-white/10 space-y-1.5">
              {prediction.reasoning.map((r, i) => (
                <p key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                  <CheckCircle2 className="w-3 h-3 text-green-500 mt-0.5 shrink-0" />
                  {r}
                </p>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function AccumulatorCard({ accumulator }: { accumulator: Accumulator }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <motion.div
      layout
      className="glass-card rounded-xl overflow-hidden"
    >
      <div
        className="p-5 cursor-pointer hover:bg-white/[0.04] transition-colors"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <TierBadge tier={accumulator.tier} />
            <span className="text-sm font-semibold text-white">{accumulator.legs.length}-Fold Accumulator</span>
          </div>
          <ConfidenceMeter value={accumulator.combinedConfidence} size="md" />
        </div>
        <div className="flex flex-wrap gap-2">
          {accumulator.legs.map((leg, i) => (
            <div key={i} className="flex items-center gap-1.5 bg-white/5 rounded-lg px-2.5 py-1.5">
              <MarketBadge market={leg.market} />
              <span className="text-xs text-white/80">{leg.homeTeam.split(' ').pop()} v {leg.awayTeam.split(' ').pop()}</span>
            </div>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 space-y-3 border-t border-white/10 pt-4">
              {accumulator.legs.map((leg, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <MarketBadge market={leg.market} />
                      <span className="text-sm text-white font-medium">{leg.marketLabel}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{leg.homeTeam} vs {leg.awayTeam}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-bold text-green-400">{leg.confidence}%</span>
                    <p className="text-xs text-muted-foreground">{leg.historicalHitRate}% hit rate</p>
                  </div>
                </div>
              ))}
              <div className="pt-2 border-t border-white/10 flex justify-between items-center">
                <span className="text-xs text-muted-foreground">Combined Confidence</span>
                <span className="text-lg font-bold text-white">{accumulator.combinedConfidence}%</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function NearCertaintiesTab() {
  const [minConf, setMinConf] = useState(90);
  const { data: predictions, isLoading } = useNearCertainties(minConf);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-green-400" />
            Near Certainties
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Picks with {minConf}%+ confidence based on historical patterns
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs text-muted-foreground">Min confidence:</label>
          <select
            value={minConf}
            onChange={(e) => setMinConf(Number(e.target.value))}
            className="bg-card border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white"
          >
            <option value={95}>95%+</option>
            <option value={90}>90%+</option>
            <option value={85}>85%+</option>
            <option value={80}>80%+</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : predictions && predictions.length > 0 ? (
        <div className="space-y-3">
          <div className="glass-card rounded-xl p-4 flex items-center gap-3">
            <Shield className="w-5 h-5 text-green-400" />
            <span className="text-sm text-white">
              <strong>{predictions.length}</strong> near-certainty picks found across all possible EPL fixtures
            </span>
          </div>
          {predictions.slice(0, 50).map((pred, i) => (
            <PredictionCard key={i} prediction={pred} />
          ))}
          {predictions.length > 50 && (
            <p className="text-center text-sm text-muted-foreground">
              Showing top 50 of {predictions.length} predictions
            </p>
          )}
        </div>
      ) : (
        <div className="glass-card rounded-xl p-12 text-center">
          <AlertTriangle className="w-10 h-10 text-yellow-500 mx-auto mb-3" />
          <p className="text-muted-foreground">No predictions found at this confidence level.</p>
          <p className="text-xs text-muted-foreground mt-1">Try syncing data or lowering the confidence threshold.</p>
        </div>
      )}
    </div>
  );
}

function AccumulatorsTab() {
  const [minConf, setMinConf] = useState(90);
  const [minFolds, setMinFolds] = useState(5);
  const { data: accumulators, isLoading } = useAccumulators(minConf, minFolds, 8);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-400" />
            Accumulators
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            High-confidence multi-fold combinations
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Min folds:</label>
            <select
              value={minFolds}
              onChange={(e) => setMinFolds(Number(e.target.value))}
              className="bg-card border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white"
            >
              <option value={3}>3+</option>
              <option value={5}>5+</option>
              <option value={6}>6+</option>
              <option value={7}>7+</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Confidence:</label>
            <select
              value={minConf}
              onChange={(e) => setMinConf(Number(e.target.value))}
              className="bg-card border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white"
            >
              <option value={95}>95%+</option>
              <option value={90}>90%+</option>
              <option value={85}>85%+</option>
              <option value={80}>80%+</option>
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : accumulators && accumulators.length > 0 ? (
        <div className="space-y-4">
          {accumulators.map((acc) => (
            <AccumulatorCard key={acc.id} accumulator={acc} />
          ))}
        </div>
      ) : (
        <div className="glass-card rounded-xl p-12 text-center">
          <AlertTriangle className="w-10 h-10 text-yellow-500 mx-auto mb-3" />
          <p className="text-muted-foreground">No accumulators found at this confidence level.</p>
          <p className="text-xs text-muted-foreground mt-1">Try lowering thresholds or syncing more data.</p>
        </div>
      )}
    </div>
  );
}

function FixtureAnalyzerTab() {
  const { data: teams } = usePredictionTeams();
  const [homeTeam, setHomeTeam] = useState<string | null>(null);
  const [awayTeam, setAwayTeam] = useState<string | null>(null);
  const { data: predictions, isLoading } = useFixturePredictions(homeTeam, awayTeam);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Zap className="w-5 h-5 text-yellow-400" />
          Fixture Analyzer
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Select a fixture to get confidence-rated predictions
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-muted-foreground block mb-2">Home Team</label>
          <select
            value={homeTeam || ""}
            onChange={(e) => setHomeTeam(e.target.value || null)}
            className="w-full bg-card border border-white/10 rounded-xl px-4 py-3 text-white"
          >
            <option value="">Select home team...</option>
            {teams?.map(t => (
              <option key={t} value={t} disabled={t === awayTeam}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-2">Away Team</label>
          <select
            value={awayTeam || ""}
            onChange={(e) => setAwayTeam(e.target.value || null)}
            className="w-full bg-card border border-white/10 rounded-xl px-4 py-3 text-white"
          >
            <option value="">Select away team...</option>
            {teams?.map(t => (
              <option key={t} value={t} disabled={t === homeTeam}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : predictions && predictions.length > 0 ? (
        <div className="space-y-3">
          {predictions.map((pred, i) => (
            <PredictionCard key={i} prediction={pred} />
          ))}
        </div>
      ) : homeTeam && awayTeam ? (
        <div className="glass-card rounded-xl p-12 text-center">
          <XCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <p className="text-muted-foreground">No high-confidence picks for this fixture.</p>
        </div>
      ) : null}
    </div>
  );
}

function BacktestTab() {
  const { data: results, isLoading } = useBacktest();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-cyan-400" />
          Backtest Results
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Engine tested against historical seasons (training on older data, testing on newest)
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : results ? (
        <div className="space-y-6">
          {/* Singles Summary */}
          <div className="glass-card rounded-xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">Single Picks Performance</h3>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center">
                <div className="text-3xl font-black text-white">{results.singles.total}</div>
                <div className="text-xs text-muted-foreground">Total Picks</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-black text-green-400">{results.singles.hits}</div>
                <div className="text-xs text-muted-foreground">Winners</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-black" style={{ color: results.singles.winRate >= 80 ? '#22c55e' : results.singles.winRate >= 60 ? '#eab308' : '#ef4444' }}>
                  {results.singles.winRate}%
                </div>
                <div className="text-xs text-muted-foreground">Win Rate</div>
              </div>
            </div>

            <h4 className="text-sm font-semibold text-white mb-3">By Market Type</h4>
            <div className="space-y-2">
              {Object.entries(results.singles.byMarket).sort((a, b) => b[1].winRate - a[1].winRate).map(([market, stats]) => (
                <div key={market} className="flex items-center justify-between py-2 border-b border-white/5">
                  <div className="flex items-center gap-2">
                    <MarketBadge market={market} />
                    <span className="text-xs text-muted-foreground">{stats.total} picks</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">{stats.hits}/{stats.total}</span>
                    <span className={`text-sm font-bold ${stats.winRate >= 80 ? 'text-green-400' : stats.winRate >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {stats.winRate}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Accumulators Summary */}
          <div className="glass-card rounded-xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">Accumulator Performance</h3>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center">
                <div className="text-3xl font-black text-white">{results.accumulators.total}</div>
                <div className="text-xs text-muted-foreground">Total Accas</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-black text-green-400">{results.accumulators.hits}</div>
                <div className="text-xs text-muted-foreground">Winners</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-black" style={{ color: results.accumulators.winRate >= 50 ? '#22c55e' : results.accumulators.winRate >= 30 ? '#eab308' : '#ef4444' }}>
                  {results.accumulators.winRate}%
                </div>
                <div className="text-xs text-muted-foreground">Win Rate</div>
              </div>
            </div>

            <h4 className="text-sm font-semibold text-white mb-3">By Fold Size</h4>
            <div className="space-y-2">
              {Object.entries(results.accumulators.byFoldSize).sort((a, b) => Number(a[0]) - Number(b[0])).map(([foldSize, stats]) => (
                <div key={foldSize} className="flex items-center justify-between py-2 border-b border-white/5">
                  <span className="text-sm text-white font-medium">{foldSize}-Fold</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">{stats.hits}/{stats.total}</span>
                    <span className={`text-sm font-bold ${stats.winRate >= 50 ? 'text-green-400' : stats.winRate >= 30 ? 'text-yellow-400' : 'text-red-400'}`}>
                      {stats.winRate}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-card rounded-xl p-12 text-center">
          <AlertTriangle className="w-10 h-10 text-yellow-500 mx-auto mb-3" />
          <p className="text-muted-foreground">No backtest data available. Sync data first.</p>
        </div>
      )}
    </div>
  );
}

export default function Predictions() {
  const [activeTab, setActiveTab] = useState<TabType>("certainties");
  const syncMutation = useSyncData();

  const tabs: { key: TabType; label: string; icon: React.ReactNode }[] = [
    { key: "certainties", label: "Near Certainties", icon: <Target className="w-4 h-4" /> },
    { key: "accumulators", label: "Accumulators", icon: <Layers className="w-4 h-4" /> },
    { key: "analyzer", label: "Analyzer", icon: <Zap className="w-4 h-4" /> },
    { key: "backtest", label: "Backtest", icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-slate-900 to-black pt-12 pb-24 px-4 sm:px-6 lg:px-8 border-b border-white/5">
        <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent" />

        <div className="relative max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <a href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-white transition-colors mb-4">
                <ArrowLeft className="w-4 h-4" /> Dashboard
              </a>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-4 ml-3">
                Prediction Engine
              </div>
              <h1 className="text-4xl md:text-6xl font-black text-white tracking-tight">
                <span className="text-gradient">Near-Certainty</span> Finder
              </h1>
              <p className="mt-4 text-lg text-muted-foreground max-w-2xl">
                Statistical engine that identifies 90%+ confidence picks from 6 seasons of EPL data.
                Layer them into high-probability accumulators.
              </p>
            </div>

            <div className="flex flex-col gap-3 items-end">
              <button
                onClick={() => syncMutation.mutate()}
                disabled={syncMutation.isPending}
                className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-sm transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                {syncMutation.isPending ? 'Syncing...' : 'Sync Data'}
              </button>

              <div className="flex gap-1 bg-white/5 p-1 rounded-xl backdrop-blur-sm border border-white/10">
                {tabs.map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
                      activeTab === tab.key
                        ? "bg-primary text-white shadow-lg shadow-primary/25"
                        : "text-muted-foreground hover:text-white hover:bg-white/5"
                    }`}
                  >
                    {tab.icon}
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === "certainties" && <NearCertaintiesTab />}
            {activeTab === "accumulators" && <AccumulatorsTab />}
            {activeTab === "analyzer" && <FixtureAnalyzerTab />}
            {activeTab === "backtest" && <BacktestTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
