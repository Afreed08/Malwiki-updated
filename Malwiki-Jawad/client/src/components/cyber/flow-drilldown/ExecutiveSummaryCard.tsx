import React from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Edit2, Plus } from "lucide-react";
import type { ExecutiveSummaryPoint } from "./FlowDrilldownData";

interface ExecutiveSummaryCardProps {
    points: ExecutiveSummaryPoint[];
    isAdmin?: boolean;
    onEditPoint?: (index: number) => void;
    onAddPoint?: () => void;
}

export const ExecutiveSummaryCard: React.FC<ExecutiveSummaryCardProps> = ({ points, isAdmin, onEditPoint, onAddPoint }) => {
    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1,
                delayChildren: 0.2
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, x: -20 },
        visible: { opacity: 1, x: 0, transition: { duration: 0.4 } }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="h-full flex flex-col"
        >
            <Card className="glass-card border-l-4 border-l-cyan-500/50 bg-gradient-to-br from-cyan-500/5 to-transparent overflow-hidden flex flex-col h-full">
                <CardHeader className="pb-4 border-b border-cyan-500/10">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 flex-1">
                            <Shield className="h-5 w-5 text-cyan-400 flex-shrink-0" />
                            <div className="flex-1">
                                <CardTitle className="text-lg text-white">Executive Summary</CardTitle>
                                <p className="text-xs text-gray-400 mt-1">Critical attacker actions & implications</p>
                            </div>
                        </div>
                        {isAdmin && onAddPoint && (
                            <button
                                onClick={onAddPoint}
                                className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 transition-colors flex-shrink-0 whitespace-nowrap"
                            >
                                <Plus className="h-3 w-3" />
                                Add
                            </button>
                        )}
                    </div>
                </CardHeader>

                <CardContent className="space-y-3 flex-1 overflow-y-auto pt-4">
                    <motion.div
                        className="space-y-3"
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                    >
                        {points.length === 0 ? (
                            <div className="flex items-center justify-center h-32 text-gray-500">
                                <div className="text-center">
                                    <Shield className="h-8 w-8 mx-auto mb-2 opacity-30" />
                                    <p className="text-sm">No summary points yet</p>
                                </div>
                            </div>
                        ) : (
                            points.map((point, idx) => (
                                <motion.div
                                    key={idx}
                                    variants={itemVariants}
                                    className="group"
                                >
                                    <div className="flex gap-3">
                                        <div className="flex-shrink-0 mt-1">
                                            <motion.div
                                                className="w-2 h-2 rounded-full bg-gradient-to-r from-cyan-400 to-purple-400"
                                                whileHover={{ scale: 1.5 }}
                                                transition={{ type: "spring", stiffness: 300 }}
                                            />
                                        </div>

                                        <div className="flex-1 space-y-1 min-w-0">
                                            <p className="text-sm font-medium text-white leading-snug group-hover:text-cyan-300 transition-colors">
                                                {point.action}
                                            </p>

                                            <p className="text-xs text-gray-400 leading-relaxed">
                                                <span className="text-amber-400/80 font-semibold">→ </span>
                                                {point.implication}
                                            </p>
                                        </div>

                                        {isAdmin && (
                                            <button
                                                onClick={() => onEditPoint?.(idx)}
                                                className="flex-shrink-0 p-1.5 rounded hover:bg-cyan-500/20 text-cyan-400 hover:text-cyan-300 transition-colors opacity-0 group-hover:opacity-100"
                                                title="Edit summary point"
                                            >
                                                <Edit2 className="h-3.5 w-3.5" />
                                            </button>
                                        )}
                                    </div>

                                    {idx < points.length - 1 && (
                                        <div className="mt-3 h-px bg-gradient-to-r from-cyan-500/20 via-purple-500/10 to-transparent" />
                                    )}
                                </motion.div>
                            ))
                        )}
                    </motion.div>
                </CardContent>
            </Card>
        </motion.div>
    );
};