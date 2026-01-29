import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { MalwareFamily } from "@shared/schema";

interface EditRawReportDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    malware: MalwareFamily;
}

export function EditRawReportDialog({ open, onOpenChange, malware }: EditRawReportDialogProps) {
    const queryClient = useQueryClient();
    const [content, setContent] = useState(malware.rawReport || "");

    useEffect(() => {
        if (open) {
            setContent(malware.rawReport || "");
        }
    }, [open, malware.rawReport]);

    const mutation = useMutation({
        mutationFn: async (newContent: string) => {
            const response = await fetch(`/api/malware/${malware.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ rawReport: newContent }),
            });

            if (!response.ok) {
                throw new Error("Failed to update raw report");
            }

            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/malware", malware.id] });
            toast.success("Raw report updated successfully");
            onOpenChange(false);
        },
        onError: () => {
            toast.error("Failed to update raw report");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        mutation.mutate(content);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Edit Raw Report</DialogTitle>
                    <DialogDescription>
                        Directly edit the raw analysis report text for {malware.name}.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-4 min-h-0">
                    <Textarea
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        className="flex-1 font-mono text-xs min-h-[400px] resize-none"
                        placeholder="Paste or type raw report content here..."
                    />

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={mutation.isPending}>
                            {mutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Save Changes
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
