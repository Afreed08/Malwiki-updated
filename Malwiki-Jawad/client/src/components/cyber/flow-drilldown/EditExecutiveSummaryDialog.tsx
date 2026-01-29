import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ExecutiveSummaryPoint } from "./FlowDrilldownData";

interface EditExecutiveSummaryDialogProps {
    isOpen: boolean;
    onClose: () => void;
    point: ExecutiveSummaryPoint | null;
    pointIndex: number;
    onSave: (index: number, updatedPoint: ExecutiveSummaryPoint) => void;
    onDelete: (index: number) => void;
}

export const EditExecutiveSummaryDialog: React.FC<EditExecutiveSummaryDialogProps> = ({
    isOpen,
    onClose,
    point,
    pointIndex,
    onSave,
    onDelete,
}) => {
    const [action, setAction] = useState(point?.action || "");
    const [implication, setImplication] = useState(point?.implication || "");
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    React.useEffect(() => {
        if (point) {
            setAction(point.action);
            setImplication(point.implication);
        }
    }, [point]);

    const handleSave = () => {
        if (!action.trim() || !implication.trim()) {
            alert("Both action and implication are required");
            return;
        }

        onSave(pointIndex, {
            action: action.trim(),
            implication: implication.trim(),
        });
        onClose();
    };

    const handleDelete = () => {
        onDelete(pointIndex);
        setShowDeleteConfirm(false);
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="glass-card border-cyan-500/30 max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="text-white">
                        Edit Executive Summary Point
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="action" className="text-gray-300">
                            Action
                        </Label>
                        <Textarea
                            id="action"
                            value={action}
                            onChange={(e) => setAction(e.target.value)}
                            placeholder="What happens (e.g., Spawns cmd.exe with obfuscated arguments)"
                            className="min-h-[80px] glass-input"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="implication" className="text-gray-300">
                            Implication
                        </Label>
                        <Textarea
                            id="implication"
                            value={implication}
                            onChange={(e) => setImplication(e.target.value)}
                            placeholder="Security impact (e.g., Enables arbitrary command execution)"
                            className="min-h-[80px] glass-input"
                        />
                    </div>
                </div>

                {showDeleteConfirm ? (
                    <div className="bg-red-900/20 border border-red-500/30 p-4 rounded-lg">
                        <p className="text-red-300 mb-4">
                            Are you sure you want to delete this summary point? This action cannot be undone.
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
                            Delete Point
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
