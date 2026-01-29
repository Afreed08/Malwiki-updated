import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { EvidenceItem } from "./FlowDrilldownData";

interface AddEvidenceDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onAdd: (evidence: Omit<EvidenceItem, "id">) => void;
}

export const AddEvidenceDialog: React.FC<AddEvidenceDialogProps> = ({
    isOpen,
    onClose,
    onAdd,
}) => {
    const [formData, setFormData] = useState<Omit<EvidenceItem, "id">>({
        type: "command",
        value: "",
        description: "",
        why: "",
        behavior: "",
        securityRelevance: "",
    });

    const handleAdd = () => {
        if (!formData.value || !formData.description) return;
        onAdd(formData);
        setFormData({
            type: "command",
            value: "",
            description: "",
            why: "",
            behavior: "",
            securityRelevance: "",
        });
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px] glass-card border-cyan-500/30 text-white overflow-y-auto max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-cyan-400">Add Evidence & Indicator</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="type" className="text-cyan-300 text-xs">Type</Label>
                            <Select
                                value={formData.type}
                                onValueChange={(val: any) => setFormData({ ...formData, type: val })}
                            >
                                <SelectTrigger className="bg-black/40 border-cyan-500/20 text-white h-9">
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent className="bg-gray-900 border-cyan-500/30 text-white">
                                    <SelectItem value="command">Command</SelectItem>
                                    <SelectItem value="filename">Filename</SelectItem>
                                    <SelectItem value="service">Service</SelectItem>
                                    <SelectItem value="registry">Registry</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="value" className="text-cyan-300 text-xs">Value (Command/Path)</Label>
                            <Input
                                id="value"
                                value={formData.value}
                                onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                                placeholder="e.g., powershell.exe -enc ..."
                                className="bg-black/40 border-cyan-500/20 text-white placeholder:text-gray-500 h-9"
                            />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description" className="text-cyan-300 text-xs">Short Description</Label>
                        <Input
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Briefly describe what this is"
                            className="bg-black/40 border-cyan-500/20 text-white placeholder:text-gray-500 h-9"
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="why" className="text-cyan-300 text-xs">Why? (Technical Context)</Label>
                        <Textarea
                            id="why"
                            value={formData.why}
                            onChange={(e) => setFormData({ ...formData, why: e.target.value })}
                            placeholder="Why does the malware do this? Technical reasoning."
                            className="bg-black/40 border-cyan-500/20 text-white placeholder:text-gray-500 min-h-[60px] text-sm"
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="behavior" className="text-cyan-300 text-xs">Behavioral Meaning</Label>
                        <Input
                            id="behavior"
                            value={formData.behavior}
                            onChange={(e) => setFormData({ ...formData, behavior: e.target.value })}
                            placeholder="What attack behavior does this represent?"
                            className="bg-black/40 border-cyan-500/20 text-white placeholder:text-gray-500 h-9"
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="securityRelevance" className="text-cyan-300 text-xs">Security Relevance</Label>
                        <Input
                            id="securityRelevance"
                            value={formData.securityRelevance}
                            onChange={(e) => setFormData({ ...formData, securityRelevance: e.target.value })}
                            placeholder="Impact on security/detection"
                            className="bg-black/40 border-cyan-500/20 text-white placeholder:text-gray-500 h-9"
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
                        disabled={!formData.value || !formData.description}
                    >
                        Add Evidence
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
