// EditArtifactDialog.tsx
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Artifact } from "@shared/schema";

interface EditArtifactDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    artifact: Artifact;
    malwareId: string;
}

export function EditArtifactDialog({ open, onOpenChange, artifact, malwareId }: EditArtifactDialogProps) {
    const queryClient = useQueryClient();
    const [formData, setFormData] = useState({
        type: artifact.type,
        customType: "",
        name: artifact.name,
        description: artifact.description || "",
        url: artifact.url || "",
        category: artifact.category || "Forensics",
    });

    const updateMutation = useMutation({
        mutationFn: async (data: typeof formData) => {
            const response = await fetch(`/api/artifacts/${artifact.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to update artifact");
            }
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/malware", malwareId] });
            toast.success("Artifact updated successfully!");
            onOpenChange(false);
        },
        onError: (error: Error) => {
            toast.error(error.message || "Failed to update artifact");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const finalType = formData.type === "Other" ? formData.customType : formData.type;

        if (!finalType || !formData.name) {
            toast.error("Type and name are required");
            return;
        }

        const payload = { ...formData, type: finalType };
        delete (payload as any).customType;

        updateMutation.mutate(payload);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Edit Artifact</DialogTitle>
                    <DialogDescription>
                        Update the artifact details.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Type *</Label>
                            <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="screenshot">Screenshot</SelectItem>
                                    <SelectItem value="diagram">Diagram</SelectItem>
                                    <SelectItem value="icon">Icon</SelectItem>
                                    <SelectItem value="sample">Sample</SelectItem>
                                    <SelectItem value="config">Configuration</SelectItem>
                                    <SelectItem value="memory_dump">Memory Dump</SelectItem>
                                    <SelectItem value="analysis_report">Analysis Report</SelectItem>
                                    <SelectItem value="Other">Other (Custom)</SelectItem>
                                </SelectContent>
                            </Select>
                            {formData.type === "Other" && (
                                <Input
                                    value={formData.customType}
                                    onChange={(e) => setFormData({ ...formData, customType: e.target.value })}
                                    placeholder="Enter custom type"
                                    className="mt-2"
                                />
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label>Name *</Label>
                            <Input
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="Artifact name"
                            />
                        </div>
                    </div>



                    <div className="space-y-2">
                        <Label>Category</Label>
                        <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Threat Intel">Threat Intel</SelectItem>
                                <SelectItem value="Static Analysis">Static Analysis</SelectItem>
                                <SelectItem value="Dynamic Analysis">Dynamic Analysis</SelectItem>
                                <SelectItem value="Forensics">Forensics</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Description (Optional)</Label>
                        <Textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Optional description"
                            rows={3}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={updateMutation.isPending}>
                            {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Save Changes
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
