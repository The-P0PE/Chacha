import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  trend?: string;
  trendUp?: boolean;
  className?: string;
  icon?: React.ReactNode;
}

export function StatCard({ label, value, trend, trendUp, className, icon }: StatCardProps) {
  return (
    <div className={cn(
      "glass-card rounded-2xl p-6 transition-all duration-300 hover:bg-white/5",
      className
    )}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <h3 className="mt-2 text-3xl font-bold tracking-tight text-white">{value}</h3>
        </div>
        {icon && (
          <div className="p-3 bg-primary/10 rounded-xl text-primary">
            {icon}
          </div>
        )}
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-2">
          <span className={cn(
            "text-xs font-medium px-2 py-1 rounded-full",
            trendUp ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"
          )}>
            {trend}
          </span>
          <span className="text-xs text-muted-foreground">vs last season</span>
        </div>
      )}
    </div>
  );
}
