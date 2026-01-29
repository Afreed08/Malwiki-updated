import { motion } from "framer-motion";
import { Users, Target, Share2, Globe, Building2, ShieldAlert, Zap, Search, Fingerprint } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Victim, Attribution, MalwareRelationship } from "@shared/schema";
import { cn } from "@/lib/utils";

interface IntelligenceViewProps {
    victims: Victim[];
    attributions: Attribution[];
    relationships: MalwareRelationship[];
}

export function IntelligenceView({ victims, attributions, relationships }: IntelligenceViewProps) {
    if (victims.length === 0 && attributions.length === 0 && relationships.length === 0) {
        return (
            <div className="glass-card rounded-md p-12 text-center border-dashed border-white/10">
                <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">No Intelligence Data Available</h3>
                <p className="text-muted-foreground max-w-sm mx-auto">
                    No victim profiles or threat actor attributions were identified for this malware.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Top Section: Attribution & Actor Tracking */}
            <section>
                <div className="flex items-center gap-2 mb-6">
                    <Fingerprint className="w-5 h-5 text-neon-red" />
                    <h2 className="text-xl font-display font-bold text-foreground">Threat Attribution</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {attributions.length > 0 ? (
                        attributions.map((attr) => (
                            <Card key={attr.id} className="glass-card p-6 border-neon-red/20 relative overflow-hidden group">
                                <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                    <ShieldAlert className="w-12 h-12 text-neon-red" />
                                </div>

                                <h3 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
                                    <Badge className={cn(
                                        "h-2 w-2 rounded-full p-0",
                                        attr.confidence === 'high' ? "bg-neon-red" : attr.confidence === 'medium' ? "bg-yellow-500" : "bg-muted"
                                    )} />
                                    {attr.threatActor || "Unknown Group"}
                                </h3>

                                <div className="space-y-4 relative z-10">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-muted-foreground flex items-center gap-2">
                                            <Zap className="w-4 h-4" /> Campaign
                                        </span>
                                        <span className="text-foreground">{attr.campaign || "N/A"}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-muted-foreground flex items-center gap-2">
                                            <Search className="w-4 h-4" /> Motivation
                                        </span>
                                        <Badge variant="outline" className="text-[10px] border-neon-red/30 text-neon-red/70">
                                            {attr.motivation || "Information Theft"}
                                        </Badge>
                                    </div>
                                    {attr.source && (
                                        <p className="text-[11px] text-muted-foreground italic pt-2 border-t border-white/5">
                                            Source: {attr.source}
                                        </p>
                                    )}
                                </div>
                            </Card>
                        ))
                    ) : (
                        <div className="col-span-full py-4 text-center glass-card border-dashed border-white/5 opacity-50">
                            <span className="text-sm italic">No verified attribution data</span>
                        </div>
                    )}
                </div>
            </section>

            {/* Middle Section: Victimology */}
            <section>
                <div className="flex items-center gap-2 mb-6">
                    <Target className="w-5 h-5 text-yellow-500" />
                    <h2 className="text-xl font-display font-bold text-foreground">Victimology & Impact</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {victims.length > 0 ? (
                        victims.map((victim) => (
                            <Card key={victim.id} className="glass-card p-4 border-yellow-500/20 hover:border-yellow-500/40 transition-colors">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-8 h-8 rounded bg-yellow-500/10 flex items-center justify-center text-yellow-500">
                                        {victim.organization ? <Building2 className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className="font-semibold text-sm truncate">{victim.organization || victim.sector}</h4>
                                        <p className="text-[10px] text-muted-foreground truncate">
                                            {victim.country || "Global Reach"} {victim.region ? `• ${victim.region}` : ''}
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex justify-between items-center text-[10px]">
                                        <span className="text-muted-foreground">Impact</span>
                                        <Badge variant="outline" className={cn(
                                            "h-4 text-[9px] py-0",
                                            victim.impactLevel === 'high' ? "border-neon-red text-neon-red" : "border-yellow-500/50 text-yellow-500/70"
                                        )}>
                                            {victim.impactLevel || "Moderate"}
                                        </Badge>
                                    </div>
                                    {victim.dateAffected && (
                                        <p className="text-[10px] text-muted-foreground italic">
                                            Incident Date: {victim.dateAffected}
                                        </p>
                                    )}
                                </div>
                            </Card>
                        ))
                    ) : (
                        <div className="col-span-full py-4 text-center glass-card border-dashed border-white/5 opacity-50">
                            <span className="text-sm italic">No victim data recorded</span>
                        </div>
                    )}
                </div>
            </section>

            {/* Bottom Section: Malware Relationships */}
            <section>
                <div className="flex items-center gap-2 mb-6">
                    <Share2 className="w-5 h-5 text-neon-cyan" />
                    <h2 className="text-xl font-display font-bold text-foreground">Malware Ecosystem Relationships</h2>
                </div>

                <div className="flex flex-wrap gap-4">
                    {relationships.length > 0 ? (
                        relationships.map((rel) => (
                            <motion.div
                                key={rel.id}
                                whileHover={{ scale: 1.02 }}
                                className="flex items-center gap-4 glass-card p-4 border-neon-cyan/20 min-w-[300px]"
                            >
                                <div className="flex-shrink-0 flex items-center justify-center w-12 h-12 rounded-full border border-neon-cyan/30 bg-neon-cyan/5">
                                    <ShieldAlert className="w-6 h-6 text-neon-cyan" />
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-center justify-between gap-4 mb-1">
                                        <h4 className="font-bold text-foreground">{rel.relatedMalwareName}</h4>
                                        <Badge className="text-[9px] bg-neon-cyan/20 text-neon-cyan border-none h-4">
                                            {rel.relationshipType}
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-muted-foreground line-clamp-2">
                                        {rel.description || "Historical link or shared codebase discovered during analysis."}
                                    </p>
                                </div>
                            </motion.div>
                        ))
                    ) : (
                        <div className="w-full py-4 text-center glass-card border-dashed border-white/5 opacity-50">
                            <span className="text-sm italic">No known malware relationships</span>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
