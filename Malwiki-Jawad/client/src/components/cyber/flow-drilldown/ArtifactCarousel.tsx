import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Image as ImageIcon, Edit2, Trash2, Plus } from "lucide-react";
import type { ArtifactItem } from "./FlowDrilldownData";

interface ArtifactCarouselProps {
    artifacts: ArtifactItem[];
    isAdmin?: boolean;
    onEditArtifact?: (id: string) => void;
    onDeleteArtifact?: (id: string) => void;
    onAddArtifact?: () => void;
    onImageClick?: (artifact: ArtifactItem) => void;
}

export const ArtifactCarousel: React.FC<ArtifactCarouselProps> = ({
    artifacts,
    isAdmin,
    onEditArtifact,
    onDeleteArtifact,
    onAddArtifact,
    onImageClick
}) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    if (artifacts.length === 0) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="h-full flex flex-col"
            >
                <Card className="glass-card border-l-4 border-l-purple-500/50 bg-gradient-to-br from-purple-500/5 to-transparent flex flex-col h-full">
                    <CardHeader className="pb-4 border-b border-purple-500/10">
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex-1">
                                <CardTitle className="text-lg text-white">Artifacts</CardTitle>
                                <p className="text-xs text-gray-400 mt-1">Evidence & supporting materials</p>
                            </div>
                            {isAdmin && onAddArtifact && (
                                <button
                                    onClick={onAddArtifact}
                                    className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-purple-500/20 text-purple-300 border border-purple-500/30 hover:bg-purple-500/30 transition-colors flex-shrink-0 whitespace-nowrap"
                                >
                                    <Plus className="h-3 w-3" />
                                    Add
                                </button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="flex-1 flex items-center justify-center text-gray-400 pt-4">
                        <div className="text-center">
                            <ImageIcon className="h-8 w-8 mx-auto mb-2 opacity-50" />
                            <span className="text-sm">No artifacts available</span>
                            {isAdmin && (
                                <p className="text-xs mt-2 text-gray-500">Click "Add" to get started</p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        );
    }

    const current = artifacts[currentIndex];
    const hasMultiple = artifacts.length > 1;

    const goNext = () => {
        setCurrentIndex((prev) => (prev + 1) % artifacts.length);
        setShowDeleteConfirm(false);
    };

    const goPrev = () => {
        setCurrentIndex((prev) => (prev - 1 + artifacts.length) % artifacts.length);
        setShowDeleteConfirm(false);
    };

    const handleDelete = () => {
        if (onDeleteArtifact) {
            onDeleteArtifact(current.id);
            setShowDeleteConfirm(false);
            if (currentIndex >= artifacts.length - 1 && currentIndex > 0) {
                setCurrentIndex(currentIndex - 1);
            }
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="h-full flex flex-col"
        >
            <Card className="glass-card border-l-4 border-l-purple-500/50 bg-gradient-to-br from-purple-500/5 to-transparent overflow-hidden flex flex-col h-full">
                <CardHeader className="pb-4 border-b border-purple-500/10">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex-1">
                            <CardTitle className="text-lg text-white">Artifacts</CardTitle>
                            <p className="text-xs text-gray-400 mt-1">Evidence & supporting materials</p>
                        </div>
                        {isAdmin && onAddArtifact && (
                            <button
                                onClick={onAddArtifact}
                                className="flex items-center gap-1 px-2 py-1 rounded text-xs bg-purple-500/20 text-purple-300 border border-purple-500/30 hover:bg-purple-500/30 transition-colors flex-shrink-0 whitespace-nowrap"
                            >
                                <Plus className="h-3 w-3" />
                                Add
                            </button>
                        )}
                    </div>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col justify-between pt-4">
                    <div className="flex-1 relative">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={current.id}
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ duration: 0.3 }}
                                className="relative h-64 bg-black/40 rounded-lg border border-purple-500/20 overflow-hidden group"
                            >
                                <img
                                    src={current.imageUrl || "https://via.placeholder.com/400x300?text=Artifact"}
                                    alt={current.title}
                                    className="w-full h-full object-cover cursor-pointer"
                                    onClick={() => onImageClick?.(current)}
                                />

                                <div className="absolute top-2 right-2 flex gap-2">
                                    <Badge className="bg-purple-900/80 text-purple-200 text-xs border-purple-500/30 capitalize">
                                        {current.type.replace("_", " ")}
                                    </Badge>
                                </div>

                                {isAdmin && (
                                    <div className="absolute top-2 left-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={() => onEditArtifact?.(current.id)}
                                            className="p-2 rounded-full bg-purple-500/80 hover:bg-purple-500 text-white transition-colors"
                                            title="Edit artifact"
                                        >
                                            <Edit2 className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                            onClick={() => setShowDeleteConfirm(true)}
                                            className="p-2 rounded-full bg-red-500/80 hover:bg-red-500 text-white transition-colors"
                                            title="Delete artifact"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                )}

                                {showDeleteConfirm && (
                                    <motion.div
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        className="absolute inset-0 bg-black/90 flex items-center justify-center p-4"
                                    >
                                        <div className="text-center">
                                            <p className="text-white mb-4">Delete this artifact?</p>
                                            <div className="flex gap-2 justify-center">
                                                <Button
                                                    onClick={() => setShowDeleteConfirm(false)}
                                                    variant="outline"
                                                    size="sm"
                                                >
                                                    Cancel
                                                </Button>
                                                <Button
                                                    onClick={handleDelete}
                                                    variant="destructive"
                                                    size="sm"
                                                    className="bg-red-600 hover:bg-red-700"
                                                >
                                                    Delete
                                                </Button>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}

                                <motion.div
                                    className="absolute inset-0 bg-purple-500/0 pointer-events-none"
                                    whileHover={{ backgroundColor: "rgba(168, 85, 247, 0.1)" }}
                                    transition={{ duration: 0.2 }}
                                />

                                {hasMultiple && (
                                    <>
                                        <motion.div
                                            className="absolute left-2 top-1/2 -translate-y-1/2"
                                            whileHover={{ x: -2 }}
                                            whileTap={{ scale: 0.9 }}
                                        >
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={goPrev}
                                                className="bg-black/40 hover:bg-black/60 border border-purple-500/20 h-8 w-8"
                                            >
                                                <ChevronLeft className="h-4 w-4 text-purple-300" />
                                            </Button>
                                        </motion.div>

                                        <motion.div
                                            className="absolute right-2 top-1/2 -translate-y-1/2"
                                            whileHover={{ x: 2 }}
                                            whileTap={{ scale: 0.9 }}
                                        >
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={goNext}
                                                className="bg-black/40 hover:bg-black/60 border border-purple-500/20 h-8 w-8"
                                            >
                                                <ChevronRight className="h-4 w-4 text-purple-300" />
                                            </Button>
                                        </motion.div>
                                    </>
                                )}
                            </motion.div>
                        </AnimatePresence>

                        {hasMultiple && (
                            <motion.div
                                className="flex justify-center gap-2 mt-4"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.3 }}
                            >
                                {artifacts.map((_, idx) => (
                                    <motion.button
                                        key={idx}
                                        className={`h-2 rounded-full transition-all ${idx === currentIndex
                                            ? "bg-purple-500 w-6"
                                            : "bg-purple-500/30 w-2 hover:bg-purple-500/50"
                                            }`}
                                        onClick={() => setCurrentIndex(idx)}
                                        whileHover={{ scale: 1.2 }}
                                        whileTap={{ scale: 0.9 }}
                                    />
                                ))}
                            </motion.div>
                        )}
                    </div>

                    <motion.div
                        className="mt-4 pt-4 border-t border-purple-500/20"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                    >
                        <h4 className="text-sm font-semibold text-white mb-1">{current.title}</h4>
                        <p className="text-xs text-gray-400 mb-2">{current.description}</p>
                        <Badge variant="outline" className="text-[10px] border-purple-500/30 text-purple-300">
                            {current.category}
                        </Badge>
                    </motion.div>

                    {hasMultiple && (
                        <p className="text-xs text-gray-500 mt-3 text-center">
                            {currentIndex + 1} / {artifacts.length}
                        </p>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
};
