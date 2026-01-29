import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import type { DeepDiveSection } from "./FlowDrilldownData";

interface EditDeepDiveDialogProps {
    isOpen: boolean;
    onClose: () => void;
    section: DeepDiveSection | null;
    sectionIndex: number;
    onSave: (index: number, updatedSection: DeepDiveSection) => void;
    onDelete: (index: number) => void;
}

export const EditDeepDiveDialog: React.FC<EditDeepDiveDialogProps> = ({
    isOpen,
    onClose,
    section,
    sectionIndex,
    onSave,
    onDelete,
}) => {
    const [title, setTitle] = useState(section?.title || "");
    const [content, setContent] = useState(section?.content || "");
    const [relatedTechniques, setRelatedTechniques] = useState<string[]>(section?.relatedTechniques || []);
    const [newTechnique, setNewTechnique] = useState("");
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    React.useEffect(() => {
        if (section) {
            setTitle(section.title);
            setContent(section.content);
            setRelatedTechniques(section.relatedTechniques || []);
        }
    }, [section]);

    const handleAddTechnique = () => {
        const technique = newTechnique.trim().toUpperCase();
        if (technique && !relatedTechniques.includes(technique)) {
            setRelatedTechniques([...relatedTechniques, technique]);
            setNewTechnique("");
        }
    };

    const handleRemoveTechnique = (technique: string) => {
        setRelatedTechniques(relatedTechniques.filter((t) => t !== technique));
    };

    const handleSave = () => {
        if (!title.trim() || !content.trim()) {
            alert("Title and content are required");
            return;
        }

        onSave(sectionIndex, {
            title: title.trim(),
            content: content.trim(),
            relatedTechniques: relatedTechniques.length > 0 ? relatedTechniques : undefined,
        });
        onClose();
    };

    const handleDelete = () => {
        onDelete(sectionIndex);
        setShowDeleteConfirm(false);
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="glass-card border-cyan-500/30 max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-white">
                        Edit Deep Dive Section
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="title" className="text-gray-300">
                            Section Title *
                        </Label>
                        <Input
                            id="title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., Attack Stage: Initial Code Execution"
                            className="glass-input"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="content" className="text-gray-300">
                            Content *
                        </Label>
                        <Textarea
                            id="content"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Detailed technical analysis..."
                            className="min-h-[200px] glass-input font-mono text-sm"
                        />
                        <p className="text-xs text-gray-500">
                            Supports multi-paragraph content with line breaks
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="techniques" className="text-gray-300">
                            Related MITRE ATT&CK Techniques
                        </Label>
                        <div className="flex gap-2">
                            <Input
                                id="techniques"
                                value={newTechnique}
                                onChange={(e) => setNewTechnique(e.target.value)}
                                onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTechnique())}
                                placeholder="e.g., T1059.001"
                                className="glass-input"
                            />
                            <Button
                                type="button"
                                onClick={handleAddTechnique}
                                className="bg-cyan-600 hover:bg-cyan-700"
                            >
                                Add
                            </Button>
                        </div>
                        {relatedTechniques.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-2">
                                {relatedTechniques.map((tech) => (
                                    <Badge
                                        key={tech}
                                        variant="outline"
                                        className="bg-red-900/20 text-red-400 border-red-500/30 pr-1"
                                    >
                                        {tech}
                                        <button
                                            onClick={() => handleRemoveTechnique(tech)}
                                            className="ml-1 hover:text-red-200"
                                        >
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {showDeleteConfirm ? (
                    <div className="bg-red-900/20 border border-red-500/30 p-4 rounded-lg">
                        <p className="text-red-300 mb-4">
                            Are you sure you want to delete this deep dive section? This action cannot be undone.
                        </p>
                        <div className="flex gap-2 justify-end">
                            <Button
                                variant="outline"
                                onClick={() => setShowDeleteConfirm(false)}
                                className="border-gray-600"
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={handleDelete}
                                className="bg-red-600 hover:bg-red-700"
                            >
                                Confirm Delete
                            </Button>
                        </div>
                    </div>
                ) : (
                    <DialogFooter className="flex justify-between">
                        <Button
                            variant="outline"
                            onClick={() => setShowDeleteConfirm(true)}
                            className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                        >
                            Delete Section
                        </Button>
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button onClick={handleSave} className="bg-cyan-600 hover:bg-cyan-700">
                                Save Changes
                            </Button>
                        </div>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
};
