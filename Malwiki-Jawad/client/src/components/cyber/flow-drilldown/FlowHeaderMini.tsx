import React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp } from "lucide-react";

interface FlowHeaderMiniProps {
    isExpanded: boolean;
    onToggle: () => void;
    progressPercentage: number;
}

export const FlowHeaderMini: React.FC<FlowHeaderMiniProps> = ({
    isExpanded,
    onToggle,
    progressPercentage
}) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="glass-card p-3 rounded-lg border border-cyan-500/20"
        >
            <div className="flex items-center justify-between gap-3">
                <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-semibold text-cyan-400">Execution Flow</h4>
                        <span className="text-xs text-gray-500">
                            {Math.round(progressPercentage)}% Complete
                        </span>
                    </div>

                    <div className="relative h-1 bg-gray-800/50 rounded-full overflow-hidden">
                        <motion.div
                            className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-500 via-purple-500 to-red-500"
                            initial={{ width: 0 }}
                            animate={{ width: `${progressPercentage}%` }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            style={{
                                boxShadow: "0 0 15px rgba(0, 229, 255, 0.5)"
                            }}
                        />
                    </div>
                </div>

                <Button
                    variant="ghost"
                    size="sm"
                    onClick={onToggle}
                    className="text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10"
                >
                    {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                    ) : (
                        <ChevronDown className="h-4 w-4" />
                    )}
                </Button>
            </div>
        </motion.div>
    );
};