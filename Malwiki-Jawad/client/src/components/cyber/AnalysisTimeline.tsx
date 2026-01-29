import { motion } from "framer-motion";
import { Clock, Calendar, CheckCircle2, AlertCircle, Info, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { TimelineEvent } from "@shared/schema";
import { cn } from "@/lib/utils";

interface AnalysisTimelineProps {
    events: TimelineEvent[];
}

export function AnalysisTimeline({ events }: AnalysisTimelineProps) {
    if (events.length === 0) {
        return (
            <div className="glass-card rounded-md p-12 text-center border-dashed border-white/10">
                <Clock className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">No Timeline Events Available</h3>
                <p className="text-muted-foreground max-w-sm mx-auto">
                    The analysis did not identify any historical or execution-related timeline events.
                </p>
            </div>
        );
    }

    // Sort events by date if possible (though we'll assume they are in order or use original order)
    const sortedEvents = [...events].sort((a, b) => {
        // Simple chronological sort attempt if date starts with YYYY
        if (a.date && b.date) return a.date.localeCompare(b.date);
        return 0;
    });

    return (
        <div className="relative px-4 sm:px-12 py-8">
            {/* Central Line */}
            <div className="absolute left-4 sm:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-neon-cyan/50 to-transparent" />

            <div className="space-y-12 relative">
                {sortedEvents.map((event, index) => (
                    <motion.div
                        key={event.id}
                        initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true, margin: "-50px" }}
                        transition={{ duration: 0.5, delay: index * 0.1 }}
                        className={cn(
                            "relative flex flex-col sm:flex-row items-center",
                            index % 2 === 0 ? "sm:flex-row-reverse" : ""
                        )}
                    >
                        {/* Timeline Node */}
                        <div className="absolute left-4 sm:left-1/2 top-0 -translate-x-1/2 translate-y-2 z-10">
                            <div className={cn(
                                "w-4 h-4 rounded-full border-2 bg-black shadow-[0_0_10px_rgba(0,0,0,0.5)]",
                                event.confidence === 'high' ? "border-neon-cyan shadow-neon-cyan/50" :
                                    event.confidence === 'medium' ? "border-yellow-500 shadow-yellow-500/50" :
                                        "border-white/20"
                            )} />
                        </div>

                        {/* Content Side */}
                        <div className={cn(
                            "w-full sm:w-1/2 px-8 sm:px-12",
                            index % 2 === 0 ? "text-right" : "text-left"
                        )}>
                            <div className={cn(
                                "glass-card p-5 group hover:border-neon-cyan/30 transition-all cursor-default",
                                index % 2 === 0 ? "border-r-2 border-r-neon-cyan/30" : "border-l-2 border-l-neon-cyan/30"
                            )}>
                                <div className={cn(
                                    "flex items-center gap-2 mb-2",
                                    index % 2 === 0 ? "justify-end" : "justify-start"
                                )}>
                                    <span className="text-xs font-mono text-neon-cyan bg-neon-cyan/10 px-2 py-0.5 rounded">
                                        {event.date || "Undated"}
                                    </span>
                                    {event.confidence === 'high' && (
                                        <CheckCircle2 className="w-3 h-3 text-neon-cyan" />
                                    )}
                                </div>

                                <h3 className="text-lg font-bold text-foreground mb-1 group-hover:text-neon-cyan transition-colors">
                                    {event.event}
                                </h3>

                                <div className={cn(
                                    "flex flex-wrap gap-2 items-center",
                                    index % 2 === 0 ? "justify-end" : "justify-start"
                                )}>
                                    <Badge variant="outline" className="text-[10px] uppercase tracking-tighter opacity-70">
                                        {event.category || "General"}
                                    </Badge>
                                    {event.source && (
                                        <div className="flex items-center gap-1 text-[10px] text-neon-purple font-mono bg-neon-purple/5 px-2 py-0.5 rounded border border-neon-purple/20">
                                            <Info className="w-3 h-3" />
                                            {event.source}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Spacer Side (for visual balance on desktop) */}
                        <div className="hidden sm:block w-1/2" />
                    </motion.div>
                ))}
            </div>
        </div>
    );
}
