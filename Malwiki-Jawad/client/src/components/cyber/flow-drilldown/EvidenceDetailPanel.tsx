import React from "react";
import { motion } from "framer-motion";
import type { EvidenceItem } from "./FlowDrilldownData";

interface EvidenceDetailPanelProps {
    item: EvidenceItem | null | undefined;
}

export const EvidenceDetailPanel: React.FC<EvidenceDetailPanelProps> = ({ item }) => {
    if (!item) {
        return (
            <div className="flex items-center justify-center p-8 bg-black/20 rounded-lg border border-white/5 h-full min-h-[200px]">
                <p className="text-gray-400 text-sm">Select an evidence item above to view details</p>
            </div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            key={item.id}
            className="space-y-4 bg-black/40 rounded-lg border border-cyan-500/20 p-6"
        >
            <div className="flex items-start justify-between">
                <div className="w-full">
                    <span className="inline-block px-2 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded text-xs text-cyan-400 mb-2 uppercase tracking-wide font-medium">
                        {item.type}
                    </span>
                    <h4 className="text-lg font-mono text-white break-all font-medium border-b border-white/5 pb-4 mb-4">
                        {item.value}
                    </h4>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-6">
                    <div>
                        <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Description</h5>
                        <p className="text-sm text-gray-300 leading-relaxed">{item.description}</p>
                    </div>
                    <div>
                        <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Why This Matters</h5>
                        <p className="text-sm text-gray-300 leading-relaxed">{item.why}</p>
                    </div>
                </div>

                <div className="space-y-6">
                    <div>
                        <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Observed Behavior</h5>
                        <p className="text-sm text-gray-300 leading-relaxed">{item.behavior}</p>
                    </div>
                    <div>
                        <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Security Relevance</h5>
                        <div className="bg-red-950/20 border border-red-500/20 rounded p-3">
                            <p className="text-sm text-red-200 leading-relaxed">
                                {item.securityRelevance}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};
