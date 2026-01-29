import React, { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
    Loader2, Plus, Save, Edit2, Trash2,
    ArrowUp, ArrowDown, Shield, Terminal,
    Database, Network, FileCode, Search, Award,
    Lock, Unlock, Eye, Target, Zap, AlertTriangle,
    Activity, ChevronDown, ChevronUp
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { getAuthHeaders } from "@/lib/auth";
import type { ExecutionNode, Artifact } from "@shared/schema";
import { motion, AnimatePresence, useInView } from "framer-motion";
import { ExecutionFlowDrilldown } from "./flow-drilldown/ExecutionFlowDrilldown";

interface ExecutionFlowGraphProps {
    malwareId: string;
    artifacts?: Artifact[];
    isAdmin?: boolean;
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

// Phase configuration with colors and icons
const PHASE_CONFIG: Record<string, {
    icon: React.ComponentType<{ className?: string }>,
    color: string,
    bgColor: string,
    borderColor: string,
    glowColor: string
}> = {
    "Initial Access": {
        icon: Zap,
        color: "text-cyan-400",
        bgColor: "bg-cyan-500/10",
        borderColor: "border-cyan-500/30",
        glowColor: "hsl(189 100% 50%)"
    },
    "Execution": {
        icon: Terminal,
        color: "text-red-400",
        bgColor: "bg-red-500/10",
        borderColor: "border-red-500/30",
        glowColor: "hsl(348 92% 48%)"
    },
    "Persistence": {
        icon: Database,
        color: "text-yellow-400",
        bgColor: "bg-yellow-500/10",
        borderColor: "border-yellow-500/30",
        glowColor: "hsl(45 92% 50%)"
    },
    "Privilege Escalation": {
        icon: ArrowUp,
        color: "text-orange-400",
        bgColor: "bg-orange-500/10",
        borderColor: "border-orange-500/30",
        glowColor: "hsl(30 92% 50%)"
    },
    "Defense Evasion": {
        icon: Shield,
        color: "text-purple-400",
        bgColor: "bg-purple-500/10",
        borderColor: "border-purple-500/30",
        glowColor: "hsl(270 75% 55%)"
    },
    "Credential Access": {
        icon: Lock,
        color: "text-pink-400",
        bgColor: "bg-pink-500/10",
        borderColor: "border-pink-500/30",
        glowColor: "hsl(330 75% 55%)"
    },
    "Discovery": {
        icon: Search,
        color: "text-blue-400",
        bgColor: "bg-blue-500/10",
        borderColor: "border-blue-500/30",
        glowColor: "hsl(210 100% 50%)"
    },
    "Lateral Movement": {
        icon: Network,
        color: "text-green-400",
        bgColor: "bg-green-500/10",
        borderColor: "border-green-500/30",
        glowColor: "hsl(160 75% 45%)"
    },
    "Collection": {
        icon: Database,
        color: "text-indigo-400",
        bgColor: "bg-indigo-500/10",
        borderColor: "border-indigo-500/30",
        glowColor: "hsl(240 75% 55%)"
    },
    "Command and Control": {
        icon: Activity,
        color: "text-emerald-400",
        bgColor: "bg-emerald-500/10",
        borderColor: "border-emerald-500/30",
        glowColor: "hsl(150 75% 45%)"
    },
    "Exfiltration": {
        icon: ArrowUp,
        color: "text-violet-400",
        bgColor: "bg-violet-500/10",
        borderColor: "border-violet-500/30",
        glowColor: "hsl(260 75% 55%)"
    },
    "Impact": {
        icon: AlertTriangle,
        color: "text-red-500",
        bgColor: "bg-red-600/10",
        borderColor: "border-red-600/30",
        glowColor: "hsl(0 92% 48%)"
    }
};

// Phase Icons component
const PhaseIcon = ({ phase, className = "h-4 w-4" }: { phase: string, className?: string }) => {
    const config = PHASE_CONFIG[phase] || PHASE_CONFIG["Initial Access"];
    const Icon = config.icon;
    return <Icon className={`${className} ${config.color}`} />;
};



export const ExecutionFlowGraph: React.FC<ExecutionFlowGraphProps> = ({ malwareId, artifacts, isAdmin }) => {
    const { user } = useAuth();
    const { toast } = useToast();
    const queryClient = useQueryClient();

    const [isEditing, setIsEditing] = useState(false);
    const [editedFlow, setEditedFlow] = useState<ExecutionNode[]>([]);

    const [selectedNodeForDrilldown, setSelectedNodeForDrilldown] = useState<ExecutionNode | null>(null);
    const [isDrilldownExpanded, setIsDrilldownExpanded] = useState(false);

    const handleNodeClick = (node: ExecutionNode) => {
        setSelectedNodeForDrilldown(node);
        setIsDrilldownExpanded(true);
    };

    // Fetch Flow
    const { data: flow = [], isLoading } = useQuery<ExecutionNode[]>({
        queryKey: ["executionFlow", malwareId],
        queryFn: async () => {
            const res = await fetch(`/api/malware/${malwareId}/execution-flow`, {
                headers: getAuthHeaders()
            });
            if (!res.ok) throw new Error("Failed to fetch flow");
            return res.json();
        }
    });

    // Mutation
    const updateMutation = useMutation({
        mutationFn: async (newFlow: ExecutionNode[]) => {
            console.log("[ExecutionFlowGraph] Sending request with flow:", JSON.stringify(newFlow, null, 2));
            const res = await fetch(`/api/malware/${malwareId}/execution-flow`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(newFlow)
            });

            const responseText = await res.text();
            console.log("[ExecutionFlowGraph] Response status:", res.status);
            console.log("[ExecutionFlowGraph] Response body:", responseText);

            if (!res.ok) {
                let errorData;
                try {
                    errorData = JSON.parse(responseText);
                } catch {
                    errorData = { error: responseText || "Unknown error" };
                }
                throw new Error(errorData.error || errorData.details || `Failed to save flow: ${res.statusText}`);
            }

            try {
                return JSON.parse(responseText);
            } catch {
                throw new Error("Invalid response from server");
            }
        },
        onSuccess: (data) => {
            // Update the local state with the returned data
            setEditedFlow(data);
            // Invalidate and refetch queries
            queryClient.invalidateQueries({ queryKey: ["executionFlow", malwareId] });
            queryClient.invalidateQueries({ queryKey: ["/api/malware", malwareId] });
            // Refetch immediately
            queryClient.refetchQueries({ queryKey: ["executionFlow", malwareId] });
            toast({ title: "Success", description: "Execution flow updated successfully" });
            setIsEditing(false);
        },
        onError: (err: Error) => {
            console.error("Execution flow save error:", err);
            toast({
                title: "Error",
                description: err.message || "Failed to save changes",
                variant: "destructive"
            });
        }
    });

    // Initialize edit state
    React.useEffect(() => {
        if (flow) setEditedFlow(flow);
    }, [flow]);

    // Handlers for Editing
    const handleEditChange = (index: number, field: keyof ExecutionNode, value: any) => {
        const updated = [...editedFlow];
        updated[index] = {
            ...updated[index],
            [field]: value,
            source: "admin",
            lastModifiedBy: user?.username || "admin",
            lastModifiedAt: new Date().toISOString()
        };
        setEditedFlow(updated);
    };

    const moveNode = (index: number, direction: 'up' | 'down') => {
        if (direction === 'up' && index === 0) return;
        if (direction === 'down' && index === editedFlow.length - 1) return;

        const updated = [...editedFlow];
        const swapIndex = direction === 'up' ? index - 1 : index + 1;
        [updated[index], updated[swapIndex]] = [updated[swapIndex], updated[index]];
        setEditedFlow(updated);
    };

    const deleteNode = (index: number) => {
        const updated = editedFlow.filter((_, i) => i !== index);
        setEditedFlow(updated);
    };

    const addNewNode = () => {
        const newNode: ExecutionNode = {
            id: `node-${Date.now()}`,
            phase: "Execution",
            action: "New Action",
            intent: "Describe intent...",
            evidence: [],
            mitreTechniques: [],
            source: "admin",
            confidence: "high",
            lastModifiedBy: user?.username || "admin",
            lastModifiedAt: new Date().toISOString()
        };
        setEditedFlow([...editedFlow, newNode]);
    };

    const handleSave = () => {
        console.log("[ExecutionFlowGraph] Saving flow:", editedFlow);
        // Validate before saving
        const hasInvalidNodes = editedFlow.some((node, index) => {
            if (!node.id) {
                console.error(`[ExecutionFlowGraph] Node ${index} missing id:`, node);
                return true;
            }
            if (!node.phase) {
                console.error(`[ExecutionFlowGraph] Node ${index} missing phase:`, node);
                return true;
            }
            if (!node.action) {
                console.error(`[ExecutionFlowGraph] Node ${index} missing action:`, node);
                return true;
            }
            if (!Array.isArray(node.evidence)) {
                console.error(`[ExecutionFlowGraph] Node ${index} evidence is not an array:`, node.evidence);
                return true;
            }
            return false;
        });

        if (hasInvalidNodes) {
            toast({
                title: "Validation Error",
                description: "Please ensure all nodes have required fields (phase, action)",
                variant: "destructive"
            });
            return;
        }

        updateMutation.mutate(editedFlow);
    };

    const handleCancel = () => {
        setEditedFlow(flow);
        setIsEditing(false);
    };

    if (isLoading) return <Loader2 className="h-8 w-8 animate-spin mx-auto" />;

    const displayFlow = isEditing ? editedFlow : flow;

    // Calculate progress percentage
    const progressPercentage = displayFlow.length > 0
        ? ((PHASE_ORDER.indexOf(displayFlow[displayFlow.length - 1]?.phase) + 1) / PHASE_ORDER.length) * 100
        : 0;

    if (selectedNodeForDrilldown && isDrilldownExpanded) {
        return (
            <ExecutionFlowDrilldown
                malwareId={malwareId}
                selectedNode={selectedNodeForDrilldown}
                isExpanded={isDrilldownExpanded}
                onToggleMini={() => setIsDrilldownExpanded(!isDrilldownExpanded)}
                progressPercentage={progressPercentage}
                onClose={() => {
                    setSelectedNodeForDrilldown(null);
                    setIsDrilldownExpanded(false);
                }}
                isAdmin={isAdmin}
            />
        );
    }

    // Show regular flow graph view
    return (
        <div className="space-y-6">
            {/* Header Section */}
            <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-between items-center"
            >
                <div>
                    <h3 className="text-lg font-semibold text-glow-cyan">Execution Flow Graph</h3>
                    <p className="text-sm text-gray-400">Intent-aware attack chain analysis</p>
                </div>

                {isAdmin && (
                    <div className="flex gap-2">
                        {isEditing ? (
                            <>
                                <Button variant="outline" size="sm" onClick={handleCancel}>Cancel</Button>
                                <Button variant="default" size="sm" onClick={handleSave} className="bg-cyan-500 hover:bg-cyan-600">
                                    <Save className="h-4 w-4 mr-1" /> Save Changes
                                </Button>
                            </>
                        ) : (
                            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                                <Edit2 className="h-4 w-4 mr-1" /> Edit Flow
                            </Button>
                        )}
                    </div>
                )}
            </motion.div>

            {/* Progress Timeline */}
            <motion.div
                initial={{ opacity: 0, scaleX: 0 }}
                animate={{ opacity: 1, scaleX: 1 }}
                transition={{ delay: 0.2, duration: 0.8 }}
                className="glass-card p-4 rounded-lg"
            >
                <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-cyan-400">Attack Progression</span>
                    <span className="text-xs text-gray-400">{Math.round(progressPercentage)}% Complete</span>
                </div>
                <div className="relative h-2 bg-gray-800/50 rounded-full overflow-hidden">
                    <motion.div
                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-500 via-purple-500 to-red-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPercentage}%` }}
                        transition={{ delay: 0.4, duration: 1, ease: "easeOut" }}
                        style={{
                            boxShadow: "0 0 20px rgba(0, 229, 255, 0.5)"
                        }}
                    />
                </div>
                {/* Phase Markers */}
                <div className="flex justify-between mt-2">
                    {PHASE_ORDER.map((phase, idx) => {
                        const hasPhase = displayFlow.some(node => node.phase === phase);
                        const config = PHASE_CONFIG[phase];
                        return (
                            <TooltipProvider key={phase}>
                                <Tooltip>
                                    <TooltipTrigger>
                                        <div className={`w-2 h-2 rounded-full transition-all duration-300 ${hasPhase ? config.bgColor + ' ring-2 ring-offset-1 ring-offset-black ' + config.borderColor : 'bg-gray-700'
                                            }`} />
                                    </TooltipTrigger>
                                    <TooltipContent className="text-xs">{phase}</TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        );
                    })}
                </div>
            </motion.div>

            {/* Flow Graph */}
            <div className="relative border-l-2 border-cyan-900/50 pl-8 ml-4 space-y-8">
                {displayFlow.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-gray-500 italic"
                    >
                        No execution flow data available.
                    </motion.div>
                )}

                <AnimatePresence mode="popLayout">
                    {displayFlow.map((node, index) => (
                        <ExecutionNodeCard
                            key={node.id}
                            node={node}
                            index={index}
                            isEditing={isEditing}
                            isPhaseChange={index === 0 || displayFlow[index - 1].phase !== node.phase}
                            isLastInPhase={index === displayFlow.length - 1 || displayFlow[index + 1]?.phase !== node.phase}
                            onEdit={handleEditChange}
                            onMove={moveNode}
                            onDelete={deleteNode}
                            totalNodes={displayFlow.length}
                            onClick={() => !isEditing && handleNodeClick(node)}
                        />
                    ))}
                </AnimatePresence>

                {isEditing && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                    >
                        <Button onClick={addNewNode} variant="ghost" className="w-full border-2 border-dashed border-gray-700 hover:border-cyan-500 hover:text-cyan-400">
                            <Plus className="h-4 w-4 mr-2" /> Add Step
                        </Button>
                    </motion.div>
                )}
            </div>
        </div>
    );
};

// Individual Node Card Component with animations
interface ExecutionNodeCardProps {
    node: ExecutionNode;
    index: number;
    isEditing: boolean;
    isPhaseChange: boolean;
    isLastInPhase: boolean;
    onEdit: (index: number, field: keyof ExecutionNode, value: any) => void;
    onMove: (index: number, direction: 'up' | 'down') => void;
    onDelete: (index: number) => void;
    totalNodes: number;
    onClick?: () => void;
}

const ExecutionNodeCard: React.FC<ExecutionNodeCardProps> = ({
    node,
    index,
    isEditing,
    isPhaseChange,
    isLastInPhase,
    onEdit,
    onMove,
    onDelete,
    totalNodes,
    onClick
}) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const cardRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(cardRef, { once: true, margin: "-100px" });

    const config = PHASE_CONFIG[node.phase] || PHASE_CONFIG["Initial Access"];

    return (
        <motion.div
            ref={cardRef}
            initial={{ opacity: 0, x: -50 }}
            animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -50 }}
            exit={{ opacity: 0, x: 50 }}
            transition={{
                delay: index * 0.1,
                duration: 0.5,
                type: "spring",
                stiffness: 100
            }}
            className="relative group cursor-pointer"  // ADD cursor-pointer
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onClick={onClick}  // ADD THIS
        >
            {/* Animated Connecting Line */}
            {!isLastInPhase && (
                <motion.div
                    className="absolute left-[-33px] top-12 w-0.5 h-full"
                    initial={{ scaleY: 0, opacity: 0 }}
                    animate={isInView ? { scaleY: 1, opacity: 0.5 } : { scaleY: 0, opacity: 0 }}
                    transition={{ delay: index * 0.1 + 0.3, duration: 0.5 }}
                    style={{
                        background: `linear-gradient(to bottom, ${config.glowColor}, transparent)`,
                        transformOrigin: "top"
                    }}
                />
            )}

            {/* Phase Icon Marker */}
            {isPhaseChange && (
                <motion.div
                    className={`absolute -left-[45px] top-0 flex items-center justify-center w-8 h-8 rounded-full border ${config.borderColor} ${config.bgColor}`}
                    initial={{ scale: 0, rotate: -180 }}
                    animate={isInView ? { scale: 1, rotate: 0 } : { scale: 0, rotate: -180 }}
                    transition={{ delay: index * 0.1 + 0.2, type: "spring" }}
                    style={{
                        boxShadow: isHovered ? `0 0 20px ${config.glowColor}` : `0 0 10px ${config.glowColor}40`
                    }}
                >
                    <PhaseIcon phase={node.phase} />
                </motion.div>
            )}

            {/* Node Card */}
            <motion.div
                animate={{
                    scale: isHovered && !isEditing ? 1.02 : 1,
                    boxShadow: isHovered && !isEditing
                        ? `0 0 30px ${config.glowColor}40, inset 0 0 20px ${config.glowColor}10`
                        : `0 0 10px ${config.glowColor}20`
                }}
                transition={{ duration: 0.3 }}
            >
                <Card className={`border-l-4 ${node.source === 'admin' ? 'border-l-purple-500' : config.borderColor} bg-black/40 backdrop-blur-sm border-t-0 border-r-0 border-b-0 overflow-hidden`}>
                    <CardContent className="p-4">
                        <div className="flex justify-between items-start">
                            <div className="space-y-1 flex-1">
                                {isEditing ? (
                                    <div className="space-y-2">
                                        <div className="flex gap-2">
                                            <Select value={node.phase} onValueChange={(v) => onEdit(index, "phase", v)}>
                                                <SelectTrigger className="w-[180px] h-8 text-xs">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {PHASE_ORDER.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                            <Input
                                                value={node.action}
                                                onChange={(e) => onEdit(index, "action", e.target.value)}
                                                className="h-8 font-semibold"
                                                placeholder="Action"
                                            />
                                        </div>
                                        <Input
                                            value={node.intent}
                                            onChange={(e) => onEdit(index, "intent", e.target.value)}
                                            className="h-8 text-sm"
                                            placeholder="Intent"
                                        />
                                    </div>
                                ) : (
                                    <>
                                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                                            <Badge variant="outline" className={`text-[10px] opacity-70 ${config.borderColor} ${config.color}`}>
                                                {node.phase}
                                            </Badge>
                                            {node.mitreTechniques.map(mt => (
                                                <Badge key={mt} variant="secondary" className="text-[10px] bg-red-900/20 text-red-400 border-none">
                                                    {mt}
                                                </Badge>
                                            ))}
                                        </div>
                                        <h4 className="font-bold text-white text-md">{node.action}</h4>
                                        <motion.p
                                            className="text-gray-400 text-sm"
                                            initial={{ opacity: 0.7 }}
                                            animate={{ opacity: isHovered ? 1 : 0.7 }}
                                        >
                                            Intent: <span className="text-gray-300">{node.intent}</span>
                                        </motion.p>
                                    </>
                                )}
                            </div>

                            {/* Controls */}
                            <div className="flex flex-col gap-1 items-end pl-4">
                                {node.source === "admin" && !isEditing && (
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger>
                                                <motion.div
                                                    initial={{ opacity: 0, scale: 0 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    transition={{ delay: index * 0.1 + 0.5 }}
                                                >
                                                    <Badge className="bg-purple-900/50 text-purple-300 text-[10px] border border-purple-500/30">
                                                        <Edit2 className="w-3 h-3 mr-1" />
                                                        Admin Edited
                                                    </Badge>
                                                </motion.div>
                                            </TooltipTrigger>
                                            <TooltipContent>
                                                Modified by {node.lastModifiedBy || 'Admin'}
                                                {node.lastModifiedAt && (
                                                    <div className="text-xs text-gray-400">
                                                        {new Date(node.lastModifiedAt).toLocaleString()}
                                                    </div>
                                                )}
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                )}

                                {isEditing && (
                                    <div className="flex gap-1">
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onMove(index, 'up')} disabled={index === 0}>
                                            <ArrowUp className="h-3 w-3" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onMove(index, 'down')} disabled={index === totalNodes - 1}>
                                            <ArrowDown className="h-3 w-3" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-6 w-6 text-red-400 hover:text-red-300" onClick={() => onDelete(index)}>
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                )}

                                {!isEditing && (node.evidence.length > 0 || node.intent) && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-6 text-xs mt-2"
                                        onClick={() => setIsExpanded(!isExpanded)}
                                    >
                                        {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Evidence Section - Expandable */}
                        <AnimatePresence>
                            {(isExpanded || isEditing) && (node.evidence.length > 0 || isEditing) && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: "auto", opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.3 }}
                                    className="overflow-hidden"
                                >
                                    <div className="mt-3 bg-black/20 p-2 rounded text-xs font-mono text-cyan-200/80 overflow-x-auto border border-cyan-500/20">
                                        {isEditing ? (
                                            <Textarea
                                                value={node.evidence.join("\n")}
                                                onChange={(e) => {
                                                    const evidenceArray = e.target.value.split("\n").filter(line => line.trim().length > 0);
                                                    onEdit(index, "evidence", evidenceArray);
                                                }}
                                                placeholder="Evidence lines (one per line)"
                                                className="text-xs min-h-[60px] bg-transparent border-white/10"
                                            />
                                        ) : (
                                            <motion.ul
                                                className="list-disc list-inside space-y-1"
                                                initial="hidden"
                                                animate="visible"
                                                variants={{
                                                    visible: {
                                                        transition: {
                                                            staggerChildren: 0.05
                                                        }
                                                    }
                                                }}
                                            >
                                                {node.evidence.map((ev, i) => (
                                                    <motion.li
                                                        key={i}
                                                        variants={{
                                                            hidden: { opacity: 0, x: -10 },
                                                            visible: { opacity: 1, x: 0 }
                                                        }}
                                                        className="hover:text-cyan-100 transition-colors cursor-default"
                                                    >
                                                        {ev}
                                                    </motion.li>
                                                ))}
                                            </motion.ul>
                                        )}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </CardContent>
                </Card>
            </motion.div>
        </motion.div>
    );
};
