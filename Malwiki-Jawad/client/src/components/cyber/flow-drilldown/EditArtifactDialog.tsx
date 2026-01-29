import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Image as ImageIcon, Upload, X } from "lucide-react";
import type { ArtifactItem } from "./FlowDrilldownData";

interface EditArtifactDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (artifactId: string, artifact: {
        type: string;
        title: string;
        description: string;
        category: string;
        imageData?: string;
    }) => void;
    artifact: ArtifactItem | null;
}

export const EditArtifactDialog: React.FC<EditArtifactDialogProps> = ({
    isOpen,
    onClose,
    onSave,
    artifact,
}) => {
    const [formData, setFormData] = useState({
        type: "screenshot",
        title: "",
        description: "",
        category: "Forensics",
    });
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageData, setImageData] = useState<string | null>(null);

    useEffect(() => {
        if (artifact) {
            setFormData({
                type: artifact.type,
                title: artifact.title,
                description: artifact.description,
                category: artifact.category,
            });
            setImagePreview(artifact.imageUrl || null);
            setImageData(null); // Reset imageData since we didn't pick a new one yet
        }
    }, [artifact]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64 = reader.result as string;
                setImagePreview(base64);
                setImageData(base64);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = () => {
        if (!artifact) return;
        if (!formData.title || !formData.description) return;

        onSave(artifact.id, {
            ...formData,
            imageData: imageData || undefined
        });
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[550px] glass-card border-cyan-500/30 text-white overflow-y-auto max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-cyan-400 flex items-center gap-2">
                        <ImageIcon className="h-5 w-5" />
                        Edit Artifact
                    </DialogTitle>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="type" className="text-cyan-300 text-xs text-left">Artifact Type</Label>
                            <Select
                                value={formData.type}
                                onValueChange={(val) => setFormData({ ...formData, type: val })}
                            >
                                <SelectTrigger className="bg-black/40 border-cyan-500/20 text-white h-9">
                                    <SelectValue placeholder="Type" />
                                </SelectTrigger>
                                <SelectContent className="bg-gray-900 border-cyan-500/30 text-white">
                                    <SelectItem value="screenshot">Screenshot</SelectItem>
                                    <SelectItem value="memory_dump">Memory Dump</SelectItem>
                                    <SelectItem value="pcap">PCAP Capture</SelectItem>
                                    <SelectItem value="file_visual">File Visualization</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="category" className="text-cyan-300 text-xs text-left">Category</Label>
                            <Select
                                value={formData.category}
                                onValueChange={(val) => setFormData({ ...formData, category: val })}
                            >
                                <SelectTrigger className="bg-black/40 border-cyan-500/20 text-white h-9">
                                    <SelectValue placeholder="Category" />
                                </SelectTrigger>
                                <SelectContent className="bg-gray-900 border-cyan-500/30 text-white">
                                    <SelectItem value="Forensics">Forensics</SelectItem>
                                    <SelectItem value="Dynamic Analysis">Dynamic Analysis</SelectItem>
                                    <SelectItem value="Static Analysis">Static Analysis</SelectItem>
                                    <SelectItem value="Network Analysis">Network Analysis</SelectItem>
                                    <SelectItem value="Threat Intel">Threat Intel</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="title" className="text-cyan-300 text-xs text-left">Artifact Title</Label>
                        <Input
                            id="title"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            placeholder="e.g., Process Memory Dump"
                            className="bg-black/40 border-cyan-500/20 text-white h-9"
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description" className="text-cyan-300 text-xs text-left">Description</Label>
                        <Textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="What does this artifact show?"
                            className="bg-black/40 border-cyan-500/20 text-white min-h-[80px] text-sm"
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label className="text-cyan-300 text-xs text-left">Artifact Image (Any format supported)</Label>
                        <div className="relative group/upload h-[180px] rounded-lg border-2 border-dashed border-cyan-500/20 bg-black/40 flex items-center justify-center overflow-hidden">
                            {imagePreview ? (
                                <>
                                    <img src={imagePreview} alt="Preview" className="w-full h-full object-contain" />
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/upload:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            className="h-8"
                                            onClick={() => document.getElementById("edit-artifact-image")?.click()}
                                        >
                                            <Upload className="h-3 w-3 mr-1" />
                                            Change
                                        </Button>
                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            className="h-8"
                                            onClick={() => {
                                                setImagePreview(null);
                                                setImageData(null);
                                            }}
                                        >
                                            <X className="h-3 w-3 mr-1" />
                                            Remove
                                        </Button>
                                    </div>
                                </>
                            ) : (
                                <div
                                    className="flex flex-col items-center gap-2 cursor-pointer p-8 w-full h-full justify-center"
                                    onClick={() => document.getElementById("edit-artifact-image")?.click()}
                                >
                                    <Upload className="h-8 w-8 text-cyan-500/40" />
                                    <span className="text-xs text-gray-500">Click to upload or drag image here</span>
                                </div>
                            )}
                        </div>
                        <input
                            id="edit-artifact-image"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileChange}
                        />
                    </div>
                </div>

                <DialogFooter className="gap-2">
                    <Button
                        variant="ghost"
                        onClick={onClose}
                        className="text-gray-400 hover:text-white"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSave}
                        className="bg-cyan-600 hover:bg-cyan-500 text-white"
                        disabled={!formData.title || !formData.description}
                    >
                        Save Changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
