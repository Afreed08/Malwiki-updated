import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ExecutiveSummaryCard } from "./ExecutiveSummaryCard";
import { ArtifactCarousel } from "./ArtifactCarousel";
import { EvidenceHighlighter } from "./EvidenceHighlighter";
import { DeepDiveSection } from "./DeepDiveSection";
import { FlowHeaderMini } from "./FlowHeaderMini";
import { EditExecutiveSummaryDialog } from "./EditExecutiveSummaryDialog";
import { EditEvidenceDialog } from "./EditEvidenceDialog";
import { EditDeepDiveDialog } from "./EditDeepDiveDialog";
import { generateMockedDrilldownData } from "./FlowDrilldownData";
import type { ExecutionNode, Artifact } from "@shared/schema";
import type { ExecutiveSummaryPoint, EvidenceItem, DeepDiveSection as DeepDiveSectionType, FlowDrilldownData } from "./FlowDrilldownData";
import {
    fetchDrilldownData,
    updateSummaryPoint,
    deleteSummaryPoint,
    createSummaryPoint,
    updateEvidenceItem,
    deleteEvidenceItem,
    createEvidenceItem,
    updateDeepDiveSection,
    deleteDeepDiveSection,
    createDeepDiveSection,
    createArtifactItem,
    updateArtifactItem,
    deleteArtifactItem
} from "@/lib/drilldown-api";
import { AddExecutiveSummaryDialog } from "./AddExecutiveSummaryDialog";
import { AddEvidenceDialog } from "./AddEvidenceDialog";
import { AddDeepDiveDialog } from "./AddDeepDiveDialog";
import { AddArtifactDialog } from "./AddArtifactDialog";
import { EditArtifactDialog } from "./EditArtifactDialog";

interface ExecutionFlowDrilldownProps {
    malwareId: string;
    selectedNode: ExecutionNode;
    isExpanded: boolean;
    onClose: () => void;
    onToggleMini: () => void;
    isAdmin?: boolean;
    progressPercentage?: number;
}

