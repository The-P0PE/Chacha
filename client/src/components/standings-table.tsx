import { motion } from "framer-motion";
import { type SeasonDetail } from "@/hooks/use-epl";

interface StandingsTableProps {
  data: SeasonDetail["standings"];
}

export function StandingsTable({ data }: StandingsTableProps) {
  // Sort by position just in case
  const sortedData = [...data].sort((a, b) => a.position - b.position);

  const getPositionStyle = (pos: number) => {
    if (pos <= 4) return "bg-emerald-500/10 border-l-2 border-emerald-500"; // UCL
    if (pos === 5) return "bg-blue-500/10 border-l-2 border-blue-500"; // UEL
    if (pos >= 18) return "bg-red-500/10 border-l-2 border-red-500"; // Relegation
    return "";
  };

  return (
    <div className="overflow-hidden rounded-2xl glass-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs uppercase bg-white/5 text-muted-foreground">
            <tr>
              <th className="px-6 py-4 font-semibold text-center w-16">Pos</th>
              <th className="px-6 py-4 font-semibold">Club</th>
              <th className="px-6 py-4 font-semibold text-center">P</th>
              <th className="px-6 py-4 font-semibold text-center">W</th>
              <th className="px-6 py-4 font-semibold text-center">D</th>
              <th className="px-6 py-4 font-semibold text-center">L</th>
              <th className="px-6 py-4 font-semibold text-center hidden md:table-cell">GF</th>
              <th className="px-6 py-4 font-semibold text-center hidden md:table-cell">GA</th>
              <th className="px-6 py-4 font-semibold text-center">GD</th>
              <th className="px-6 py-4 font-bold text-center text-white">Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {sortedData.map((row, index) => (
              <motion.tr 
                key={row.teamId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                className={`hover:bg-white/5 transition-colors ${getPositionStyle(row.position)}`}
              >
                <td className="px-6 py-4 text-center font-medium text-white/80">
                  {row.position}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs"
                      style={{ 
                        backgroundColor: row.team.primaryColor,
                        color: '#fff',
                        textShadow: '0 1px 2px rgba(0,0,0,0.5)'
                      }}
                    >
                      {row.team.shortName.substring(0, 2)}
                    </div>
                    <span className="font-semibold text-white">{row.team.name}</span>
                  </div>
                </td>
                <td className="px-6 py-4 text-center text-muted-foreground">{row.played}</td>
                <td className="px-6 py-4 text-center text-muted-foreground">{row.won}</td>
                <td className="px-6 py-4 text-center text-muted-foreground">{row.drawn}</td>
                <td className="px-6 py-4 text-center text-muted-foreground">{row.lost}</td>
                <td className="px-6 py-4 text-center text-muted-foreground hidden md:table-cell">{row.gf}</td>
                <td className="px-6 py-4 text-center text-muted-foreground hidden md:table-cell">{row.ga}</td>
                <td className={`px-6 py-4 text-center font-medium ${row.gf - row.ga > 0 ? 'text-green-400' : row.gf - row.ga < 0 ? 'text-red-400' : 'text-gray-400'}`}>
                  {row.gf - row.ga > 0 ? '+' : ''}{row.gf - row.ga}
                </td>
                <td className="px-6 py-4 text-center font-bold text-white text-base">
                  {row.points}
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="p-4 border-t border-white/5 flex gap-4 text-xs text-muted-foreground justify-end">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
          <span>Champions League</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-500"></div>
          <span>Europa League</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-red-500"></div>
          <span>Relegation</span>
        </div>
      </div>
    </div>
  );
}
