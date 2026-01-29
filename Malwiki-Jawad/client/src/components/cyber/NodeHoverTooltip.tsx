import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, Zap } from "lucide-react";

export interface GraphNode {
    id: string;
    type: "center" | "ioc" | "network" | "mitre" | "behavior" | "execution";
    label: string;
    count: number;
    x: number;
    y: number;
    vx: number;
    vy: number;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    glowColor: string;
    targetTab: string;
    details?: string[];
}

interface NodeHoverTooltipProps {
    node: GraphNode | null;
    cursorX: number;
    cursorY: number;
    canvasRect: DOMRect | null;
    containerDimensions: { width: number; height: number };
}

type TooltipPosition = "top" | "bottom" | "left" | "right" | "top-left" | "top-right" | "bottom-left" | "bottom-right";

const TOOLTIP_WIDTH = 280;
const TOOLTIP_HEIGHT = 200;
const OFFSET = 16;
const HOVER_DELAY = 120;

/**
 * Determines optimal tooltip position based on viewport boundaries
 */
const calculateOptimalPosition = (
    nodeX: number,
    nodeY: number,
    cursorX: number,
    cursorY: number,
    canvasRect: DOMRect,
    containerDimensions: { width: number; height: number }
): { position: TooltipPosition; x: number; y: number } => {
    // Calculate available space in each direction
    const spaceBelowCursor = containerDimensions.height - cursorY;
    const spaceAboveCursor = cursorY;
    const spaceRightOfCursor = containerDimensions.width - cursorX;
    const spaceLeftOfCursor = cursorX;

    let position: TooltipPosition = "top";
    let x = nodeX - TOOLTIP_WIDTH / 2;
    let y = nodeY - TOOLTIP_HEIGHT - OFFSET;

    // Check if we have enough space above
    if (spaceAboveCursor < TOOLTIP_HEIGHT + OFFSET) {
        // Not enough space above, try below
        if (spaceBelowCursor >= TOOLTIP_HEIGHT + OFFSET) {
            position = "bottom";
            y = nodeY + 40 + OFFSET; // 40 is approximate node radius
        } else {
            // Not enough space above or below, anchor to middle
            y = nodeY - TOOLTIP_HEIGHT / 2;

            // Check horizontal space
            if (spaceRightOfCursor >= TOOLTIP_WIDTH + OFFSET) {
                position = "right";
                x = nodeX + 40 + OFFSET;
            } else if (spaceLeftOfCursor >= TOOLTIP_WIDTH + OFFSET) {
                position = "left";
                x = nodeX - TOOLTIP_WIDTH - 40 - OFFSET;
            }
        }
    }

    // Constrain X to viewport
    if (x < 8) {
        x = 8;
    } else if (x + TOOLTIP_WIDTH > containerDimensions.width - 8) {
        x = containerDimensions.width - TOOLTIP_WIDTH - 8;
    }

    // Constrain Y to viewport
    if (y < 8) {
        y = 8;
    } else if (y + TOOLTIP_HEIGHT > containerDimensions.height - 8) {
        y = containerDimensions.height - TOOLTIP_HEIGHT - 8;
    }

    return { position, x, y };
};

/**
 * Determines color intensity based on node type
 */
const getColorIntensity = (nodeType: string): string => {
    const intensities: Record<string, string> = {
        center: "from-cyan-500 to-cyan-600",
        ioc: "from-red-500 to-red-600",
        network: "from-purple-500 to-purple-600",
        mitre: "from-amber-500 to-amber-600",
        behavior: "from-emerald-500 to-emerald-600",
        execution: "from-blue-500 to-blue-600"
    };
    return intensities[nodeType] || "from-cyan-500 to-cyan-600";
};

/**
 * Gets abbreviated node type label
 */
const getNodeTypeLabel = (nodeType: string): string => {
    const labels: Record<string, string> = {
        center: "MALWARE",
        ioc: "INDICATOR",
        network: "NETWORK",
        mitre: "TECHNIQUE",
        behavior: "BEHAVIOR",
        execution: "EXECUTION"
    };
    return labels[nodeType] || nodeType.toUpperCase();
};

/**
 * Gets risk indicator based on node type and data
 */
const getRiskIndicator = (node: GraphNode): "critical" | "high" | "medium" | "low" => {
    if (node.type === "center") return "high";
    if (node.type === "mitre" || node.type === "behavior") return "high";
    if (node.type === "network" || node.type === "ioc") return "medium";
    return "low";
};

const riskColors: Record<"critical" | "high" | "medium" | "low", string> = {
    critical: "bg-red-500",
    high: "bg-orange-500",
    medium: "bg-yellow-500",
    low: "bg-green-500"
};

const riskPulse: Record<"critical" | "high" | "medium" | "low", number> = {
    critical: 1.5,
    high: 1.3,
    medium: 1.1,
    low: 0.8
};

