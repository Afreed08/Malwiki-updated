import React from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Edit2, Plus } from "lucide-react";
import type { DeepDiveSection as DeepDiveSectionType } from "./FlowDrilldownData";

interface DeepDiveSectionProps {
    sections: DeepDiveSectionType[];
    isAdmin?: boolean;
    onEditSection?: (index: number) => void;
    onAddSection?: () => void;
}

export const DeepDiveSection: React.FC<DeepDiveSectionProps> = ({ sections, isAdmin, onEditSection, onAddSection }) => {
    return (
        <motion.div
            className="space-y-4 w-full"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
        >
            <div className="flex items-center justify-between gap-3 px-0">
                <div className="flex-1">
                    <h3 className="text-xl font-bold text-white">Technical Deep Dive</h3>
                    <p className="text-sm text-gray-400 mt-1">Execution logic mapping & attack chain analysis</p>
                </div>
                {isAdmin && onAddSection && (
                    <button
                        onClick={onAddSection}
                        className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 transition-colors flex-shrink-0 whitespace-nowrap"
                    >
                        <Plus className="h-3 w-3" />
                        Add Section
                    </button>
                )}
            </div>

            {sections.length === 0 ? (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-center justify-center py-8 text-gray-500"
                >
                    <div className="text-center">
                        <div className="text-2xl mb-2 opacity-30">📖</div>
                        <p className="text-sm">No deep dive sections yet</p>
                    </div>
                </motion.div>
            ) : (
                <div className="space-y-4">
                    {sections.map((section, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.1 + 0.3, duration: 0.5 }}
                            className="group/section"
                        >
                            <Card className="glass-card border-l-4 border-l-cyan-500/40 bg-gradient-to-r from-cyan-500/5 to-transparent overflow-hidden relative">
                                <CardHeader className="pb-3 border-b border-cyan-500/10">
                                    <div className="flex items-start justify-between gap-3">
                                        <CardTitle className="text-base text-cyan-300 flex-1">{section.title}</CardTitle>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            {section.relatedTechniques && section.relatedTechniques.length > 0 && (
                                                <div className="flex gap-1 flex-wrap justify-end">
                                                    {section.relatedTechniques.map((tech) => (
                                                        <Badge
                                                            key={tech}
                                                            variant="outline"
                                                            className="text-[9px] bg-red-900/20 text-red-400 border-red-500/30"
                                                        >
                                                            {tech}
                                                        </Badge>
                                                    ))}
                                                </div>
                                            )}
                                            {isAdmin && (
                                                <button
                                                    onClick={() => onEditSection?.(idx)}
                                                    className="p-1.5 rounded hover:bg-cyan-500/20 text-cyan-400 hover:text-cyan-300 transition-colors opacity-0 group-hover/section:opacity-100"
                                                    title="Edit deep dive section"
                                                >
                                                    <Edit2 className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </CardHeader>

                                <CardContent className="pt-4">
                                    <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
                                        {section.content}
                                    </p>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </div>
            )}
        </motion.div>
    );
};