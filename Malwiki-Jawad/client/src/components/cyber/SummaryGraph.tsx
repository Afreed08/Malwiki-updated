import React, { useRef, useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    FileCode, Network, Shield, Activity, Database,
    Hash, Globe, Terminal, AlertCircle, Info,
    ChevronRight, Maximize2, Minimize2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { NodeHoverTooltip, type GraphNode } from "./NodeHoverTooltip";
import type { MalwareFamilyWithRelations, IOC, MitreTechnique, BehavioralTrait, ExecutionNode } from "@shared/schema";

interface SummaryGraphProps {
    malware: MalwareFamilyWithRelations;
    onNavigateToTab: (tab: string) => void;
}

interface GraphLink {
    source: string;
    target: string;
}

export const SummaryGraph: React.FC<SummaryGraphProps> = ({ malware, onNavigateToTab }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
    const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
    const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
    const [canvasRect, setCanvasRect] = useState<DOMRect | null>(null);
    const animationFrameRef = useRef<number>();

    // Prepare graph data
    const { nodes, links } = useMemo(() => {
        const centerX = dimensions.width / 2;
        const centerY = dimensions.height / 2;
        const radius = Math.min(dimensions.width, dimensions.height) * 0.35;

        const graphNodes: GraphNode[] = [];
        const graphLinks: GraphLink[] = [];

        // Center node (malware)
        graphNodes.push({
            id: "center",
            type: "center",
            label: malware.name,
            count: 0,
            x: centerX,
            y: centerY,
            vx: 0,
            vy: 0,
            icon: Shield,
            color: "hsl(189 100% 50%)",
            glowColor: "rgba(0, 229, 255, 0.5)",
            targetTab: "overview",
            details: [malware.category, `Threat: ${malware.threatScore || 0}`]
        });

        // IOCs node
        const iocCount = malware.iocs?.length || 0;
        if (iocCount > 0) {
            const iocTypes = malware.iocs?.reduce((acc, ioc) => {
                acc[ioc.type] = (acc[ioc.type] || 0) + 1;
                return acc;
            }, {} as Record<string, number>);

            graphNodes.push({
                id: "iocs",
                type: "ioc",
                label: `${iocCount} IOCs`,
                count: iocCount,
                x: centerX + radius * Math.cos(0),
                y: centerY + radius * Math.sin(0),
                vx: 0,
                vy: 0,
                icon: Hash,
                color: "hsl(348 92% 48%)",
                glowColor: "rgba(239, 68, 68, 0.5)",
                targetTab: "iocs",
                details: Object.entries(iocTypes || {}).map(([type, count]) => `${count} ${type}`)
            });
            graphLinks.push({ source: "center", target: "iocs" });
        }

        // Network node
        const networkIOCs = malware.iocs?.filter(i => ["domain", "ip", "url"].includes(i.type)) || [];
        if (networkIOCs.length > 0) {
            graphNodes.push({
                id: "network",
                type: "network",
                label: `${networkIOCs.length} Network IOCs`,
                count: networkIOCs.length,
                x: centerX + radius * Math.cos(Math.PI * 0.5),
                y: centerY + radius * Math.sin(Math.PI * 0.5),
                vx: 0,
                vy: 0,
                icon: Network,
                color: "hsl(270 75% 55%)",
                glowColor: "rgba(168, 85, 247, 0.5)",
                targetTab: "network",
                details: [
                    `${networkIOCs.filter(i => i.type === "domain").length} domains`,
                    `${networkIOCs.filter(i => i.type === "ip").length} IPs`,
                    `${networkIOCs.filter(i => i.type === "url").length} URLs`
                ]
            });
            graphLinks.push({ source: "center", target: "network" });
        }

        // MITRE node
        const mitreCount = malware.mitreTechniques?.length || 0;
        if (mitreCount > 0) {
            const tactics = [...new Set(malware.mitreTechniques?.map(t => t.tactic))];
            graphNodes.push({
                id: "mitre",
                type: "mitre",
                label: `${mitreCount} MITRE Techniques`,
                count: mitreCount,
                x: centerX + radius * Math.cos(Math.PI),
                y: centerY + radius * Math.sin(Math.PI),
                vx: 0,
                vy: 0,
                icon: Activity,
                color: "hsl(45 92% 50%)",
                glowColor: "rgba(251, 191, 36, 0.5)",
                targetTab: "mitre",
                details: tactics.map(t => t || "Unknown")
            });
            graphLinks.push({ source: "center", target: "mitre" });
        }

        // Behaviors node
        const behaviorCount = malware.behavioralTraits?.length || 0;
        if (behaviorCount > 0) {
            const phases = [...new Set(malware.behavioralTraits?.map(b => b.phase))];
            graphNodes.push({
                id: "behaviors",
                type: "behavior",
                label: `${behaviorCount} Behaviors`,
                count: behaviorCount,
                x: centerX + radius * Math.cos(Math.PI * 1.5),
                y: centerY + radius * Math.sin(Math.PI * 1.5),
                vx: 0,
                vy: 0,
                icon: Terminal,
                color: "hsl(160 75% 45%)",
                glowColor: "rgba(52, 211, 153, 0.5)",
                targetTab: "behaviors",
                details: phases.slice(0, 3).map(p => p || "Unknown")
            });
            graphLinks.push({ source: "center", target: "behaviors" });
        }

        // Execution Flow node
        const executionCount = malware.executionFlow?.length || 0;
        if (executionCount > 0) {
            const phases = [...new Set(malware.executionFlow?.map(e => e.phase))];
            graphNodes.push({
                id: "execution",
                type: "execution",
                label: `${executionCount} Execution Steps`,
                count: executionCount,
                x: centerX + radius * Math.cos(Math.PI * 0.25),
                y: centerY + radius * Math.sin(Math.PI * 0.25),
                vx: 0,
                vy: 0,
                icon: Database,
                color: "hsl(210 100% 50%)",
                glowColor: "rgba(59, 130, 246, 0.5)",
                targetTab: "flow",
                details: phases.slice(0, 3)
            });
            graphLinks.push({ source: "center", target: "execution" });
        }

        return { nodes: graphNodes, links: graphLinks };
    }, [malware, dimensions]);

    // Physics simulation
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let animationNodes = [...nodes];

        const animate = () => {
            ctx.clearRect(0, 0, dimensions.width, dimensions.height);

            // Apply forces
            animationNodes.forEach((node, i) => {
                if (node.type === "center") return;

                // Attraction to ideal position
                const centerNode = animationNodes.find(n => n.type === "center")!;
                const angle = (i - 1) * (Math.PI * 2 / (animationNodes.length - 1));
                const radius = Math.min(dimensions.width, dimensions.height) * 0.35;
                const targetX = centerNode.x + radius * Math.cos(angle);
                const targetY = centerNode.y + radius * Math.sin(angle);

                const dx = targetX - node.x;
                const dy = targetY - node.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance > 1) {
                    node.vx += dx * 0.01;
                    node.vy += dy * 0.01;
                }

                // Damping
                node.vx *= 0.9;
                node.vy *= 0.9;

                // Update position
                node.x += node.vx;
                node.y += node.vy;
            });

            // Collect connected nodes for highlighting
            const connectedNodeIds = new Set<string>();
            if (hoveredNode) {
                links.forEach(link => {
                    if (link.source === hoveredNode.id) {
                        connectedNodeIds.add(link.target);
                    }
                    if (link.target === hoveredNode.id) {
                        connectedNodeIds.add(link.source);
                    }
                });
            }

            // Draw links with enhanced interactivity
            links.forEach(link => {
                const sourceNode = animationNodes.find(n => n.id === link.source);
                const targetNode = animationNodes.find(n => n.id === link.target);
                if (!sourceNode || !targetNode) return;

                // Determine if this link is connected to hovered node
                const isConnected = hoveredNode && (
                    link.source === hoveredNode.id ||
                    link.target === hoveredNode.id
                );

                // Animated gradient line
                const gradient = ctx.createLinearGradient(
                    sourceNode.x, sourceNode.y,
                    targetNode.x, targetNode.y
                );
                gradient.addColorStop(0, sourceNode.color);
                gradient.addColorStop(1, targetNode.color);

                ctx.strokeStyle = gradient;
                ctx.lineWidth = isConnected ? 3 : 2;
                ctx.globalAlpha = isConnected ? 0.6 : 0.3;
                ctx.beginPath();
                ctx.moveTo(sourceNode.x, sourceNode.y);
                ctx.lineTo(targetNode.x, targetNode.y);
                ctx.stroke();
                ctx.globalAlpha = 1;

                // Animated particle
                const time = Date.now() / 1000;
                const progress = (time % 2) / 2;
                const particleX = sourceNode.x + (targetNode.x - sourceNode.x) * progress;
                const particleY = sourceNode.y + (targetNode.y - sourceNode.y) * progress;

                ctx.fillStyle = targetNode.color;
                ctx.beginPath();
                ctx.arc(particleX, particleY, isConnected ? 4 : 3, 0, Math.PI * 2);
                ctx.fill();
            });

            // Draw nodes with enhanced focus mode
            animationNodes.forEach(node => {
                const isHovered = hoveredNode?.id === node.id;
                const isConnected = hoveredNode && connectedNodeIds.has(node.id);
                const isSelected = selectedNode?.id === node.id;
                const size = node.type === "center" ? 50 : 40;
                const scale = isHovered || isSelected ? 1.2 : 1;

                // Determine opacity for dimming effect (focus mode)
                let opacity = 1;
                if (hoveredNode && !isHovered && !isConnected) {
                    opacity = 0.4; // Dim non-connected nodes
                }

                // Glow effect - intensified on hover
                if (isHovered || isSelected) {
                    ctx.shadowBlur = 40; // Increased glow on hover
                    ctx.shadowColor = hoveredNode?.glowColor || node.glowColor;
                } else if (hoveredNode && (isConnected || isHovered)) {
                    ctx.shadowBlur = 25; // Medium glow for connected nodes
                    ctx.shadowColor = node.glowColor;
                } else {
                    ctx.shadowBlur = hoveredNode ? 5 : 10;
                    ctx.shadowColor = node.glowColor;
                }

                // Node circle
                ctx.globalAlpha = opacity;
                ctx.fillStyle = node.type === "center" ? "rgba(0, 0, 0, 0.8)" : "rgba(0, 0, 0, 0.9)";
                ctx.strokeStyle = node.color;
                ctx.lineWidth = isHovered ? 4 : 3;
                ctx.beginPath();
                ctx.arc(node.x, node.y, size * scale, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                ctx.globalAlpha = 1;

                // Reset shadow
                ctx.shadowBlur = 0;

                // Count badge
                if (node.count > 0) {
                    const badgeSize = 20;
                    const badgeX = node.x + size * scale * 0.7;
                    const badgeY = node.y - size * scale * 0.7;

                    ctx.globalAlpha = opacity;
                    ctx.fillStyle = node.color;
                    ctx.beginPath();
                    ctx.arc(badgeX, badgeY, badgeSize, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.fillStyle = "black";
                    ctx.font = "bold 12px sans-serif";
                    ctx.textAlign = "center";
                    ctx.textBaseline = "middle";
                    ctx.fillText(node.count.toString(), badgeX, badgeY);
                    ctx.globalAlpha = 1;
                }
            });

            animationFrameRef.current = requestAnimationFrame(animate);
        };

        animate();

        return () => {
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
        };
    }, [nodes, links, dimensions, hoveredNode, selectedNode]);

    // Handle resize
    useEffect(() => {
        const updateDimensions = () => {
            if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                setDimensions({
                    width: rect.width,
                    height: isFullscreen ? window.innerHeight - 100 : 600
                });
            }
        };

        updateDimensions();
        window.addEventListener("resize", updateDimensions);
        return () => window.removeEventListener("resize", updateDimensions);
    }, [isFullscreen]);

    // Handle mouse interactions
    const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const clickedNode = nodes.find(node => {
            const size = node.type === "center" ? 50 : 40;
            const dx = x - node.x;
            const dy = y - node.y;
            return Math.sqrt(dx * dx + dy * dy) < size;
        });

        if (clickedNode) {
            setSelectedNode(clickedNode);
            onNavigateToTab(clickedNode.targetTab);
        }
    };

    const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Update cursor position and canvas rect for tooltip
        setCursorPos({ x: e.clientX, y: e.clientY });
        setCanvasRect(rect);

        const hoveredNode = nodes.find(node => {
            const size = node.type === "center" ? 50 : 40;
            const dx = x - node.x;
            const dy = y - node.y;
            return Math.sqrt(dx * dx + dy * dy) < size;
        });

        setHoveredNode(hoveredNode || null);
        canvas.style.cursor = hoveredNode ? "pointer" : "default";
    };

    const handleCanvasMouseLeave = () => {
        setHoveredNode(null);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`glass-card rounded-lg overflow-hidden ${isFullscreen ? "fixed inset-4 z-50" : ""}`}
        >
            {/* Header */}
            <div className="px-6 py-4 border-b border-border/50 flex items-center justify-between bg-muted/10">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center border border-cyan-500/30">
                        <Activity className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                            Graph Summary
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger>
                                        <Info className="w-4 h-4 text-muted-foreground" />
                                    </TooltipTrigger>
                                    <TooltipContent className="max-w-xs">
                                        <p className="text-xs">Interactive visualization of malware activities and IOCs. Click on any node to navigate to detailed information.</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        </h3>
                        <p className="text-xs text-muted-foreground">Click nodes to explore details</p>
                    </div>
                </div>
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsFullscreen(!isFullscreen)}
                    className="text-muted-foreground hover:text-foreground"
                >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </Button>
            </div>

            {/* Canvas */}
            <div ref={containerRef} className="relative bg-gradient-to-br from-black via-gray-900 to-black">
                <canvas
                    ref={canvasRef}
                    width={dimensions.width}
                    height={dimensions.height}
                    onClick={handleCanvasClick}
                    onMouseMove={handleCanvasMouseMove}
                    onMouseLeave={handleCanvasMouseLeave}
                    className="w-full"
                />

                {/* Enhanced hover tooltip with viewport-aware positioning */}
                <NodeHoverTooltip
                    node={hoveredNode}
                    cursorX={cursorPos.x}
                    cursorY={cursorPos.y}
                    canvasRect={canvasRect}
                    containerDimensions={dimensions}
                />

                {/* Legend */}
                <div className="absolute bottom-4 right-4 glass-strong p-3 rounded-lg border border-border/50">
                    <h5 className="text-xs font-semibold text-foreground mb-2">Legend</h5>
                    <div className="space-y-1">
                        {nodes.filter(n => n.type !== "center").map(node => (
                            <div key={node.id} className="flex items-center gap-2 text-xs">
                                <div
                                    className="w-3 h-3 rounded-full"
                                    style={{ backgroundColor: node.color }}
                                />
                                <span className="text-muted-foreground">{node.type}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Stats Footer */}
            <div className="px-6 py-3 border-t border-border/50 bg-muted/5">
                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                    <span>Total Nodes: <strong className="text-foreground">{nodes.length}</strong></span>
                    <span>Connections: <strong className="text-foreground">{links.length}</strong></span>
                    <span>Last Updated: <strong className="text-foreground">{new Date(malware.updatedAt || Date.now()).toLocaleDateString()}</strong></span>
                </div>
            </div>
        </motion.div>
    );
};
