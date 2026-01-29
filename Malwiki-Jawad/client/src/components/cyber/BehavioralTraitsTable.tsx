import React, { useState, useMemo, useRef } from "react";
import { BehavioralTrait } from "@shared/schema";
import { Check, Copy, Filter, AlertTriangle, Info, Terminal, Monitor, Shield, Activity, Network, Zap, Target, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { cn } from "@/lib/utils";
import { EditBehaviorDialog } from "@/components/dialogs/EditBehaviorDialog";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

interface BehavioralTraitsTableProps {
    traits: BehavioralTrait[];
    isAdmin?: boolean;
}

const PHASE_ORDER = [
    "Initial Access",
    "Execution",
    "Persistence",
    "Privilege Escalation",
    "Defense Evasion",
    "Lateral Movement",
    "Discovery",
    "Command and Control",
    "Impact"
];

export function BehavioralTraitsTable({ traits, isAdmin }: BehavioralTraitsTableProps) {
    const [activePhase, setActivePhase] = useState<string | "all">("all");
    const [selectedTraitId, setSelectedTraitId] = useState<string | null>(null);
    const [hoveredCommand, setHoveredCommand] = useState<string | null>(null);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [traitToEdit, setTraitToEdit] = useState<BehavioralTrait | null>(null);

    const malwareId = traits.length > 0 ? traits[0].malwareId : "";

    const handleEditTrait = (trait: BehavioralTrait) => {
        setTraitToEdit(trait);
        setEditDialogOpen(true);
    };

    // Key Behavioral Traits (High/Critical ones)
    const keyTraits = useMemo(() => {
        return traits.filter(t => t.detectionPriority === "High" || t.detectionPriority === "Critical").slice(0, 10);
    }, [traits]);

    // Grouped traits
    const groupedTraits = useMemo(() => {
        const grouped: Record<string, BehavioralTrait[]> = {};
        PHASE_ORDER.forEach(phase => grouped[phase] = []);

        traits.forEach(trait => {
            if (!grouped[trait.phase]) {
                // Keep unknown phases or ignore them? 
                // For now, only mapped phases are shown as per design.
            } else {
                grouped[trait.phase].push(trait);
            }
        });
        return grouped;
    }, [traits]);

    const filteredPhases = activePhase === "all" ? PHASE_ORDER : [activePhase];

    const getPhaseIcon = (phase: string) => {
        switch (phase) {
            case "Initial Access": return <Zap className="w-4 h-4 text-yellow-500" />;
            case "Execution": return <Activity className="w-4 h-4 text-red-500" />;
            case "Persistence": return <Shield className="w-4 h-4 text-purple-500" />;
            case "Privilege Escalation": return <AlertTriangle className="w-4 h-4 text-orange-500" />;
            case "Defense Evasion": return <Shield className="w-4 h-4 text-blue-500" />;
            case "Lateral Movement": return <Network className="w-4 h-4 text-cyan-500" />;
            case "Discovery": return <Target className="w-4 h-4 text-green-500" />;
            case "Command and Control": return <Monitor className="w-4 h-4 text-indigo-500" />;
            case "Impact": return <AlertTriangle className="w-4 h-4 text-red-600" />;
            default: return <Info className="w-4 h-4 text-gray-500" />;
        }
    };

    const getPhaseGlowColor = (phase: string): string => {
        switch (phase) {
            case "Initial Access": return "hsl(45 92% 50%)";
            case "Execution": return "hsl(348 92% 48%)";
            case "Persistence": return "hsl(270 75% 55%)";
            case "Privilege Escalation": return "hsl(30 92% 50%)";
            case "Defense Evasion": return "hsl(210 100% 50%)";
            case "Lateral Movement": return "hsl(189 100% 50%)";
            case "Discovery": return "hsl(160 75% 45%)";
            case "Command and Control": return "hsl(240 75% 55%)";
            case "Impact": return "hsl(0 92% 48%)";
            default: return "hsl(189 100% 50%)";
        }
    };

    return (
        <div className="space-y-8">
            {/* Key Behavioral Traits Summary */}
            {keyTraits.length > 0 && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="glass-card p-6 border-l-4 border-l-neon-cyan rounded-lg"
                    style={{
                        boxShadow: "0 0 20px hsl(189 100% 50% / 0.2)"
                    }}
                >
                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                        <Zap className="w-5 h-5 text-neon-cyan" />
                        Key Behavioral Traits
                    </h3>
                    <motion.ul
                        className="space-y-2"
                        initial="hidden"
                        animate="visible"
                        variants={{
                            visible: {
                                transition: {
                                    staggerChildren: 0.1
                                }
                            }
                        }}
                    >
                        {keyTraits.map((trait, idx) => (
                            <motion.li
                                key={idx}
                                className="flex items-start gap-2 text-sm text-muted-foreground"
                                variants={{
                                    hidden: { opacity: 0, x: -20 },
                                    visible: { opacity: 1, x: 0 }
                                }}
                                whileHover={{ x: 5, transition: { duration: 0.2 } }}
                            >
                                <span className="text-neon-cyan mt-1">•</span>
                                <span>
                                    <strong className="text-foreground">{trait.value}</strong>
                                    {trait.description && <span className="text-muted-foreground/80"> - {trait.description}</span>}
                                </span>
                            </motion.li>
                        ))}
                    </motion.ul>
                </motion.div>
            )}

            {/* Main Table Container */}
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.5 }}
                className="glass-card rounded-md overflow-hidden"
            >
                {/* Toolbar/Filter */}
                <div className="px-4 py-3 border-b border-border/50 flex flex-wrap gap-2 items-center justify-between bg-muted/10">
                    <h3 className="text-sm font-semibold text-foreground">Detailed Behavior Kill-Chain</h3>
                    <div className="flex gap-2 items-center">
                        <Filter className="w-4 h-4 text-muted-foreground" />
                        <motion.select
                            className="bg-background/50 border border-border rounded text-xs p-1 text-foreground focus:outline-none focus:border-neon-cyan transition-colors"
                            value={activePhase}
                            onChange={(e) => setActivePhase(e.target.value)}
                            whileFocus={{ scale: 1.05 }}
                        >
                            <option value="all">All Phases</option>
                            {PHASE_ORDER.map(phase => (
                                <option key={phase} value={phase}>{phase}</option>
                            ))}
                        </motion.select>
                    </div>
                </div>

                {/* Table Content */}
                <div className="overflow-x-auto scrollbar-cyber">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-muted/20 text-xs uppercase text-muted-foreground font-semibold sticky top-0 z-10">
                            <tr>
                                <th className="px-4 py-3">Phase / Value</th>
                                <th className="px-4 py-3 hidden md:table-cell">Description</th>
                                <th className="px-4 py-3 hidden lg:table-cell">Evidence</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border/20">
                            <AnimatePresence mode="wait">
                                {filteredPhases.map(phase => {
                                    const phaseTraits = groupedTraits[phase] || [];
                                    if (phaseTraits.length === 0) return null;

                                    const isActivePhase = activePhase === phase;
                                    const phaseGlow = getPhaseGlowColor(phase);

                                    return (
                                        <React.Fragment key={phase}>
                                            {/* Phase Header Row */}
                                            <motion.tr
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: 20 }}
                                                transition={{ duration: 0.3 }}
                                                className={`bg-muted/10 ${isActivePhase ? 'border-l-4' : ''}`}
                                                style={{
                                                    borderLeftColor: isActivePhase ? phaseGlow : 'transparent',
                                                    boxShadow: isActivePhase ? `inset 4px 0 10px ${phaseGlow}20` : 'none'
                                                }}
                                            >
                                                <td colSpan={3} className="px-4 py-2 font-medium text-neon-cyan flex items-center gap-2">
                                                    <motion.div
                                                        animate={{
                                                            scale: isActivePhase ? [1, 1.2, 1] : 1,
                                                        }}
                                                        transition={{
                                                            duration: 2,
                                                            repeat: isActivePhase ? Infinity : 0,
                                                            repeatType: "reverse"
                                                        }}
                                                    >
                                                        {getPhaseIcon(phase)}
                                                    </motion.div>
                                                    {phase}
                                                    {isActivePhase && (
                                                        <motion.span
                                                            initial={{ opacity: 0, scale: 0 }}
                                                            animate={{ opacity: 1, scale: 1 }}
                                                            className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                                                        >
                                                            Active
                                                        </motion.span>
                                                    )}
                                                </td>
                                            </motion.tr>

                                            {/* Trait Rows */}
                                            {phaseTraits.map((trait, idx) => (
                                                <BehavioralTraitRow
                                                    key={trait.id}
                                                    trait={trait}
                                                    index={idx}
                                                    isSelected={selectedTraitId === trait.id}
                                                    onSelect={() => setSelectedTraitId(selectedTraitId === trait.id ? null : trait.id)}
                                                    hoveredCommand={hoveredCommand}
                                                    setHoveredCommand={setHoveredCommand}
                                                    phaseGlow={phaseGlow}
                                                    isAdmin={isAdmin}
                                                    onEdit={() => handleEditTrait(trait)}
                                                />
                                            ))}
                                        </React.Fragment>
                                    );
                                })}
                            </AnimatePresence>

                            {Object.values(groupedTraits).every(arr => arr.length === 0) && (
                                <tr>
                                    <td colSpan={3} className="text-center py-8 text-muted-foreground">
                                        No distinct behavioral traits recorded.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </motion.div>

            <EditBehaviorDialog
                open={editDialogOpen}
                onOpenChange={setEditDialogOpen}
                trait={traitToEdit}
                malwareId={malwareId}
            />
        </div>
    );
}

