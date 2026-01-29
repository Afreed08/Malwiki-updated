import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload } from "lucide-react";

interface AddArtifactDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onAdd: (artifact: {
        type: string;
        title: string;
        description: string;
        category: string;
        imageData?: string;
    }) => void;
}

export const AddArtifactDialog: React.FC<AddArtifactDialogProps> = ({
    isOpen,
    onClose,
    onAdd,
}) => {
    const [type, setType] = useState<string>("screenshot");
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("Forensics");
    const [imagePreview, setImagePreview] = useState<string>("");
    const [imageData, setImageData] = useState<string>("");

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

    const handleAdd = () => {
        if (!title.trim()) {
            alert("Title is required");
            return;
        }

        onAdd({
            type,
            title: title.trim(),
            description: description.trim(),
            category,
            imageData: imageData || undefined,
        });

        // Reset form
        setType("screenshot");
        setTitle("");
        setDescription("");
        setCategory("Forensics");
        setImagePreview("");
        setImageData("");
        onClose();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[550px] glass-card border-cyan-500/30 text-white overflow-y-auto max-h-[90vh]">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-cyan-400">Add New Artifact</DialogTitle>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="type" className="text-cyan-300 text-xs text-left">
                                Artifact Type
                            </Label>
                            <Select value={type} onValueChange={setType}>
                                <SelectTrigger className="bg-black/40 border-cyan-500/20 text-white h-9">
                                    <SelectValue />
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
                            <Label htmlFor="category" className="text-cyan-300 text-xs text-left">
                                Category
                            </Label>
                            <Select value={category} onValueChange={setCategory}>
                                <SelectTrigger className="bg-black/40 border-cyan-500/20 text-white h-9">
                                    <SelectValue />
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
                        <Label htmlFor="title" className="text-cyan-300 text-xs text-left">
                            Artifact Title *
                        </Label>
                        <Input
                            id="title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., Process Memory Dump"
                            className="bg-black/40 border-cyan-500/20 text-white h-9"
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="description" className="text-cyan-300 text-xs text-left">
                            Description
                        </Label>
                        <Textarea
                            id="description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Brief description of this artifact..."
                            className="bg-black/40 border-cyan-500/20 text-white min-h-[80px] text-sm"
                        />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="image" className="text-cyan-300 text-xs text-left">
                            Artifact Image (Any format supported)
                        </Label>
                        <div className="relative group/upload h-[180px] rounded-lg border-2 border-dashed border-cyan-500/20 bg-black/40 flex items-center justify-center overflow-hidden">
                            {imagePreview ? (
                                <>
                                    <img
                                        src={imagePreview}
                                        alt="Preview"
                                        className="w-full h-full object-contain"
                                    />
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            className="h-8"
                                            onClick={() => document.getElementById("artifact-image")?.click()}
                                        >
                                            Change
                                        </Button>
                                        <Button
                                            variant="destructive"
                                            size="sm"
                                            className="h-8"
                                            onClick={() => {
                                                setImagePreview("");
                                                setImageData("");
                                            }}
                                        >
                                            Remove
                                        </Button>
                                    </div>
                                </>
                            ) : (
                                <div
                                    className="flex flex-col items-center gap-2 cursor-pointer p-8 w-full h-full justify-center"
                                    onClick={() => document.getElementById("artifact-image")?.click()}
                                >
                                    <Upload className="h-8 w-8 text-cyan-500/40" />
                                    <span className="text-xs text-gray-500">Click to upload or drag image here</span>
                                </div>
                            )}
                        </div>
                        <input
                            id="artifact-image"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileChange}
                        />
                        <p className="text-[10px] text-gray-500 mt-1">
                            Supports: JPG, PNG, GIF, WebP, BMP, SVG
                        </p>
                    </div>
                </div>

                <DialogFooter className="gap-2">
                    <Button variant="ghost" onClick={onClose} className="text-gray-400 hover:text-white">
                        Cancel
                    </Button>
                    <Button onClick={handleAdd} className="bg-cyan-600 hover:bg-cyan-500 text-white" disabled={!title}>
                        Add Artifact
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
