import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassCardProps extends HTMLMotionProps<"div"> {
  variant?: "default" | "highlight" | "glow";
  glowColor?: "cyan" | "purple" | "red";
  hoverable?: boolean;
  children: React.ReactNode;
}

export function GlassCard({ 
  variant = "default",
  glowColor = "cyan",
  hoverable = true,
  className,
  children,
  ...props 
}: GlassCardProps) {
  const glowClasses = {
    cyan: "hover:border-neon-cyan/50 hover:shadow-neon-cyan",
    purple: "hover:border-neon-purple/50 hover:shadow-neon-purple",
    red: "hover:border-neon-red/50 hover:shadow-neon-red",
  };

  const variantClasses = {
    default: "glass-card",
    highlight: "glass-strong border-neon-cyan/30",
    glow: "glass-card glow-cyan",
  };

  return (
    <motion.div
      className={cn(
        "relative rounded-md overflow-hidden transition-all duration-300",
        variantClasses[variant],
        hoverable && glowClasses[glowColor],
        className
      )}
      whileHover={hoverable ? { scale: 1.01, y: -2 } : undefined}
      whileTap={hoverable ? { scale: 0.99 } : undefined}
      {...props}
    >
      {/* Inner gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />
      
      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>

      {/* Corner accents for highlight variant */}
      {variant === "highlight" && (
        <>
          <div className="absolute top-0 left-0 w-6 h-[1px] bg-gradient-to-r from-neon-cyan to-transparent" />
          <div className="absolute top-0 left-0 w-[1px] h-6 bg-gradient-to-b from-neon-cyan to-transparent" />
          <div className="absolute bottom-0 right-0 w-6 h-[1px] bg-gradient-to-l from-neon-cyan to-transparent" />
          <div className="absolute bottom-0 right-0 w-[1px] h-6 bg-gradient-to-t from-neon-cyan to-transparent" />
        </>
      )}
    </motion.div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  glowColor?: "cyan" | "purple" | "red" | "green";
}

export function StatCard({ 
  label, 
  value, 
  icon, 
  trend, 
  trendValue,
  glowColor = "cyan" 
}: StatCardProps) {
  const glowMap = {
    cyan: "text-neon-cyan text-glow-cyan",
    purple: "text-neon-purple text-glow-purple",
    red: "text-neon-red text-glow-red",
    green: "text-neon-green",
  };

  const trendColors = {
    up: "text-neon-green",
    down: "text-neon-red",
    neutral: "text-muted-foreground",
  };

  return (
    <GlassCard className="p-6" hoverable={false}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground mb-1">{label}</p>
          <p className={cn("text-3xl font-display font-bold", glowMap[glowColor])}>
            {value}
          </p>
          {trend && trendValue && (
            <p className={cn("text-sm mt-1", trendColors[trend])}>
              {trend === "up" ? "+" : trend === "down" ? "-" : ""}{trendValue}
            </p>
          )}
        </div>
        {icon && (
          <div className={cn("p-3 rounded-md bg-muted/50", glowMap[glowColor])}>
            {icon}
          </div>
        )}
      </div>
    </GlassCard>
  );
}
