import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getAuthHeaders } from "@/lib/auth";
import { BehavioralTrait } from "@shared/schema";

interface EditBehaviorDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    trait: BehavioralTrait | null;
    malwareId: string;
}

// Form data structure where arrays are mapped to strings for editing
interface FormData {
    phase: string;
    value: string;
    description: string;
    evidence: string;
    platform: string;
    detectionPriority: string;
    preconditions: string;
    relatedIOCs: string; // Comma separated string
    mitreTechniqueId: string;
    mitreTechniqueName: string;
}

export function EditBehaviorDialog({ open, onOpenChange, trait, malwareId }: EditBehaviorDialogProps) {
    const queryClient = useQueryClient();
    const [formData, setFormData] = useState<FormData>({
        phase: "",
        value: "",
        description: "",
        evidence: "",
        platform: "Windows",
        detectionPriority: "Medium",
        preconditions: "",
        relatedIOCs: "",
        mitreTechniqueId: "",
        mitreTechniqueName: ""
    });

    useEffect(() => {
        if (trait) {
            setFormData({
                phase: trait.phase || "Execution",
                value: trait.value || "",
                description: trait.description || "",
                evidence: trait.evidence || "",
                platform: trait.platform || "Windows",
                detectionPriority: trait.detectionPriority || "Medium",
                preconditions: trait.preconditions || "",
                relatedIOCs: trait.relatedIOCs ? trait.relatedIOCs.join(", ") : "",
                mitreTechniqueId: trait.mitreTechniqueId || "",
                mitreTechniqueName: trait.mitreTechniqueName || "",
            });
        }
    }, [trait, open]);

    const updateMutation = useMutation({
        mutationFn: async (data: Partial<BehavioralTrait>) => {
            if (!trait) throw new Error("No trait selected");
            const response = await fetch(`/api/behavioral-traits/${trait.id}`, {
                method: "PATCH",
                headers: {
                    ...getAuthHeaders(),
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(data),
            });
            if (!response.ok) throw new Error("Failed to update behavioral trait");
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [`/api/malware/${malwareId}`] });
            toast.success("Behavioral trait updated successfully!");
            onOpenChange(false);
        },
        onError: (error: Error) => {
            toast.error(error.message || "Failed to update behavioral trait");
        },
    });

    const deleteMutation = useMutation({
        mutationFn: async () => {
            if (!trait) throw new Error("No trait selected");
            const response = await fetch(`/api/behavioral-traits/${trait.id}`, {
                method: "DELETE",
                headers: getAuthHeaders(),
            });
            if (!response.ok) throw new Error("Failed to delete behavioral trait");
            return true;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [`/api/malware/${malwareId}`] });
            toast.success("Behavioral trait deleted successfully!");
            onOpenChange(false);
        },
        onError: (error: Error) => {
            toast.error(error.message || "Failed to delete behavioral trait");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.value || !formData.description) {
            toast.error("Value and Description are required");
            return;
        }

        // Convert string formatted fields back to appropriate types
        const submissionData: Partial<BehavioralTrait> = {
            ...formData,
            relatedIOCs: formData.relatedIOCs
                ? formData.relatedIOCs.split(",").map(s => s.trim()).filter(Boolean)
                : []
        };

        updateMutation.mutate(submissionData);
    };

    const handleChange = (field: keyof FormData, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    if (!trait) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-background/95 backdrop-blur-md border border-border/50">
                <DialogHeader>
                    <DialogTitle className="text-neon-cyan">Edit Behavioral Trait</DialogTitle>
                    <DialogDescription>
                        Modify or remove this behavioral trait.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        <div className="space-y-2">
                            <Label>Kill Chain Phase *</Label>
                            <Select
                                value={formData.phase}
                                onValueChange={(value) => handleChange("phase", value)}
                            >
                                <SelectTrigger className="bg-background/50 border-border/50">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {["Initial Access", "Execution", "Persistence", "Privilege Escalation", "Defense Evasion", "Lateral Movement", "Discovery", "Command and Control", "Impact"].map(p => (
                                        <SelectItem key={p} value={p}>{p}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Value (Command/API/Action) *</Label>
                            <Input
                                value={formData.value}
                                onChange={(e) => handleChange("value", e.target.value)}
                                placeholder="e.g. certutil -urlcache"
                                className="font-mono text-xs bg-background/50 border-border/50"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Detection Priority</Label>
                            <Select
                                value={formData.detectionPriority}
                                onValueChange={(value) => handleChange("detectionPriority", value)}
                            >
                                <SelectTrigger className="bg-background/50 border-border/50">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Low">Low</SelectItem>
                                    <SelectItem value="Medium">Medium</SelectItem>
                                    <SelectItem value="High" className="text-neon-orange">High</SelectItem>
                                    <SelectItem value="Critical" className="text-neon-red font-bold">Critical</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Description *</Label>
                        <Input
                            value={formData.description}
                            onChange={(e) => handleChange("description", e.target.value)}
                            placeholder="Brief explanation of the behavior"
                            className="bg-background/50 border-border/50"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-2">
                            <Label>Evidence (Log/Artifact/Event ID)</Label>
                            <Textarea
                                value={formData.evidence}
                                onChange={(e) => handleChange("evidence", e.target.value)}
                                placeholder="e.g. Event ID 4688, C:\Temp\file.exe"
                                className="font-mono text-xs h-20 bg-background/50 border-border/50"
                            />
                        </div>
                        <div className="space-y-2 flex flex-col gap-3">
                            <div>
                                <Label>Platform</Label>
                                <Select
                                    value={formData.platform}
                                    onValueChange={(value) => handleChange("platform", value)}
                                >
                                    <SelectTrigger className="bg-background/50 border-border/50">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Windows">Windows</SelectItem>
                                        <SelectItem value="Linux">Linux</SelectItem>
                                        <SelectItem value="macOS">macOS</SelectItem>
                                        <SelectItem value="Android">Android</SelectItem>
                                        <SelectItem value="Multi-platform">Multi-platform</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>MITRE Technique ID</Label>
                                <Input
                                    value={formData.mitreTechniqueId}
                                    onChange={(e) => handleChange("mitreTechniqueId", e.target.value)}
                                    placeholder="T1059.003"
                                    className="text-xs bg-background/50 border-border/50"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-2">
                            <Label>Preconditions</Label>
                            <Input
                                value={formData.preconditions}
                                onChange={(e) => handleChange("preconditions", e.target.value)}
                                placeholder="System state required"
                                className="text-xs bg-background/50 border-border/50"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Related IOCs</Label>
                            <Input
                                value={formData.relatedIOCs}
                                onChange={(e) => handleChange("relatedIOCs", e.target.value)}
                                placeholder="C2 domains, IP addresses (comma separated)"
                                className="text-xs bg-background/50 border-border/50"
                            />
                        </div>
                    </div>

                    <DialogFooter className="flex justify-between items-center w-full">
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={() => {
                                if (confirm("Are you sure you want to delete this trait?")) {
                                    deleteMutation.mutate();
                                }
                            }}
                            disabled={deleteMutation.isPending || updateMutation.isPending}
                        >
                            {deleteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
                            Delete Trait
                        </Button>
                        <div className="flex gap-2">
                            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={updateMutation.isPending || deleteMutation.isPending} className="bg-neon-cyan text-black hover:bg-neon-cyan/90">
                                {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                Save Changes
                            </Button>
                        </div>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