function BehavioralTraitRow({
    trait,
    index,
    isSelected,
    onSelect,
    hoveredCommand,
    setHoveredCommand,
    phaseGlow,
    isAdmin,
    onEdit
}: {
    trait: BehavioralTrait,
    index: number,
    isSelected: boolean,
    onSelect: () => void,
    hoveredCommand: string | null,
    setHoveredCommand: (cmd: string | null) => void,
    phaseGlow: string,
    isAdmin?: boolean,
    onEdit: () => void
}) {
    const [copied, setCopied] = useState(false);
    const rowRef = useRef<HTMLTableRowElement>(null);
    const isInView = useInView(rowRef, { once: true, margin: "-50px" });

    const handleCopy = (e: React.MouseEvent) => {
        e.stopPropagation();
        navigator.clipboard.writeText(trait.value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Check if value contains command-like patterns
    const isCommand = trait.value.includes('.exe') || trait.value.includes('cmd') || trait.value.includes('powershell');

    // Get command explanation
    const getCommandExplanation = (cmd: string): string => {
        if (cmd.includes('vssadmin.exe delete shadows')) {
            return "Deletes Volume Shadow Copies to prevent system recovery - common ransomware tactic";
        } else if (cmd.includes('bcdedit')) {
            return "Modifies boot configuration data - often used to disable recovery options";
        } else if (cmd.includes('wmic shadowcopy delete')) {
            return "Alternative method to delete shadow copies using WMI";
        } else if (cmd.includes('reg add')) {
            return "Modifies Windows registry - used for persistence or configuration changes";
        } else if (cmd.includes('schtasks')) {
            return "Creates or modifies scheduled tasks - common persistence mechanism";
        } else if (cmd.includes('powershell')) {
            return "PowerShell execution - versatile attack tool for various malicious activities";
        }
        return "Suspicious command execution detected";
    };

    return (
        <>
            <motion.tr
                ref={rowRef}
                initial={{ opacity: 0, x: -20 }}
                animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -20 }}
                transition={{ delay: index * 0.05, duration: 0.3 }}
                className={cn(
                    "hover:bg-muted/30 transition-all duration-300 cursor-pointer group",
                    isSelected ? "bg-muted/30 border-l-2" : "border-l-2 border-l-transparent"
                )}
                style={{
                    borderLeftColor: isSelected ? phaseGlow : 'transparent',
                    boxShadow: isSelected ? `inset 2px 0 10px ${phaseGlow}20` : 'none'
                }}
                onClick={onSelect}
            >
                <td className="px-4 py-3 align-top">
                    <div className="flex flex-col gap-1">
                        <div className="flex items-start justify-between gap-2">
                            <TooltipProvider>
                                <Tooltip open={isCommand && hoveredCommand === trait.value}>
                                    <TooltipTrigger asChild>
                                        <motion.span
                                            className="font-mono text-foreground font-medium break-all cursor-pointer"
                                            onMouseEnter={() => isCommand && setHoveredCommand(trait.value)}
                                            onMouseLeave={() => setHoveredCommand(null)}
                                            whileHover={{ scale: 1.02, color: phaseGlow }}
                                            transition={{ duration: 0.2 }}
                                        >
                                            {isCommand && <Terminal className="w-3 h-3 inline mr-1 text-cyan-400" />}
                                            {trait.value}
                                        </motion.span>
                                    </TooltipTrigger>
                                    {isCommand && (
                                        <TooltipContent
                                            side="right"
                                            className="max-w-xs bg-black/90 border border-cyan-500/30 p-3"
                                            style={{
                                                boxShadow: `0 0 20px ${phaseGlow}40`
                                            }}
                                        >
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2 text-cyan-400 font-semibold text-xs">
                                                    <AlertTriangle className="w-3 h-3" />
                                                    Command Analysis
                                                </div>
                                                <p className="text-xs text-gray-300">{getCommandExplanation(trait.value)}</p>
                                            </div>
                                        </TooltipContent>
                                    )}
                                </Tooltip>
                            </TooltipProvider>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={handleCopy}
                            >
                                {copied ? <Check className="w-3 h-3 text-neon-green" /> : <Copy className="w-3 h-3" />}
                            </Button>
                        </div>
                        {isAdmin && (
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-muted-foreground hover:text-neon-cyan opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onEdit();
                                }}
                            >
                                <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                        )}
                    </div>

                    {/* Mobile Description & Evidence */}
                    <div className="md:hidden text-xs text-muted-foreground mt-1">
                        {trait.description}
                    </div>

                    <div className="flex flex-wrap gap-1 mt-1">
                        {trait.detectionPriority && trait.detectionPriority !== "Medium" && trait.detectionPriority !== "Low" && (
                            <motion.div
                                initial={{ scale: 0, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: index * 0.05 + 0.2 }}
                            >
                                <Badge
                                    variant="outline"
                                    className={cn(
                                        "text-[10px] px-1 py-0 h-5",
                                        trait.detectionPriority === "Critical" ? "text-neon-red border-neon-red/50 bg-neon-red/10 animate-pulse font-bold" :
                                            trait.detectionPriority === "High" ? "text-neon-orange border-neon-orange/50 bg-neon-orange/10" : ""
                                    )}
                                >
                                    {trait.detectionPriority}
                                </Badge>
                            </motion.div>
                        )}
                        {trait.detectionPriority === "Low" && (
                            <Badge variant="outline" className="text-[10px] text-muted-foreground border-border px-1 py-0 h-5">
                                Low Priority
                            </Badge>
                        )}
                        {trait.platform && (
                            <Badge variant="secondary" className="text-[10px] px-1 py-0 h-5">
                                {trait.platform}
                            </Badge>
                        )}
                    </div>
                </td>

                <td className="px-4 py-3 align-top hidden md:table-cell text-muted-foreground">
                    {trait.description}
                </td>

                <td className="px-4 py-3 align-top hidden lg:table-cell">
                    {trait.evidence ? (
                        <motion.code
                            className="text-xs bg-muted/30 p-1 rounded border border-border/50 block whitespace-pre-wrap font-mono"
                            initial={{ opacity: 0.8 }}
                            whileHover={{ opacity: 1, borderColor: phaseGlow }}
                            transition={{ duration: 0.2 }}
                        >
                            {trait.evidence}
                        </motion.code>
                    ) : (
                        <span className="text-muted-foreground/50 text-xs italic">No specific evidence</span>
                    )}
                </td>
            </motion.tr>

            {/* Expanded Details Row */}
            <AnimatePresence>
                {isSelected && (
                    <motion.tr
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                    >
                        <td colSpan={3} className="px-4 pb-4 pt-0 bg-muted/30 border-l-2" style={{ borderLeftColor: phaseGlow }}>
                            <motion.div
                                className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs mt-2"
                                initial="hidden"
                                animate="visible"
                                variants={{
                                    visible: {
                                        transition: {
                                            staggerChildren: 0.1
                                        }
                                    }
                                }}
                            >
                                {trait.preconditions && (
                                    <motion.div
                                        variants={{
                                            hidden: { opacity: 0, y: 10 },
                                            visible: { opacity: 1, y: 0 }
                                        }}
                                    >
                                        <span className="font-semibold text-foreground block mb-1">Preconditions:</span>
                                        <p className="text-muted-foreground">{trait.preconditions}</p>
                                    </motion.div>
                                )}

                                {trait.relatedIOCs && trait.relatedIOCs.length > 0 && (
                                    <motion.div
                                        variants={{
                                            hidden: { opacity: 0, y: 10 },
                                            visible: { opacity: 1, y: 0 }
                                        }}
                                    >
                                        <span className="font-semibold text-foreground block mb-1">Related IOCs:</span>
                                        <div className="flex flex-wrap gap-1">
                                            {trait.relatedIOCs.map((ioc, idx) => (
                                                <motion.div
                                                    key={ioc}
                                                    initial={{ scale: 0 }}
                                                    animate={{ scale: 1 }}
                                                    transition={{ delay: idx * 0.05 }}
                                                >
                                                    <Badge variant="secondary" className="font-mono text-[10px]">
                                                        {ioc}
                                                    </Badge>
                                                </motion.div>
                                            ))}
                                        </div>
                                    </motion.div>
                                )}

                                {/* Show Evidence/Description for mobile if we hid it? No, we showed it above but truncated usually. Here full details. */}
                                <motion.div
                                    className="md:hidden"
                                    variants={{
                                        hidden: { opacity: 0, y: 10 },
                                        visible: { opacity: 1, y: 0 }
                                    }}
                                >
                                    <span className="font-semibold text-foreground block mb-1">Evidence:</span>
                                    <code className="bg-black/20 p-2 rounded block whitespace-pre-wrap font-mono">
                                        {trait.evidence || "N/A"}
                                    </code>
                                </motion.div>
                            </motion.div>
                        </td>
                    </motion.tr>
                )}
            </AnimatePresence>
        </>
    );
}
