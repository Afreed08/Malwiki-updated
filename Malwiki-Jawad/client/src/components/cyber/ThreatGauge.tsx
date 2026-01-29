import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface ThreatGaugeProps {
  value: number; // 0-100
  label: string;
  size?: "sm" | "md" | "lg";
  variant?: "threat" | "behavior";
  className?: string;
}

export function ThreatGauge({
  value,
  label,
  size = "md",
  variant = "threat",
  className
}: ThreatGaugeProps) {
  const clampedValue = Math.min(100, Math.max(0, value));

  const sizeMap = {
    sm: { container: "w-24 h-24", text: "text-xl", label: "text-xs", stroke: 6 },
    md: { container: "w-32 h-32", text: "text-2xl", label: "text-sm", stroke: 8 },
    lg: { container: "w-40 h-40", text: "text-3xl", label: "text-base", stroke: 10 },
  };

  const getColor = (val: number) => {
    if (val >= 80) return { color: "hsl(348 92% 48%)", class: "text-neon-red" };
    if (val >= 60) return { color: "hsl(30 92% 50%)", class: "text-orange-500" };
    if (val >= 40) return { color: "hsl(45 92% 50%)", class: "text-yellow-500" };
    return { color: "hsl(189 100% 50%)", class: "text-neon-cyan" };
  };

  const colorInfo = getColor(clampedValue);
  const { container, text, label: labelSize, stroke } = sizeMap[size];

  // Calculate SVG properties
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const progress = (clampedValue / 100) * circumference;
  const dashOffset = circumference - progress;

  return (
    <div className={cn("relative flex flex-col items-center", container, className)} data-testid={`gauge-${variant}-${label.toLowerCase()}`}>
      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
        {/* Background circle */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="hsl(220 18% 12%)"
          strokeWidth={stroke}
          className="opacity-50"
        />

        {/* Progress circle */}
        <motion.circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={colorInfo.color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="drop-shadow-lg"
          style={{
            filter: `drop-shadow(0 0 6px ${colorInfo.color})`,
          }}
        />

        {/* Glow effect */}
        <motion.circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={colorInfo.color}
          strokeWidth={stroke + 4}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="opacity-20 blur-sm"
        />
      </svg>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className={cn("font-display font-bold", text, colorInfo.class)}
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          {clampedValue}
        </motion.span>
        <span className={cn("text-muted-foreground", labelSize)}>{label}</span>
      </div>

      {/* Decorative dots around the gauge */}
      {[...Array(12)].map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180 - Math.PI / 2;
        const dotRadius = radius + 8;
        const x = 50 + Math.cos(angle) * dotRadius;
        const y = 50 + Math.sin(angle) * dotRadius;
        const isHighlighted = i <= (clampedValue / 100) * 12;

        return (
          <div
            key={i}
            className={cn(
              "absolute w-1 h-1 rounded-full transition-colors",
              isHighlighted ? "bg-neon-cyan/60" : "bg-muted/30"
            )}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              transform: "translate(-50%, -50%)"
            }}
          />
        );
      })}
    </div>
  );
}

interface SeverityBarProps {
  value: number; // 0-100
  label?: string;
  showValue?: boolean;
}

export function SeverityBar({ value, label, showValue = true }: SeverityBarProps) {
  const clampedValue = Math.min(100, Math.max(0, value));

  const getGradient = (val: number) => {
    if (val >= 80) return "from-neon-red via-orange-500 to-neon-red";
    if (val >= 60) return "from-orange-500 via-yellow-500 to-orange-500";
    if (val >= 40) return "from-yellow-500 via-neon-cyan to-yellow-500";
    return "from-neon-cyan via-neon-green to-neon-cyan";
  };

  return (
    <div className="w-full" data-testid={`severity-bar-${label?.toLowerCase().replace(/\s+/g, "-") || "default"}`}>
      {(label || showValue) && (
        <div className="flex justify-between items-center mb-1">
          {label && <span className="text-xs text-muted-foreground">{label}</span>}
          {showValue && <span className="text-xs font-mono text-neon-cyan" data-testid="text-severity-value">{clampedValue}%</span>}
        </div>
      )}
      <div className="h-2 bg-muted/50 rounded-full overflow-hidden">
        <motion.div
          className={cn("h-full rounded-full bg-gradient-to-r", getGradient(clampedValue))}
          initial={{ width: 0 }}
          animate={{ width: `${clampedValue}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          style={{
            boxShadow: clampedValue > 60
              ? "0 0 10px hsl(348 92% 48% / 0.5)"
              : "0 0 10px hsl(189 100% 50% / 0.3)"
          }}
        />
      </div>
    </div>
  );
}
