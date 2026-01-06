import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { motion } from "framer-motion";

interface TrendsChartProps {
  data: Array<{
    teamName: string;
    data: Array<{
      seasonName: string;
      position: number;
      points: number;
      gf: number;
      ga: number;
    }>;
  }>;
  type: 'points' | 'position' | 'goals';
}

const COLORS = [
  '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'
];

export function TrendsChart({ data, type }: TrendsChartProps) {
  // Transform data for Recharts structure
  // We need seasons as the X-axis keys
  
  if (!data || data.length === 0) return null;

  // Get all unique season names from first team (assuming consistent data)
  const seasons = data[0].data.map(d => d.seasonName);

  // Transform to: [{ name: '2021-22', 'Arsenal': 89, 'Man City': 91 }, ...]
  const chartData = seasons.map(season => {
    const point: any = { name: season };
    data.forEach(team => {
      const seasonData = team.data.find(d => d.seasonName === season);
      if (seasonData) {
        if (type === 'position') point[team.teamName] = seasonData.position;
        else if (type === 'points') point[team.teamName] = seasonData.points;
        else if (type === 'goals') point[team.teamName] = seasonData.gf;
      }
    });
    return point;
  });

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card/95 backdrop-blur border border-white/10 p-3 rounded-xl shadow-xl">
          <p className="font-bold text-white mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div 
                className="w-2 h-2 rounded-full" 
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-muted-foreground">{entry.name}:</span>
              <span className="font-mono font-bold text-white">
                {entry.value}
                {type === 'position' ? (
                  entry.value === 1 ? 'st' : entry.value === 2 ? 'nd' : entry.value === 3 ? 'rd' : 'th'
                ) : ''}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full h-[400px] glass-card p-6 rounded-2xl"
    >
      <div className="mb-6">
        <h3 className="text-lg font-bold text-white">
          {type === 'points' && "Total Points Per Season"}
          {type === 'position' && "League Position History"}
          {type === 'goals' && "Goals Scored Comparison"}
        </h3>
        <p className="text-sm text-muted-foreground">
          Comparing performance over the last 3 seasons
        </p>
      </div>

      <ResponsiveContainer width="100%" height={300}>
        {type === 'position' ? (
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
            <XAxis 
              dataKey="name" 
              stroke="#ffffff50" 
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#ffffff80', fontSize: 12 }}
              dy={10}
            />
            <YAxis 
              reversed={true} 
              domain={[1, 20]} 
              stroke="#ffffff50"
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#ffffff80', fontSize: 12 }}
              dx={-10}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ stroke: '#ffffff20', strokeWidth: 2 }} />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            {data.map((team, index) => (
              <Line
                key={team.teamName}
                type="monotone"
                dataKey={team.teamName}
                stroke={COLORS[index % COLORS.length]}
                strokeWidth={3}
                dot={{ r: 4, fill: COLORS[index % COLORS.length], strokeWidth: 2, stroke: '#fff' }}
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
            ))}
          </LineChart>
        ) : (
          <BarChart data={chartData} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
            <XAxis 
              dataKey="name" 
              stroke="#ffffff50"
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#ffffff80', fontSize: 12 }}
              dy={10}
            />
            <YAxis 
              stroke="#ffffff50"
              tickLine={false}
              axisLine={false}
              tick={{ fill: '#ffffff80', fontSize: 12 }}
              dx={-10}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#ffffff05' }} />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            {data.map((team, index) => (
              <Bar
                key={team.teamName}
                dataKey={team.teamName}
                fill={COLORS[index % COLORS.length]}
                radius={[4, 4, 0, 0]}
                maxBarSize={60}
              />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </motion.div>
  );
}
