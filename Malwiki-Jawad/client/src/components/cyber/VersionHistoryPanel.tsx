import { motion } from "framer-motion";
import { History, RotateCcw, User, Calendar, MessageSquare, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { MalwareVersion } from "@shared/schema";
import { format } from "date-fns";
import { useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

interface VersionHistoryPanelProps {
    malwareId: string;
    versions: MalwareVersion[];
    currentVersion?: number;
}

export function VersionHistoryPanel({ malwareId, versions, currentVersion }: VersionHistoryPanelProps) {
    const queryClient = useQueryClient();
    const [rollbackVersion, setRollbackVersion] = useState<MalwareVersion | null>(null);

    const rollbackMutation = useMutation({
        mutationFn: async (versionId: string) => {
            const response = await fetch(`/api/malware/${malwareId}/rollback`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ versionId }),
            });
            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || "Failed to rollback");
            }
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/malware", malwareId] });
            toast.success("Profile successfully restored to previous version");
            setRollbackVersion(null);
        },
        onError: (error: Error) => {
            toast.error(error.message);
        }
    });

    if (versions.length === 0) {
        return (
            <div className="glass-card p-8 text-center border-dashed border-white/5">
                <History className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
                <p className="text-muted-foreground italic">No version metadata found</p>
            </div>
        );
    }

    // Sort versions descending
    const sortedVersions = [...versions].sort((a, b) => (b.versionNumber || 0) - (a.versionNumber || 0));

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 mb-2 px-1">
                <History className="w-5 h-5 text-neon-cyan" />
                <h2 className="text-xl font-display font-bold text-foreground">Modification History</h2>
            </div>

            <div className="space-y-3">
                {sortedVersions.map((v) => (
                    <Card
                        key={v.id}
                        className={cn(
                            "glass-card p-4 border transition-all",
                            v.versionNumber === currentVersion ? "border-neon-cyan/50 ring-1 ring-neon-cyan/10" : "border-white/5"
                        )}
                    >
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex items-start gap-4">
                                <div className="mt-1 flex-shrink-0">
                                    <div className={cn(
                                        "w-10 h-10 rounded bg-white/5 flex items-center justify-center border",
                                        v.versionNumber === currentVersion ? "border-neon-cyan/30 text-neon-cyan" : "border-white/10 text-muted-foreground"
                                    )}>
                                        <span className="font-display font-bold text-sm">v{v.versionNumber}</span>
                                    </div>
                                </div>

                                <div className="min-w-0">
                                    <div className="flex items-center gap-3 mb-1">
                                        <h4 className="font-semibold text-foreground truncate">
                                            {v.changeDescription || "No description provided"}
                                        </h4>
                                        {v.versionNumber === currentVersion && (
                                            <Badge variant="outline" className="text-[10px] bg-neon-cyan/10 text-neon-cyan border-neon-cyan/30">
                                                Current
                                            </Badge>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                            <User className="w-3 h-3" /> {v.createdBy}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <Calendar className="w-3 h-3" /> {v.createdAt ? format(new Date(v.createdAt), "MMM d, yyyy HH:mm") : "N/A"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {v.versionNumber !== currentVersion && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setRollbackVersion(v)}
                                    className="border-neon-purple/30 text-neon-purple hover:bg-neon-purple/10 h-8 text-[11px] uppercase tracking-wider font-bold"
                                >
                                    <RotateCcw className="w-3 h-3 mr-2" />
                                    Restore This Version
                                </Button>
                            )}
                        </div>
                    </Card>
                ))}
            </div>

            {/* Rollback Confirmation */}
            <AlertDialog open={!!rollbackVersion} onOpenChange={(open) => !open && setRollbackVersion(null)}>
                <AlertDialogContent className="glass-strong border-neon-purple/30">
                    <AlertDialogHeader>
                        <div className="flex items-center gap-2 text-neon-purple mb-2">
                            <AlertTriangle className="w-5 h-5" />
                            <AlertDialogTitle>System State Rollback</AlertDialogTitle>
                        </div>
                        <AlertDialogDescription className="text-muted-foreground">
                            You are about to restore the malware profile to <strong>Version {rollbackVersion?.versionNumber}</strong>.
                            This will overwrite the current live data with the snapshot taken on {rollbackVersion?.createdAt ? format(new Date(rollbackVersion.createdAt), "PPP") : "N/A"}.
                            <br /><br />
                            <div className="p-3 bg-neon-purple/10 border border-neon-purple/20 rounded-md text-neon-purple text-xs">
                                <strong>Snapshot Description:</strong><br />
                                {rollbackVersion?.changeDescription}
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="bg-transparent border-white/10 hover:bg-white/5">Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => rollbackVersion && rollbackMutation.mutate(rollbackVersion.id)}
                            className="bg-neon-purple text-white hover:bg-neon-purple/90"
                            disabled={rollbackMutation.isPending}
                        >
                            {rollbackMutation.isPending ? "Restoring..." : "Execute Rollback"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
