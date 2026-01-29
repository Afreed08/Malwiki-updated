import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Edit2, Plus } from "lucide-react";
import type { EvidenceItem } from "./FlowDrilldownData";

interface EvidenceHighlighterProps {
    items: EvidenceItem[];
    selectedId?: string;
    onSelectItem?: (id: string) => void;
    isAdmin?: boolean;
    onEditEvidence?: (id: string) => void;
    onAddEvidence?: () => void;
}

const getColorClasses = (type: EvidenceItem["type"]) => {
    switch (type) {
        case "command":
            return "bg-cyan-500/20 text-cyan-300 border-cyan-500/40 hover:border-cyan-400/60";
        case "filename":
            return "bg-yellow-500/20 text-yellow-300 border-yellow-500/40 hover:border-yellow-400/60";
        case "service":
            return "bg-red-500/20 text-red-300 border-red-500/40 hover:border-red-400/60";
        case "registry":
            return "bg-purple-500/20 text-purple-300 border-purple-500/40 hover:border-purple-400/60";
        default:
            return "bg-gray-500/20 text-gray-300 border-gray-500/40";
    }
};

const getTypeIcon = (type: EvidenceItem["type"]) => {
    switch (type) {
        case "command":
            return "▹ CMD";
        case "filename":
            return "📄";
        case "service":
            return "⚙️";
        case "registry":
            return "🔑";
        default:
            return "•";
    }
};

export const EvidenceHighlighter: React.FC<EvidenceHighlighterProps> = ({
    items,
    selectedId,
    onSelectItem,
    isAdmin,
    onEditEvidence,
    onAddEvidence
}) => {
    return (
        <div className="space-y-4 flex flex-col h-full">
            {isAdmin && onAddEvidence && (
                <div className="flex justify-end px-0">
                    <button
                        onClick={onAddEvidence}
                        className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 transition-colors flex-shrink-0 whitespace-nowrap"
                    >
                        <Plus className="h-3 w-3" />
                        Add Evidence
                    </button>
                </div>
            )}
            {items.length === 0 ? (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                    className="flex-1 flex items-center justify-center text-gray-500 py-8"
                >
                    <div className="text-center">
                        <div className="text-2xl mb-2 opacity-30">⚠️</div>
                        <p className="text-sm">No evidence items added yet</p>
                    </div>
                </motion.div>
            ) : (
                <motion.div
                    className="flex flex-wrap gap-2"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                >
                    <AnimatePresence>
                        {items.map((item, idx) => (
                            <motion.div
                                key={item.id}
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                transition={{ delay: idx * 0.05 }}
                                className="relative group/evidence"
                            >
                                <motion.button
                                    onClick={() => onSelectItem?.(item.id)}
                                    className={`relative px-3 py-1.5 rounded-full border text-xs font-mono transition-all ${getColorClasses(item.type)
                                        } ${selectedId === item.id
                                            ? "ring-2 ring-offset-1 ring-offset-black shadow-lg shadow-current"
                                            : ""
                                        }`}
                                    whileHover={{ scale: 1.05, y: -2 }}
                                    whileTap={{ scale: 0.95 }}
                                >
                                    <span className="mr-1">{getTypeIcon(item.type)}</span>

                                    <span className="truncate max-w-[200px] inline-block">
                                        {item.value.length > 30
                                            ? `${item.value.substring(0, 27)}...`
                                            : item.value}
                                    </span>

                                    {selectedId === item.id && (
                                        <motion.div
                                            className="absolute inset-0 rounded-full border border-current opacity-0"
                                            animate={{ scale: [1, 1.3], opacity: [0.5, 0] }}
                                            transition={{
                                                duration: 1.5,
                                                repeat: Infinity,
                                                repeatType: "loop"
                                            }}
                                        />
                                    )}
                                </motion.button>

                                {isAdmin && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onEditEvidence?.(item.id);
                                        }}
                                        className="absolute -top-1 -right-1 p-1 rounded-full bg-cyan-500/80 hover:bg-cyan-500 text-white opacity-0 group-hover/evidence:opacity-100 transition-opacity shadow-lg"
                                        title="Edit evidence"
                                    >
                                        <Edit2 className="h-3 w-3" />
                                    </button>
                                )}
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </motion.div>
            )}
        </div>
    );
};