export const NodeHoverTooltip: React.FC<NodeHoverTooltipProps> = ({
    node,
    cursorX,
    cursorY,
    canvasRect,
    containerDimensions
}) => {
    const [isVisible, setIsVisible] = useState(false);
    const [displayNode, setDisplayNode] = useState<GraphNode | null>(null);
    const [tooltipPos, setTooltipPos] = useState({ position: "top" as TooltipPosition, x: 0, y: 0 });
    const tooltipTimerRef = useRef<NodeJS.Timeout>();
    const prefersReducedMotion = typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Handle hover delay and position calculation
    useEffect(() => {
        if (node && !canvasRect) {
            // No canvas rect, can't calculate position
            return;
        }

        if (node) {
            // Clear existing timer
            if (tooltipTimerRef.current) {
                clearTimeout(tooltipTimerRef.current);
            }

            // Set delay before showing tooltip
            tooltipTimerRef.current = setTimeout(() => {
                if (canvasRect) {
                    const pos = calculateOptimalPosition(
                        node.x,
                        node.y,
                        cursorX,
                        cursorY,
                        canvasRect,
                        containerDimensions
                    );
                    setTooltipPos(pos);
                    setDisplayNode(node);
                    setIsVisible(true);
                }
            }, prefersReducedMotion ? 0 : HOVER_DELAY);
        } else {
            // Node disappeared, hide tooltip immediately
            if (tooltipTimerRef.current) {
                clearTimeout(tooltipTimerRef.current);
            }
            setIsVisible(false);
        }

        return () => {
            if (tooltipTimerRef.current) {
                clearTimeout(tooltipTimerRef.current);
            }
        };
    }, [node, cursorX, cursorY, canvasRect, containerDimensions, prefersReducedMotion]);

    if (!displayNode) return null;

    const nodeTypeLabel = getNodeTypeLabel(displayNode.type);
    const colorGradient = getColorIntensity(displayNode.type);
    const riskLevel = getRiskIndicator(displayNode);
    const riskColor = riskColors[riskLevel];
    const pulseScale = riskPulse[riskLevel];

    const animationVariants = {
        hidden: {
            opacity: 0,
            scale: prefersReducedMotion ? 1 : 0.96,
            y: prefersReducedMotion ? 0 : -8
        },
        visible: {
            opacity: 1,
            scale: 1,
            y: 0,
            transition: {
                duration: prefersReducedMotion ? 0 : 0.2,
                ease: [0.22, 1, 0.36, 1] // Custom cubic bezier
            }
        },
        exit: {
            opacity: 0,
            scale: prefersReducedMotion ? 1 : 0.96,
            y: prefersReducedMotion ? 0 : -8,
            transition: {
                duration: prefersReducedMotion ? 0 : 0.15
            }
        }
    };

    return (
        <AnimatePresence mode="wait">
            {isVisible && displayNode && (
                <motion.div
                    key={`tooltip-${displayNode.id}`}
                    variants={animationVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="fixed z-40 pointer-events-none"
                    style={{
                        left: `${tooltipPos.x}px`,
                        top: `${tooltipPos.y}px`,
                        width: `${TOOLTIP_WIDTH}px`
                    }}
                >
                    {/* Glassmorphism container */}
                    <div
                        className="relative rounded-xl overflow-hidden shadow-2xl"
                        style={{
                            background: "rgba(12, 18, 28, 0.85)",
                            backdropFilter: "blur(10px)",
                            border: `1px solid ${displayNode.color}66`, // 40% opacity
                            boxShadow: `
                                0 0 40px ${displayNode.color}26,
                                0 0 20px ${displayNode.color}1a,
                                inset 0 0 20px rgba(255, 255, 255, 0.05)
                            `
                        }}
                    >
                        {/* Left accent bar */}
                        <div
                            className="absolute left-0 top-0 bottom-0 w-1"
                            style={{ backgroundColor: displayNode.color }}
                        />

                        {/* Content container */}
                        <div className="p-4 pl-5 space-y-3">
                            {/* Header */}
                            <div className="space-y-1.5">
                                <p className="text-xs font-semibold tracking-widest opacity-60 select-none">
                                    {nodeTypeLabel}
                                </p>
                                <div className="flex items-start justify-between gap-2">
                                    <h3 className="text-sm font-bold text-white leading-tight flex-1 break-words">
                                        {displayNode.label}
                                    </h3>
                                    {/* Risk indicator pulse */}
                                    <motion.div
                                        animate={{ scale: [1, pulseScale, 1] }}
                                        transition={{
                                            duration: 2,
                                            repeat: Infinity,
                                            ease: "easeInOut"
                                        }}
                                        className={`flex-shrink-0 w-2 h-2 rounded-full ${riskColor}`}
                                    />
                                </div>
                            </div>

                            {/* Body - Metrics */}
                            {displayNode.details && displayNode.details.length > 0 && (
                                <div className="space-y-2 pt-1">
                                    <div className="text-xs text-gray-400 space-y-1">
                                        {displayNode.details.slice(0, 3).map((detail: string, idx: number) => (
                                            <div
                                                key={idx}
                                                className="flex items-start gap-2 group"
                                            >
                                                <span
                                                    className="w-1 h-1 rounded-full flex-shrink-0 mt-1.5 group-hover:scale-150 transition-transform"
                                                    style={{ backgroundColor: displayNode.color }}
                                                />
                                                <span className="text-xs leading-snug line-clamp-2">
                                                    {detail}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Counter badge */}
                            {displayNode.count > 0 && (
                                <div className="flex items-center gap-2 pt-1">
                                    <div
                                        className="inline-flex items-center justify-center w-5 h-5 rounded-full text-xs font-bold text-black"
                                        style={{ backgroundColor: displayNode.color }}
                                    >
                                        {displayNode.count}
                                    </div>
                                    <span className="text-xs text-gray-500">
                                        {displayNode.count === 1 ? "item" : "items"}
                                    </span>
                                </div>
                            )}

                            {/* Footer */}
                            <div className="pt-2 border-t border-white/10">
                                <div className="flex items-center gap-1 text-xs text-cyan-400 font-medium">
                                    <span>Click to expand details</span>
                                    <ChevronRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                                </div>
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};
