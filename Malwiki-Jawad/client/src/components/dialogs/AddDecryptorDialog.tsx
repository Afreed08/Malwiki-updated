
// ============================================
// ADD DECRYPTOR DIALOG
// ============================================
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getAuthHeaders } from "@/lib/auth";

interface AddDecryptorDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    malwareId: string;
}

export function AddDecryptorDialog({ open, onOpenChange, malwareId }: AddDecryptorDialogProps) {
    const queryClient = useQueryClient();
    const [formData, setFormData] = useState({
        name: "",
        url: "",
        key: "",
        description: "",
    });

    const addMutation = useMutation({
        mutationFn: async (data: typeof formData) => {
            const response = await fetch(`/api/malware/${malwareId}/decryptors`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(data),
            });
            if (!response.ok) throw new Error("Failed to add decryptor");
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/malware", malwareId] });
            toast.success("Decryptor added successfully!");
            setFormData({ name: "", url: "", key: "", description: "" });
            onOpenChange(false);
        },
        onError: () => {
            toast.error("Failed to add decryptor");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name) {
            toast.error("Name is required");
            return;
        }
        addMutation.mutate(formData);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="bg-background/95 backdrop-blur-md border border-border/50">
                <DialogHeader>
                    <DialogTitle className="text-neon-cyan">Add Decryptor / Key</DialogTitle>
                    <DialogDescription>
                        Add a decryption tool or specific key for this malware family
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label>Name *</Label>
                        <Input
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g. Official Decryptor v1.2"
                            className="bg-background/50 border-border/50"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Decryption Key (Optional)</Label>
                        <Input
                            value={formData.key}
                            onChange={(e) => setFormData({ ...formData, key: e.target.value })}
                            placeholder="e.g. 0x1a2b3c4d..."
                            className="font-mono text-xs bg-background/50 border-border/50"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Tool URL (Optional)</Label>
                        <Input
                            value={formData.url}
                            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                            placeholder="https://..."
                            className="bg-background/50 border-border/50"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Description</Label>
                        <Textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Optional tool details, versions supported, etc."
                            className="bg-background/50 border-border/50 h-20"
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={addMutation.isPending} className="bg-neon-cyan text-black hover:bg-neon-cyan/90">
                            {addMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Save Decryptor
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
