import React, { useState, useMemo } from "react";
import { BehavioralTrait } from "@shared/schema";
import {
    Shield, Activity, Zap, Network, Target, Monitor, AlertTriangle,
    ChevronRight, Terminal, Database, Lock, Eye, CheckCircle,
    Search, AlertOctagon, Info, FileText, Share2, Layers, Edit2, Trash2
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
    SheetFooter,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { EditBehaviorDialog } from "@/components/dialogs/EditBehaviorDialog";

// --- Types & Constants ---

interface BehavioralAnalysisViewProps {
    traits: BehavioralTrait[];
    isAdmin?: boolean;
    malwareId: string;
}

const PHASE_ORDER = [
    "Initial Access",
    "Execution",
    "Persistence",
    "Privilege Escalation",
    "Defense Evasion",
    "Credential Access",
    "Discovery",
    "Lateral Movement",
    "Collection",
    "Command and Control",
    "Exfiltration",
    "Impact"
];

const SEVERITY_WEIGHTS: Record<string, number> = {
    "Critical": 4,
    "High": 3,
    "Medium": 2,
    "Low": 1,
    "Info": 0
};

// --- Helper Functions ---

const getPhaseIcon = (phase: string) => {
    switch (phase) {
        case "Initial Access": return <Zap className="w-4 h-4" />;
        case "Execution": return <Terminal className="w-4 h-4" />;
        case "Persistence": return <Lock className="w-4 h-4" />;
        case "Privilege Escalation": return <Shield className="w-4 h-4" />;
        case "Defense Evasion": return <Eye className="w-4 h-4" />;
        case "Credential Access": return <Database className="w-4 h-4" />;
        case "Discovery": return <Search className="w-4 h-4" />;
        case "Lateral Movement": return <Network className="w-4 h-4" />;
        case "Collection": return <Layers className="w-4 h-4" />;
        case "Command and Control": return <Monitor className="w-4 h-4" />;
        case "Exfiltration": return <Share2 className="w-4 h-4" />;
        case "Impact": return <AlertOctagon className="w-4 h-4" />;
        default: return <Activity className="w-4 h-4" />;
    }
};

const getSeverityColor = (severity: string) => {
    switch (severity?.toLowerCase()) {
        case "critical": return "text-neon-red border-neon-red/50 bg-neon-red/10";
        case "high": return "text-neon-orange border-neon-orange/50 bg-neon-orange/10";
        case "medium": return "text-neon-yellow border-neon-yellow/50 bg-neon-yellow/10";
        case "low": return "text-neon-blue border-neon-blue/50 bg-neon-blue/10";
        default: return "text-muted-foreground border-border bg-muted/10";
    }
};

// --- Sub-Components ---

// 1. Behavior Severity Heatline
const SeverityHeatline = ({ traits }: { traits: BehavioralTrait[] }) => {
    const phaseRisks = useMemo(() => {
        return PHASE_ORDER.map(phase => {
            const phaseTraits = traits.filter(t => t.phase === phase);
            if (phaseTraits.length === 0) return { phase, score: 0, count: 0 };

            // Score = Max severity in the phase
            const scores = phaseTraits.map(t => SEVERITY_WEIGHTS[t.detectionPriority || "Low"] || 1);
            const maxScore = Math.max(...scores);
            return { phase, score: maxScore, count: phaseTraits.length };
        }).filter(p => p.count > 0); // Only show active phases
    }, [traits]);

    return (
        <div className="w-full space-y-2 mb-6">
            <div className="flex justify-between items-end mb-1">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Kill-Chain Risk Heatmap</h3>
                <span className="text-xs text-muted-foreground">Severity by Phase</span>
            </div>
            <div className="flex w-full h-2 rounded-full overflow-hidden bg-muted/20">
                {phaseRisks.map((p, idx) => {
                    let colorClass = "bg-muted";
                    if (p.score >= 4) colorClass = "bg-neon-red animate-pulse";
                    else if (p.score >= 3) colorClass = "bg-neon-orange";
                    else if (p.score >= 2) colorClass = "bg-neon-yellow";
                    else if (p.score >= 1) colorClass = "bg-neon-blue";

                    return (
                        <div
                            key={p.phase}
                            className={cn("flex-1 h-full border-r border-black/20 first:rounded-l-full last:rounded-r-full transition-all hover:opacity-80 cursor-help", colorClass)}
                            title={`${p.phase}: ${p.count} behaviors`}
                        />
                    );
                })}
            </div>
            <div className="flex justify-between text-[10px] text-muted-foreground/60 font-mono mt-1">
                <span>INITIAL ACCESS</span>
                <span>IMPACT</span>
            </div>
        </div>
    );
};

// 7. Malware Confidence Meter
const ConfidenceMeter = ({ traits }: { traits: BehavioralTrait[] }) => {
    const { score, signals } = useMemo(() => {
        let score = 0;
        const signals: string[] = [];

        // Heuristic scoring
        const criticals = traits.filter(t => t.detectionPriority === "Critical").length;
        const highs = traits.filter(t => t.detectionPriority === "High").length;
        const mediums = traits.filter(t => t.detectionPriority === "Medium").length;

        score += criticals * 15;
        score += highs * 8;
        score += mediums * 3;

        // Cap at 100
        score = Math.min(100, Math.max(0, score));

        if (criticals > 0) signals.push(`${criticals} Critical Behaviors`);
        if (highs > 0) signals.push(`${highs} High Severity Signals`);

        const uniquePhases = new Set(traits.map(t => t.phase)).size;
        if (uniquePhases >= 5) {
            score += 20;
            signals.push("Full Kill-Chain Coverage");
        }

        return { score: Math.min(100, score), signals };
    }, [traits]);

    return (
        <div className="glass-card p-4 rounded-lg flex flex-col justify-between h-full bg-black/40 border border-white/5">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h4 className="text-sm font-semibold text-foreground">Confidence Score</h4>
                    <div className="text-3xl font-bold font-mono text-neon-cyan mt-1">
                        {score}%
                    </div>
                </div>
                <Activity className={cn("w-5 h-5", score > 70 ? "text-neon-cyan" : "text-muted-foreground")} />
            </div>

            <Progress value={score} className="h-1.5 mb-4 bg-muted/20" />

            <div className="space-y-1">
                <p className="text-xs text-muted-foreground font-semibold mb-2">Contributing Signals:</p>
                {signals.length > 0 ? signals.map((sig, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                        <CheckCircle className="w-3 h-3 text-neon-green" />
                        {sig}
                    </div>
                )) : (
                    <div className="text-xs text-muted-foreground/50 italic">Insufficient data for confidence scoring</div>
                )}
            </div>
        </div>
    );
};

// 4. "Why This Matters" Context Generator
const getContext = (trait: BehavioralTrait): { title: string, content: string } => {
    // This would ideally come from a KB or LLM, but we'll use heuristics for now
    if (trait.phase === "Persistence" && (trait.value.includes("Run") || trait.value.includes("Startup"))) {
        return { title: "Survival Across Reboots", content: "Attackers add registry keys or startup folders to ensure their code runs automatically when the system restarts, maintaining access." };
    }
    if (trait.phase === "Defense Evasion" && trait.value.includes("Obfuscated")) {
        return { title: "Hiding Intent", content: "Code obfuscation attempts to bypass signature-based detection and hamper manual analysis by security researchers." };
    }
    if (trait.phase === "Command and Control") {
        return { title: "Remote Orchestration", content: "Establishing a C2 channel allows the attacker to send commands, receive stolen data, and pivot to other systems." };
    }
    if (trait.value.includes("shadows") || trait.value.includes("backup")) {
        return { title: "Inhibiting Recovery", content: "Deleting backups or shadow copies is a hallmark of ransomware, ensuring the victim cannot restore files without paying." };
    }

    return { title: "Operational Utility", content: `This behavior is consistent with ${trait.phase.toLowerCase()} tactics often seen in malware to advance position within the kill-chain.` };
};

// 5. Correlation Generator
const getCorrelations = (traits: BehavioralTrait[]) => {
    const correlations: { text: string, type: "loader" | "stealer" | "ransomware" | "botnet" | "generic" }[] = [];

    const hasPersistence = traits.some(t => t.phase === "Persistence");
    const hasC2 = traits.some(t => t.phase === "Command and Control");
    const hasEncryption = traits.some(t => t.phase === "Impact" || t.value.toLowerCase().includes("encrypt"));
    const hasDiscovery = traits.some(t => t.phase === "Discovery");

    if (hasPersistence && hasC2) correlations.push({ text: "Persistent C2 Channel", type: "botnet" });
    if (hasEncryption && hasPersistence) correlations.push({ text: "Ransomware Behavior", type: "ransomware" });
    if (hasDiscovery && hasC2) correlations.push({ text: "Info-Stealer Pattern", type: "stealer" });

    return correlations;
};


// --- Main Component ---

export function BehavioralAnalysisView({ traits, isAdmin, malwareId }: BehavioralAnalysisViewProps) {
    const [selectedPhase, setSelectedPhase] = useState<string | null>(null);
    const [selectedTrait, setSelectedTrait] = useState<BehavioralTrait | null>(null);
    const [showMitreOverlay, setShowMitreOverlay] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [traitToEdit, setTraitToEdit] = useState<BehavioralTrait | null>(null);

    const handleEditTrait = (trait: BehavioralTrait) => {
        setTraitToEdit(trait);
        setEditDialogOpen(true);
    };

    // Group traits by Phase
    const groupedTraits = useMemo(() => {
        const grouped: Record<string, BehavioralTrait[]> = {};
        PHASE_ORDER.forEach(phase => grouped[phase] = []);
        traits.forEach(trait => {
            if (grouped[trait.phase]) grouped[trait.phase].push(trait);
        });
        return grouped;
    }, [traits]);

    const correlations = useMemo(() => getCorrelations(traits), [traits]);

    const activePhases = PHASE_ORDER.filter(phase => groupedTraits[phase].length > 0);

    // Logic to handle "timeline" nodes
    if (activePhases.length > 0 && selectedPhase === null) {
        setSelectedPhase(activePhases[0]);
    }

    const handleTraitClick = (trait: BehavioralTrait) => {
        setSelectedTrait(trait);
        setDrawerOpen(true);
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500">

            {/* Top Section: Heatline & Confidence */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-3 space-y-6">
                    {/* 1. Heatline */}
                    <div className="glass-card p-6 rounded-lg border-l-4 border-l-neon-purple shadow-lg shadow-neon-purple/5">
                        <SeverityHeatline traits={traits} />

                        <div className="flex flex-wrap gap-4 mt-6">
                            {/* 5. Correlation Badges */}
                            {correlations.map((corr, i) => (
                                <Badge key={i} variant="outline" className="text-xs py-1 px-3 border-dashed border-neon-cyan text-neon-cyan flex items-center gap-1.5 bg-neon-cyan/5">
                                    <Activity className="w-3 h-3" />
                                    {corr.text}
                                </Badge>
                            ))}

                            {/* 6. MITRE Toggle */}
                            <div className="flex items-center gap-2 ml-auto">
                                <span className="text-xs text-muted-foreground font-medium">MITRE Overlay</span>
                                <Button
                                    size="sm"
                                    variant={showMitreOverlay ? "default" : "outline"}
                                    onClick={() => setShowMitreOverlay(!showMitreOverlay)}
                                    className={cn("h-6 px-2 text-[10px]", showMitreOverlay ? "bg-neon-cyan text-black" : "border-border")}
                                >
                                    {showMitreOverlay ? "ON" : "OFF"}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 7. Confidence Meter side panel */}
                <div className="lg:col-span-1">
                    <ConfidenceMeter traits={traits} />
                </div>
            </div>

            {/* 2. Interactive Kill-Chain Timeline */}
            <div className="space-y-4">
                <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                    <Layers className="w-5 h-5 text-neon-cyan" />
                    Attack Timeline
                </h3>

                <div className="relative">
                    {/* Connection Line */}
                    <div className="absolute top-[26px] left-0 right-0 h-[2px] bg-border/30 -z-10" />

                    <div className="flex overflow-x-auto pb-4 gap-2 scrollbar-cyber px-1 pt-1">
                        {activePhases.map((phase) => {
                            const isSelected = selectedPhase === phase;
                            const phaseTraits = groupedTraits[phase];
                            const maxSeverity = Math.max(...phaseTraits.map(t => SEVERITY_WEIGHTS[t.detectionPriority || "Low"] || 1));

                            // Determine border color based on max severity
                            let severityBorder = "border-border";
                            if (maxSeverity >= 4) severityBorder = "border-neon-red shadow-[0_0_10px_rgba(239,68,68,0.3)]";
                            else if (maxSeverity >= 3) severityBorder = "border-neon-orange";
                            else if (maxSeverity >= 2) severityBorder = "border-neon-yellow";

                            return (
                                <motion.button
                                    key={phase}
                                    onClick={() => setSelectedPhase(phase)}
                                    className={cn(
                                        "flex flex-col items-center gap-3 min-w-[100px] p-2 rounded-lg transition-all relative border-2 bg-background/50",
                                        isSelected ? `bg-muted/20 ${severityBorder}` : "border-transparent hover:bg-muted/10 opacity-70 hover:opacity-100"
                                    )}
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    <div className={cn(
                                        "w-10 h-10 rounded-full flex items-center justify-center border-2",
                                        isSelected ? "bg-background border-current" : "bg-muted border-muted-foreground/30",
                                        // Color the icon based on selection
                                        isSelected ? getSeverityColor(phaseTraits.find(t => SEVERITY_WEIGHTS[t.detectionPriority || "Low"] === maxSeverity)?.detectionPriority || "Low").split(" ")[0] : "text-muted-foreground"
                                    )}>
                                        {getPhaseIcon(phase)}
                                    </div>
                                    <span className="text-[10px] font-semibold text-center uppercase tracking-tight max-w-[90px] leading-tight">
                                        {phase}
                                    </span>

                                    {/* Count Badge */}
                                    <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[10px] font-bold shadow-sm">
                                        {phaseTraits.length}
                                    </span>
                                </motion.button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Detail View for Selected Phase */}
            <AnimatePresence mode="wait">
                {selectedPhase && (
                    <motion.div
                        key={selectedPhase}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="glass-card rounded-lg overflow-hidden border border-border/50"
                    >
                        <div className="p-4 border-b border-white/5 bg-white/5 flex items-center justify-between">
                            <h4 className="font-semibold text-foreground flex items-center gap-2">
                                {getPhaseIcon(selectedPhase)}
                                {selectedPhase} Activity
                            </h4>
                            <span className="text-xs text-muted-foreground">{groupedTraits[selectedPhase].length} events</span>
                        </div>

                        <div className="divide-y divide-white/5">
                            {groupedTraits[selectedPhase].map((trait, idx) => (
                                <div
                                    key={trait.id || idx}
                                    className={cn(
                                        "p-4 hover:bg-white/5 transition-colors cursor-pointer group flex items-start gap-4",
                                        "border-l-4",
                                        trait.detectionPriority === "Critical" ? "border-l-neon-red bg-neon-red/5" :
                                            trait.detectionPriority === "High" ? "border-l-neon-orange" :
                                                "border-l-transparent"
                                    )}
                                    onClick={() => handleTraitClick(trait)}
                                >
                                    {/* Status Icon */}
                                    <div className="mt-0.5">
                                        {trait.detectionPriority === "Critical" ? <AlertTriangle className="w-5 h-5 text-neon-red" /> :
                                            trait.detectionPriority === "High" ? <AlertOctagon className="w-5 h-5 text-neon-orange" /> :
                                                <Info className="w-5 h-5 text-muted-foreground" />}
                                    </div>

                                    <div className="flex-1 space-y-1">
                                        <div className="flex items-center justify-between">
                                            <p className="font-mono text-sm text-foreground font-medium group-hover:text-neon-cyan transition-colors">
                                                {trait.value}
                                            </p>
                                            <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </div>

                                        <p className="text-xs text-muted-foreground line-clamp-2 md:line-clamp-1">
                                            {trait.description}
                                        </p>

                                        <div className="flex flex-wrap gap-2 mt-2">
                                            <Badge variant="outline" className={cn("text-[10px] h-5 px-1.5", getSeverityColor(trait.detectionPriority || "Medium"))}>
                                                {trait.detectionPriority || "Medium"}
                                            </Badge>

                                            {showMitreOverlay && trait.mitreTechniqueId && (
                                                <Badge variant="secondary" className="text-[10px] h-5 px-1.5 bg-purple-500/20 text-purple-300 border-purple-500/30">
                                                    <CrosshairIcon className="w-3 h-3 mr-1" />
                                                    {trait.mitreTechniqueId}
                                                </Badge>
                                            )}

                                            {trait.platform && (
                                                <Badge variant="secondary" className="text-[10px] h-5 px-1.5 opacity-70">
                                                    {trait.platform}
                                                </Badge>
                                            )}
                                        </div>
                                    </div>

                                    {/* Admin Edit Button */}
                                    {isAdmin && (
                                        <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-muted-foreground hover:text-neon-cyan hover:bg-neon-cyan/10"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleEditTrait(trait);
                                                }}
                                            >
                                                <Edit2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* 3. Evidence Drill-Down Drawer */}
            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                <SheetContent className="w-[400px] sm:w-[540px] border-l-neon-cyan/20 bg-background/95 backdrop-blur-xl">
                    {selectedTrait && (
                        <ScrollArea className="h-full pr-4">
                            <SheetHeader className="space-y-4 pb-6 border-b border-border/50">
                                <div className="flex items-center gap-2">
                                    <Badge variant="outline" className={cn(getSeverityColor(selectedTrait.detectionPriority || "Medium"))}>
                                        {selectedTrait.detectionPriority || "Medium"}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground uppercase tracking-wider">{selectedTrait.phase}</span>
                                </div>
                                <SheetTitle className="text-xl font-mono text-neon-cyan break-words">
                                    {selectedTrait.value}
                                </SheetTitle>
                                <SheetDescription className="text-base text-foreground/90">
                                    {selectedTrait.description}
                                </SheetDescription>
                            </SheetHeader>

                            <div className="space-y-6 pt-6">
                                {/* 4. "Why This Matters" */}
                                <div className="glass-card p-4 rounded-lg bg-blue-500/5 border border-blue-500/20">
                                    <h4 className="text-sm font-semibold text-blue-400 mb-2 flex items-center gap-2">
                                        <BrainIcon className="w-4 h-4" />
                                        Analyst Context
                                    </h4>
                                    <div className="space-y-1">
                                        <p className="text-xs font-bold text-foreground/80 uppercase tracking-wide">
                                            {getContext(selectedTrait).title}
                                        </p>
                                        <p className="text-sm text-muted-foreground leading-relaxed">
                                            {getContext(selectedTrait).content}
                                        </p>
                                    </div>
                                </div>

                                {/* Raw Evidence */}
                                <div className="space-y-2">
                                    <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                        <Terminal className="w-4 h-4" />
                                        Technical Evidence
                                    </h4>
                                    {selectedTrait.evidence ? (
                                        <div className="bg-black/50 p-4 rounded-lg border border-white/10 font-mono text-xs text-green-400/90 whitespace-pre-wrap overflow-x-auto">
                                            {selectedTrait.evidence}
                                        </div>
                                    ) : (
                                        <div className="text-sm text-muted-foreground italic bg-muted/20 p-4 rounded text-center">
                                            No raw evidence data captured.
                                        </div>
                                    )}
                                </div>

                                {/* Metadata Table */}
                                <div className="space-y-2">
                                    <h4 className="text-sm font-semibold text-foreground">Metadata</h4>
                                    <div className="rounded-lg border border-border/50 overflow-hidden">
                                        {selectedTrait.mitreTechniqueId && (
                                            <div className="flex border-b border-border/50 last:border-0">
                                                <div className="w-1/3 bg-muted/20 p-2 text-xs font-medium text-muted-foreground">MITRE Technique</div>
                                                <div className="w-2/3 p-2 text-xs flex items-center gap-2">
                                                    <span className="text-neon-cyan">{selectedTrait.mitreTechniqueId}</span>
                                                    {selectedTrait.mitreTechniqueName && <span className="text-muted-foreground">- {selectedTrait.mitreTechniqueName}</span>}
                                                </div>
                                            </div>
                                        )}
                                        {selectedTrait.platform && (
                                            <div className="flex border-b border-border/50 last:border-0">
                                                <div className="w-1/3 bg-muted/20 p-2 text-xs font-medium text-muted-foreground">Platform</div>
                                                <div className="w-2/3 p-2 text-xs">{selectedTrait.platform}</div>
                                            </div>
                                        )}
                                        {selectedTrait.preconditions && (
                                            <div className="flex border-b border-border/50 last:border-0">
                                                <div className="w-1/3 bg-muted/20 p-2 text-xs font-medium text-muted-foreground">Preconditions</div>
                                                <div className="w-2/3 p-2 text-xs text-muted-foreground">{selectedTrait.preconditions}</div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <SheetFooter className="mt-8 flex justify-end gap-2">
                                {isAdmin && (
                                    <Button
                                        onClick={() => {
                                            setDrawerOpen(false);
                                            handleEditTrait(selectedTrait);
                                        }}
                                        className="bg-neon-cyan text-black hover:bg-neon-cyan/90 w-full"
                                    >
                                        <Edit2 className="w-4 h-4 mr-2" />
                                        Edit Behavior
                                    </Button>
                                )}
                            </SheetFooter>
                        </ScrollArea>
                    )}
                </SheetContent>
            </Sheet>

            <EditBehaviorDialog
                open={editDialogOpen}
                onOpenChange={setEditDialogOpen}
                trait={traitToEdit}
                malwareId={malwareId}
            />
        </div>
    );
}

// Additional Icons
function BrainIcon(props: any) {
    return <Brain {...props} />;
}
function CrosshairIcon(props: any) {
    return <Target {...props} />;
}
import { Brain } from "lucide-react";
