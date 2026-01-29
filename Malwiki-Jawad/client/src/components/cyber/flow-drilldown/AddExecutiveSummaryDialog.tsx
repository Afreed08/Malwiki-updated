import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ExecutiveSummaryPoint } from "./FlowDrilldownData";

interface AddExecutiveSummaryDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onAdd: (point: ExecutiveSummaryPoint) => void;
}

export const AddExecutiveSummaryDialog: React.FC<AddExecutiveSummaryDialogProps> = ({
    isOpen,
    onClose,
    onAdd,
}) => {
    const [action, setAction] = useState("");
    const [implication, setImplication] = useState("");

    const handleAdd = () => {
        if (!action || !implication) return;
        onAdd({ action, implication });
        setAction("");
        setImplication("");
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[500px] glass-card border-cyan-500/30 text-white">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-cyan-400">Add Executive Summary Point</DialogTitle>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="action" className="text-cyan-300">Action</Label>
                        <Input
                            id="action"
                            value={action}
                            onChange={(e) => setAction(e.target.value)}
                            placeholder="e.g., Spawns cmd.exe with obfuscated arguments"
                            className="bg-black/40 border-cyan-500/20 text-white placeholder:text-gray-500"
                        />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="implication" className="text-cyan-300">Implication</Label>
                        <Textarea
                            id="implication"
                            value={implication}
                            onChange={(e) => setImplication(e.target.value)}
                            placeholder="e.g., Enables arbitrary command execution with hidden intent detection"
                            className="bg-black/40 border-cyan-500/20 text-white placeholder:text-gray-500 min-h-[100px]"
                        />
                    </div>
                </div>
                <DialogFooter className="gap-2">
                    <Button
                        variant="ghost"
                        onClick={onClose}
                        className="text-gray-400 hover:text-white hover:bg-gray-800"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleAdd}
                        className="bg-cyan-600 hover:bg-cyan-500 text-white"
                        disabled={!action || !implication}
                    >
                        Add Point
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
