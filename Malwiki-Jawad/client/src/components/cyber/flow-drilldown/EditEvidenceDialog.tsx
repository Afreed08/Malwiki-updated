import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { EvidenceItem } from "./FlowDrilldownData";

interface EditEvidenceDialogProps {
    isOpen: boolean;
    onClose: () => void;
    evidence: EvidenceItem | null;
    onSave: (id: string, updatedEvidence: EvidenceItem) => void;
    onDelete: (id: string) => void;
}

export const EditEvidenceDialog: React.FC<EditEvidenceDialogProps> = ({
    isOpen,
    onClose,
    evidence,
    onSave,
    onDelete,
}) => {
    const [type, setType] = useState<EvidenceItem["type"]>(evidence?.type || "command");
    const [value, setValue] = useState(evidence?.value || "");
    const [description, setDescription] = useState(evidence?.description || "");
    const [why, setWhy] = useState(evidence?.why || "");
    const [behavior, setBehavior] = useState(evidence?.behavior || "");
    const [securityRelevance, setSecurityRelevance] = useState(evidence?.securityRelevance || "");
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    React.useEffect(() => {
        if (evidence) {
            setType(evidence.type);
            setValue(evidence.value);
            setDescription(evidence.description);
            setWhy(evidence.why);
            setBehavior(evidence.behavior);
            setSecurityRelevance(evidence.securityRelevance);
        }
    }, [evidence]);

    const handleSave = () => {
        if (!value.trim() || !description.trim()) {
            alert("Value and description are required");
            return;
        }

        if (!evidence) return;

        onSave(evidence.id, {
            id: evidence.id,
            type,
            value: value.trim(),
            description: description.trim(),
            why: why.trim(),
            behavior: behavior.trim(),
            securityRelevance: securityRelevance.trim(),
        });
        onClose();
    };

    const handleDelete = () => {
        if (!evidence) return;
        onDelete(evidence.id);
        setShowDeleteConfirm(false);
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="glass-card border-cyan-500/30 max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="text-white">
                        Edit Evidence Item
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="type" className="text-gray-300">
                                Type
                            </Label>
                            <Select value={type} onValueChange={(val) => setType(val as EvidenceItem["type"])}>
                                <SelectTrigger className="glass-input">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="command">Command</SelectItem>
                                    <SelectItem value="filename">Filename</SelectItem>
                                    <SelectItem value="service">Service</SelectItem>
                                    <SelectItem value="registry">Registry</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="value" className="text-gray-300">
                                Value *
                            </Label>
                            <Input
                                id="value"
                                value={value}
                                onChange={(e) => setValue(e.target.value)}
                                placeholder="Evidence value"
                                className="glass-input"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description" className="text-gray-300">
                            Description *
                        </Label>
                        <Input
                            id="description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Brief description"
                            className="glass-input"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="why" className="text-gray-300">
                            Why (Tactical Explanation)
                        </Label>
                        <Textarea
                            id="why"
                            value={why}
                            onChange={(e) => setWhy(e.target.value)}
                            placeholder="Why this evidence matters tactically"
                            className="min-h-[60px] glass-input"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="behavior" className="text-gray-300">
                            Behavior
                        </Label>
                        <Textarea
                            id="behavior"
                            value={behavior}
                            onChange={(e) => setBehavior(e.target.value)}
                            placeholder="Associated behavior"
                            className="min-h-[60px] glass-input"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="securityRelevance" className="text-gray-300">
                            Security Relevance
                        </Label>
                        <Input
                            id="securityRelevance"
                            value={securityRelevance}
                            onChange={(e) => setSecurityRelevance(e.target.value)}
                            placeholder="e.g., CRITICAL - Achieves arbitrary code execution"
                            className="glass-input"
                        />
                    </div>
                </div>

                {showDeleteConfirm ? (
                    <div className="bg-red-900/20 border border-red-500/30 p-4 rounded-lg">
                        <p className="text-red-300 mb-4">
                            Are you sure you want to delete this evidence item? This action cannot be undone.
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
                            Delete Evidence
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
