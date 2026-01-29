import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface HighlightCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  iconColor?: "cyan" | "purple" | "red" | "green";
  delay?: number;
}

export function HighlightCard({
  title,
  description,
  icon: Icon,
  iconColor = "cyan",
  delay = 0
}: HighlightCardProps) {
  const colorMap = {
    cyan: {
      icon: "text-neon-cyan",
      bg: "bg-neon-cyan/10",
      border: "border-neon-cyan/20",
      glow: "group-hover:shadow-neon-cyan",
    },
    purple: {
      icon: "text-neon-purple",
      bg: "bg-neon-purple/10",
      border: "border-neon-purple/20",
      glow: "group-hover:shadow-neon-purple",
    },
    red: {
      icon: "text-neon-red",
      bg: "bg-neon-red/10",
      border: "border-neon-red/20",
      glow: "group-hover:shadow-neon-red",
    },
    green: {
      icon: "text-neon-green",
      bg: "bg-neon-green/10",
      border: "border-neon-green/20",
      glow: "group-hover:shadow-[0_0_20px_rgba(0,255,136,0.3)]",
    },
  };

  const colors = colorMap[iconColor];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className="group"
      data-testid={`card-feature-${title.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <div className={cn(
        "relative glass-card rounded-md p-6 md:p-8 h-full transition-all duration-300",
        "flex flex-col items-center text-center sm:block sm:text-left",
        "hover:border-opacity-50 cursor-default",
        colors.glow
      )}>
        {/* Gradient overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent rounded-md opacity-0 group-hover:opacity-100 transition-opacity" />

        {/* Icon container */}
        <motion.div
          className={cn(
            "relative w-14 h-14 rounded-md flex items-center justify-center mb-4",
            colors.bg,
            "border",
            colors.border
          )}
          whileHover={{ scale: 1.05, rotate: 5 }}
          transition={{ type: "spring", stiffness: 400, damping: 10 }}
        >
          <Icon className={cn("w-7 h-7", colors.icon)} />

          {/* Icon glow */}
          <div className={cn(
            "absolute inset-0 rounded-md blur-xl opacity-0 group-hover:opacity-50 transition-opacity",
            colors.bg
          )} />
        </motion.div>

        {/* Content */}
        <h3 className="text-lg font-display font-semibold text-foreground mb-2 group-hover:text-neon-cyan transition-colors">
          {title}
        </h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {description}
        </p>

        {/* Corner accent */}
        <div className={cn(
          "absolute bottom-0 right-0 w-16 h-16 opacity-10",
          colors.bg
        )} style={{
          clipPath: "polygon(100% 0, 100% 100%, 0 100%)"
        }} />
      </div>
    </motion.div>
  );
}

interface FeatureGridProps {
  features: {
    title: string;
    description: string;
    icon: LucideIcon;
    iconColor?: "cyan" | "purple" | "red" | "green";
  }[];
}

export function FeatureGrid({ features }: FeatureGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {features.map((feature, index) => (
        <HighlightCard
          key={feature.title}
          {...feature}
          delay={index * 0.1}
        />
      ))}
    </div>
  );
}