export const ExecutionFlowDrilldown: React.FC<ExecutionFlowDrilldownProps> = ({
    malwareId,
    selectedNode,
    isExpanded,
    onClose,
    onToggleMini,
    isAdmin = false,
    progressPercentage = 0,
}) => {
    const [data, setData] = useState<FlowDrilldownData | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedEvidenceId, setSelectedEvidenceId] = useState<string | null>(null);
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    // Edit state
    const [editingSummaryIndex, setEditingSummaryIndex] = useState<number | null>(null);
    const [editingEvidenceId, setEditingEvidenceId] = useState<string | null>(null);
    const [editingDeepDiveIndex, setEditingDeepDiveIndex] = useState<number | null>(null);
    const [editingArtifactId, setEditingArtifactId] = useState<string | null>(null);

    // Add state
    const [isAddSummaryOpen, setIsAddSummaryOpen] = useState(false);
    const [isAddEvidenceOpen, setIsAddEvidenceOpen] = useState(false);
    const [isAddDeepDiveOpen, setIsAddDeepDiveOpen] = useState(false);
    const [isAddArtifactOpen, setIsAddArtifactOpen] = useState(false);
    const [selectedArtifactForOverlay, setSelectedArtifactForOverlay] = useState<any | null>(null);

    useEffect(() => {
        const loadData = async () => {
            if (!malwareId || !selectedNode?.id) {
                setLoading(false);
                return;
            }

            setLoading(true);
            try {
                const drilldown = await fetchDrilldownData(malwareId, selectedNode.id);
                // If no data exists yet, we generate mocked or initial data
                if (!drilldown || (!drilldown.executiveSummary && !drilldown.evidenceItems && !drilldown.deepDive)) {
                    setData(generateMockedDrilldownData(selectedNode));
                } else {
                    setData({
                        nodeId: selectedNode.id,
                        nodeName: selectedNode.action,
                        phase: selectedNode.phase,
                        executiveSummary: drilldown.executiveSummary || [],
                        evidenceItems: drilldown.evidenceItems || [],
                        deepDive: drilldown.deepDive || [],
                        artifacts: drilldown.artifacts || []
                    });
                }
            } catch (error) {
                console.error("Failed to load drilldown data:", error);
                setData(generateMockedDrilldownData(selectedNode));
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [malwareId, selectedNode.id, selectedNode.action, selectedNode.phase]);

    if (loading || !data) {
        return (
            <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500"></div>
            </div>
        );
    }

    const selectedEvidence = data.evidenceItems.find(e => e.id === selectedEvidenceId);

    // --- EXECUTIVE SUMMARY HANDLERS ---

    const handleSaveSummary = async (index: number, updatedPoint: ExecutiveSummaryPoint) => {
        if (!malwareId || !selectedNode.id) return;

        const oldSummary = [...data.executiveSummary];
        try {
            const newSummary = [...data.executiveSummary];
            newSummary[index] = updatedPoint;
            setData({ ...data, executiveSummary: newSummary });
            setHasUnsavedChanges(true);

            await updateSummaryPoint(malwareId, selectedNode.id, index, updatedPoint);
            console.log("✓ Summary point saved successfully");
        } catch (error) {
            console.error("Failed to save summary point:", error);
            setData({ ...data, executiveSummary: oldSummary });
            alert("Failed to save changes. Please try again.");
        }
    };

    const handleDeleteSummary = async (index: number) => {
        if (!malwareId || !selectedNode.id) return;

        const oldSummary = [...data.executiveSummary];
        try {
            const newSummary = data.executiveSummary.filter((_, i) => i !== index);
            setData({ ...data, executiveSummary: newSummary });

            await deleteSummaryPoint(malwareId, selectedNode.id, index);
            console.log("✓ Summary point deleted successfully");
        } catch (error) {
            console.error("Failed to delete summary point:", error);
            setData({ ...data, executiveSummary: oldSummary });
            alert("Failed to delete. Please try again.");
        }
    };

    const handleAddSummary = async (point: ExecutiveSummaryPoint) => {
        if (!malwareId || !selectedNode.id) return;

        const oldSummary = [...data.executiveSummary];
        try {
            const newSummary = [...data.executiveSummary, point];
            setData({ ...data, executiveSummary: newSummary });

            await createSummaryPoint(malwareId, selectedNode.id, point);
            console.log("✓ Summary point added successfully");
        } catch (error) {
            console.error("Failed to add summary point:", error);
            setData({ ...data, executiveSummary: oldSummary });
            alert("Failed to add point. Please try again.");
        }
    };

    // --- EVIDENCE HANDLERS ---

    const handleSaveEvidence = async (id: string, updatedEvidence: EvidenceItem) => {
        if (!malwareId || !selectedNode.id) return;

        const oldEvidence = [...data.evidenceItems];
        try {
            const newEvidence = data.evidenceItems.map(e =>
                e.id === id ? updatedEvidence : e
            );
            setData({ ...data, evidenceItems: newEvidence });

            await updateEvidenceItem(malwareId, selectedNode.id, id, updatedEvidence);
            console.log("✓ Evidence saved successfully");
        } catch (error) {
            console.error("Failed to save evidence:", error);
            setData({ ...data, evidenceItems: oldEvidence });
            alert("Failed to save changes. Please try again.");
        }
    };

    const handleDeleteEvidence = async (id: string) => {
        if (!malwareId || !selectedNode.id) return;

        const oldEvidence = [...data.evidenceItems];
        try {
            const newEvidence = data.evidenceItems.filter(e => e.id !== id);
            setData({ ...data, evidenceItems: newEvidence });

            await deleteEvidenceItem(malwareId, selectedNode.id, id);
            console.log("✓ Evidence deleted successfully");
        } catch (error) {
            console.error("Failed to delete evidence:", error);
            setData({ ...data, evidenceItems: oldEvidence });
            alert("Failed to delete. Please try again.");
        }
    };

    const handleAddEvidence = async (evidence: Omit<EvidenceItem, "id">) => {
        if (!malwareId || !selectedNode.id) return;

        const oldEvidence = [...data.evidenceItems];
        try {
            // Temporarily add with temp ID for optimistic update
            const tempId = `ev-temp-${Date.now()}`;
            const tempItem = { ...evidence, id: tempId } as EvidenceItem;
            setData({ ...data, evidenceItems: [...data.evidenceItems, tempItem] });

            const created = await createEvidenceItem(malwareId, selectedNode.id, evidence);

            // Replace temp item with real one
            setData(prev => {
                if (!prev) return null;
                return {
                    ...prev,
                    evidenceItems: prev.evidenceItems.map(e => e.id === tempId ? created : e)
                };
            });
            console.log("✓ Evidence added successfully");
        } catch (error) {
            console.error("Failed to add evidence:", error);
            setData({ ...data, evidenceItems: oldEvidence });
            alert("Failed to add evidence. Please try again.");
        }
    };

    // --- DEEP DIVE HANDLERS ---

    const handleSaveDeepDive = async (index: number, updatedSection: DeepDiveSectionType) => {
        if (!malwareId || !selectedNode.id) return;

        const oldDeepDive = [...data.deepDive];
        try {
            const newDeepDive = [...data.deepDive];
            newDeepDive[index] = updatedSection;
            setData({ ...data, deepDive: newDeepDive });

            await updateDeepDiveSection(malwareId, selectedNode.id, index, updatedSection);
            console.log("✓ Deep dive section saved successfully");
        } catch (error) {
            console.error("Failed to save deep dive section:", error);
            setData({ ...data, deepDive: oldDeepDive });
            alert("Failed to save changes. Please try again.");
        }
    };

    const handleDeleteDeepDive = async (index: number) => {
        if (!malwareId || !selectedNode.id) return;

        const oldDeepDive = [...data.deepDive];
        try {
            const newDeepDive = data.deepDive.filter((_, i) => i !== index);
            setData({ ...data, deepDive: newDeepDive });

            await deleteDeepDiveSection(malwareId, selectedNode.id, index);
            console.log("✓ Deep dive section deleted successfully");
        } catch (error) {
            console.error("Failed to delete deep dive section:", error);
            setData({ ...data, deepDive: oldDeepDive });
            alert("Failed to delete. Please try again.");
        }
    };

    const handleAddDeepDive = async (section: DeepDiveSectionType) => {
        if (!malwareId || !selectedNode.id) return;

        const oldDeepDive = [...data.deepDive];
        try {
            setData({ ...data, deepDive: [...data.deepDive, section] });

            await createDeepDiveSection(malwareId, selectedNode.id, section);
            console.log("✓ Deep dive section added successfully");
        } catch (error) {
            console.error("Failed to add deep dive section:", error);
            setData({ ...data, deepDive: oldDeepDive });
            alert("Failed to add section. Please try again.");
        }
    };

    // --- ARTIFACT HANDLERS ---

    const handleSaveArtifact = async (artifactId: string, artifact: any) => {
        if (!malwareId || !selectedNode.id) return;

        const oldArtifacts = [...data.artifacts];
        try {
            const updated = await updateArtifactItem(malwareId, selectedNode.id, artifactId, artifact);
            setData({
                ...data,
                artifacts: data.artifacts.map(a => a.id === artifactId ? updated : a)
            });
            console.log("✓ Artifact saved successfully");
        } catch (error) {
            console.error("Failed to save artifact:", error);
            setData({ ...data, artifacts: oldArtifacts });
            alert("Failed to save artifact changes. Please try again.");
        }
    };

    const handleDeleteArtifact = async (artifactId: string) => {
        if (!malwareId || !selectedNode.id) return;

        const oldArtifacts = [...data.artifacts];
        try {
            setData({
                ...data,
                artifacts: data.artifacts.filter(a => a.id !== artifactId)
            });
            await deleteArtifactItem(malwareId, selectedNode.id, artifactId);
            console.log("✓ Artifact deleted successfully");
        } catch (error) {
            console.error("Failed to delete artifact:", error);
            setData({ ...data, artifacts: oldArtifacts });
            alert("Failed to delete artifact. Please try again.");
        }
    };

    const handleAddArtifact = async (artifact: any) => {
        if (!malwareId || !selectedNode.id) return;

        const oldArtifacts = [...data.artifacts];
        try {
            const created = await createArtifactItem(malwareId, selectedNode.id, artifact);
            setData({
                ...data,
                artifacts: [...data.artifacts, created]
            });
            console.log("✓ Artifact created successfully");
        } catch (error) {
            console.error("Failed to create artifact:", error);
            setData({ ...data, artifacts: oldArtifacts });
            alert("Failed to add artifact. Please try again.");
        }
    };

    const editingSummaryPoint = editingSummaryIndex !== null ? data.executiveSummary[editingSummaryIndex] : null;
    const editingEvidence = editingEvidenceId !== null ? data.evidenceItems.find(e => e.id === editingEvidenceId) : null;
    const editingDeepDive = editingDeepDiveIndex !== null ? data.deepDive[editingDeepDiveIndex] : null;
    const editingArtifact = editingArtifactId !== null ? data.artifacts.find(a => a.id === editingArtifactId) : null;

    // --- SAVE ALL CHANGES ---
    const handleSaveAllChanges = async () => {
        if (!malwareId || !selectedNode.id || !data) return;

        setIsSaving(true);
        try {
            // Save all changes to backend
            await Promise.all([
                ...data.executiveSummary.map((point, idx) => updateSummaryPoint(malwareId, selectedNode.id, idx, point)),
                ...data.evidenceItems.map(item => updateEvidenceItem(malwareId, selectedNode.id, item.id, item)),
                ...data.deepDive.map((section, idx) => updateDeepDiveSection(malwareId, selectedNode.id, idx, section)),
                ...data.artifacts.map(artifact => updateArtifactItem(malwareId, selectedNode.id, artifact.id, artifact))
            ]);

            setHasUnsavedChanges(false);
            console.log("✓ All changes saved successfully");
        } catch (error) {
            console.error("Failed to save changes:", error);
            alert("Failed to save changes. Please try again.");
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="space-y-6 pt-2 pb-10">
            {!isExpanded && (
                <FlowHeaderMini
                    isExpanded={isExpanded}
                    onToggle={onToggleMini}
                    progressPercentage={progressPercentage}
                />
            )}

            <AnimatePresence mode="wait">
                {isExpanded && (
                    <motion.div
                        className="space-y-6"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        transition={{ duration: 0.3 }}
                    >
                        <div className="border-b border-cyan-500/20 pb-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-2xl font-bold text-white uppercase tracking-tighter">
                                        {data.nodeName} <span className="text-cyan-500 text-xs ml-2 opacity-50 tracking-widest">DRILLED DOWN</span>
                                    </h2>
                                    <p className="text-sm text-cyan-400/80 mt-1 font-mono tracking-widest">{data.phase}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    {isAdmin && hasUnsavedChanges && (
                                        <button
                                            onClick={handleSaveAllChanges}
                                            disabled={isSaving}
                                            className="px-4 py-2 text-xs bg-emerald-500/20 hover:bg-emerald-500/30 disabled:opacity-50 text-emerald-300 border border-emerald-500/40 rounded transition-all uppercase tracking-widest font-bold flex items-center gap-2"
                                        >
                                            {isSaving ? (
                                                <>
                                                    <div className="animate-spin rounded-full h-3 w-3 border-b border-emerald-300"></div>
                                                    Saving...
                                                </>
                                            ) : (
                                                <>
                                                    <span>💾</span>
                                                    Save Changes
                                                </>
                                            )}
                                        </button>
                                    )}
                                    <button
                                        onClick={onClose}
                                        className="text-gray-400 hover:text-white transition-colors h-10 w-10 flex items-center justify-center rounded-full hover:bg-white/5"
                                    >
                                        ✕
                                    </button>
                                </div>
                            </div>
                        </div>

                        <motion.div
                            className="grid grid-cols-1 lg:grid-cols-12 gap-6 auto-rows-max"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.2, duration: 0.5 }}
                        >
                            {/* Executive Summary - Left Column */}
                            <div className="lg:col-span-6">
                                <ExecutiveSummaryCard
                                    points={data.executiveSummary}
                                    isAdmin={isAdmin}
                                    onEditPoint={setEditingSummaryIndex}
                                    onAddPoint={() => setIsAddSummaryOpen(true)}
                                />
                            </div>

                            {/* Binary Artifacts - Right Column */}
                            <div className="lg:col-span-6">
                                <ArtifactCarousel
                                    artifacts={data.artifacts}
                                    isAdmin={isAdmin}
                                    onEditArtifact={(id) => setEditingArtifactId(id)}
                                    onDeleteArtifact={handleDeleteArtifact}
                                    onAddArtifact={() => setIsAddArtifactOpen(true)}
                                    onImageClick={(artifact) => setSelectedArtifactForOverlay(artifact)}
                                />
                            </div>
                        </motion.div>

                        <motion.div
                            className="space-y-8 w-full"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3, duration: 0.5 }}
                        >
                            {/* Evidence Section - Full Width */}
                            <div className="border-t border-cyan-500/20 pt-8">
                                <div className="flex items-center gap-3 mb-6">
                                    <h3 className="text-xl font-bold text-white flex items-center gap-3 flex-1">
                                        <div className="w-2 h-6 bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)] flex-shrink-0"></div>
                                        <span>Highlighted Evidence & Indicators</span>
                                    </h3>
                                </div>

                                {/* Evidence Selector Pills Row */}
                                <EvidenceHighlighter
                                    items={data.evidenceItems}
                                    selectedId={selectedEvidenceId}
                                    onSelectItem={setSelectedEvidenceId}
                                    isAdmin={isAdmin}
                                    onEditEvidence={setEditingEvidenceId}
                                    onAddEvidence={() => setIsAddEvidenceOpen(true)}
                                />

                                {/* Selected Evidence Details Panel - Full Width */}
                                {selectedEvidence && (
                                    <div className="w-full mt-6 p-6 rounded-lg border border-cyan-500/20 bg-cyan-500/5 min-h-[260px]">
                                        {/* Command - Full Width */}
                                        <div className="mb-6">
                                            <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest mb-2">Command</div>
                                            <div className="bg-black/40 border border-cyan-500/10 rounded p-3 font-mono text-sm text-gray-300 whitespace-pre-wrap break-words overflow-x-auto">
                                                {selectedEvidence.value || ""}
                                            </div>
                                        </div>

                                        {/* Details Grid - 65% / 35% */}
                                        <div className="grid gap-6" style={{ gridTemplateColumns: '65% 35%' }}>
                                            {/* Left Column */}
                                            <div className="space-y-6">
                                                {/* Description */}
                                                <div>
                                                    <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest mb-2">Description</div>
                                                    <p className="text-sm text-gray-300 leading-relaxed">
                                                        {selectedEvidence.description || "No description available"}
                                                    </p>
                                                </div>

                                                {/* Why This Matters */}
                                                <div>
                                                    <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest mb-2">Why This Matters</div>
                                                    <p className="text-sm text-gray-300 leading-relaxed">
                                                        {selectedEvidence.why || "No tactical data available"}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Right Column */}
                                            <div className="space-y-6">
                                                {/* Observed Behavior */}
                                                <div>
                                                    <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest mb-2">Observed Behavior</div>
                                                    <p className="text-sm text-gray-300 leading-relaxed">
                                                        {selectedEvidence.behavior || "No behavior data available"}
                                                    </p>
                                                </div>

                                                {/* Security Relevance */}
                                                <div>
                                                    <div className="text-xs font-mono text-cyan-400 uppercase tracking-widest mb-2">Security Relevance</div>
                                                    <p className="text-sm text-gray-300">
                                                        {selectedEvidence.securityRelevance || "No relevance data available"}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Deep Dive Section - Full Width */}
                            <div className="border-t border-cyan-500/20 pt-8">
                                <DeepDiveSection
                                    sections={data.deepDive}
                                    isAdmin={isAdmin}
                                    onEditSection={setEditingDeepDiveIndex}
                                    onAddSection={() => setIsAddDeepDiveOpen(true)}
                                />
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Dialogs */}
            {isAdmin && (
                <>
                    {/* Add Dialogs */}
                    <AddExecutiveSummaryDialog
                        isOpen={isAddSummaryOpen}
                        onClose={() => setIsAddSummaryOpen(false)}
                        onAdd={handleAddSummary}
                    />
                    <AddEvidenceDialog
                        isOpen={isAddEvidenceOpen}
                        onClose={() => setIsAddEvidenceOpen(false)}
                        onAdd={handleAddEvidence}
                    />
                    <AddDeepDiveDialog
                        isOpen={isAddDeepDiveOpen}
                        onClose={() => setIsAddDeepDiveOpen(false)}
                        onAdd={handleAddDeepDive}
                    />
                    <AddArtifactDialog
                        isOpen={isAddArtifactOpen}
                        onClose={() => setIsAddArtifactOpen(false)}
                        onAdd={handleAddArtifact}
                    />

                    {/* Edit Dialogs */}
                    <EditExecutiveSummaryDialog
                        isOpen={editingSummaryIndex !== null}
                        onClose={() => setEditingSummaryIndex(null)}
                        point={editingSummaryPoint}
                        pointIndex={editingSummaryIndex ?? 0}
                        onSave={handleSaveSummary}
                        onDelete={handleDeleteSummary}
                    />

                    <EditEvidenceDialog
                        isOpen={editingEvidenceId !== null}
                        onClose={() => setEditingEvidenceId(null)}
                        evidence={editingEvidence}
                        onSave={handleSaveEvidence}
                        onDelete={handleDeleteEvidence}
                    />

                    <EditDeepDiveDialog
                        isOpen={editingDeepDiveIndex !== null}
                        onClose={() => setEditingDeepDiveIndex(null)}
                        section={editingDeepDive}
                        sectionIndex={editingDeepDiveIndex ?? 0}
                        onSave={handleSaveDeepDive}
                        onDelete={handleDeleteDeepDive}
                    />

                    <EditArtifactDialog
                        isOpen={editingArtifactId !== null}
                        onClose={() => setEditingArtifactId(null)}
                        artifact={editingArtifact}
                        onSave={handleSaveArtifact}
                    />
                </>
            )}
            {/* Artifact Image Overlay */}
            <AnimatePresence>
                {selectedArtifactForOverlay && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
                        onClick={() => setSelectedArtifactForOverlay(null)}
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="relative max-w-5xl w-full max-h-[90vh] flex flex-col items-center"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                onClick={() => setSelectedArtifactForOverlay(null)}
                                className="absolute -top-12 right-0 p-2 text-white/70 hover:text-white transition-colors"
                            >
                                <span className="text-xl font-mono">CLOSE [X]</span>
                            </button>

                            <img
                                src={selectedArtifactForOverlay.imageUrl || "https://via.placeholder.com/800x600?text=Artifact"}
                                alt={selectedArtifactForOverlay.title}
                                className="w-full h-auto max-h-[70vh] object-contain border border-white/10 rounded shadow-2xl shadow-cyan-500/20"
                            />

                            <div className="mt-6 text-center space-y-2 max-w-2xl px-4">
                                <h3 className="text-2xl font-bold text-white tracking-widest uppercase">
                                    {selectedArtifactForOverlay.title}
                                </h3>
                                <p className="text-cyan-400 font-mono text-sm">
                                    {selectedArtifactForOverlay.category} • {selectedArtifactForOverlay.type.replace("_", " ")}
                                </p>
                                <p className="text-gray-400 text-base leading-relaxed">
                                    {selectedArtifactForOverlay.description}
                                </p>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
