import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { DeepDiveSection } from "./FlowDrilldownData";

interface AddDeepDiveDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onAdd: (section: DeepDiveSection) => void;
}

export const AddDeepDiveDialog: React.FC<AddDeepDiveDialogProps> = ({
    isOpen,
    onClose,
    onAdd,
}) => {
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [techniques, setTechniques] = useState("");

    const handleAdd = () => {
        if (!title || !content) return;

        onAdd({
            title,
            content,
            relatedTechniques: techniques.split(",").map(t => t.trim()).filter(Boolean)
        });

        setTitle("");
        setContent("");
        setTechniques("");
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px] glass-card border-cyan-500/30 text-white overflow-y-auto max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-cyan-400">Add Deep Dive Section</DialogTitle>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="title" className="text-cyan-300">Section Title</Label>
                        <Input
                            id="title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., Attack Stage: Initial Code Execution"
                            className="bg-black/40 border-cyan-500/20 text-white placeholder:text-gray-500"
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="techniques" className="text-cyan-300">Related MITRE Techniques (comma separated)</Label>
                        <Input
                            id="techniques"
                            value={techniques}
                            onChange={(e) => setTechniques(e.target.value)}
                            placeholder="e.g., T1059.001, T1086"
                            className="bg-black/40 border-cyan-500/20 text-white placeholder:text-gray-500"
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="content" className="text-cyan-300">Technical Analysis Content</Label>
                        <Textarea
                            id="content"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Provide detailed technical analysis here..."
                            className="bg-black/40 border-cyan-500/20 text-white placeholder:text-gray-500 min-h-[250px] leading-relaxed"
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
                        disabled={!title || !content}
                    >
                        Add Section
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
