
import { motion } from "framer-motion";
import { Unlock, ExternalLink, Key, Trash2, Edit2, Plus, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getAuthHeaders } from "@/lib/auth";
import type { Decryptor } from "@shared/schema";

interface DecryptorSectionProps {
    malwareId: string;
    decryptors: Decryptor[];
    isAdmin: boolean;
}

export function DecryptorSection({ malwareId, decryptors, isAdmin }: DecryptorSectionProps) {
    const queryClient = useQueryClient();

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            const response = await fetch(`/api/decryptors/${id}`, {
                method: "DELETE",
                headers: getAuthHeaders(),
            });
            if (!response.ok) throw new Error("Failed to delete decryptor");
            return true;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/malware", malwareId] });
            toast.success("Decryptor removed successfully");
        },
        onError: () => {
            toast.error("Failed to remove decryptor");
        }
    });

    if (decryptors.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center p-12 border border-dashed border-border/50 rounded-xl bg-muted/5">
                <Unlock className="w-12 h-12 text-muted-foreground/30 mb-4" />
                <h3 className="text-xl font-medium text-muted-foreground">No Decryptors Available</h3>
                <p className="text-sm text-muted-foreground/60 max-w-md text-center mt-2">
                    No publicly known decryption tools or keys are currently listed for this malware family.
                </p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {decryptors.map((decryptor, index) => (
                <motion.div
                    key={decryptor.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                >
                    <Card className="glass-card h-full border-border/50 hover:border-neon-cyan/50 transition-colors group">
                        <CardHeader className="pb-3">
                            <div className="flex justify-between items-start">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                        <Unlock className="w-5 h-5 text-neon-cyan" />
                                        <CardTitle className="text-lg font-bold">{decryptor.name}</CardTitle>
                                    </div>
                                    <CardDescription className="text-xs text-muted-foreground flex items-center gap-1">
                                        <Info className="w-3 h-3" />
                                        Decryption Resource
                                    </CardDescription>
                                </div>
                                {isAdmin && (
                                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 hover:text-destructive"
                                            onClick={() => {
                                                if (confirm("Are you sure you want to remove this decryptor?")) {
                                                    deleteMutation.mutate(decryptor.id);
                                                }
                                            }}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {decryptor.description && (
                                <p className="text-sm text-foreground/80 leading-relaxed">
                                    {decryptor.description}
                                </p>
                            )}

                            {decryptor.key && (
                                <div className="p-3 rounded bg-black/40 border border-neon-cyan/20 space-y-2">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-neon-cyan font-semibold">
                                            <Key className="w-3 h-3" />
                                            Decryption Key
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-6 text-[10px] hover:bg-neon-cyan/10"
                                            onClick={() => {
                                                navigator.clipboard.writeText(decryptor.key!);
                                                toast.success("Key copied to clipboard");
                                            }}
                                        >
                                            Copy
                                        </Button>
                                    </div>
                                    <code className="block text-xs font-mono text-neon-cyan break-all whitespace-pre-wrap">
                                        {decryptor.key}
                                    </code>
                                </div>
                            )}

                            {decryptor.url && (
                                <Button
                                    className="w-full bg-neon-cyan/10 hover:bg-neon-cyan/20 border border-neon-cyan/30 text-neon-cyan text-sm"
                                    onClick={() => window.open(decryptor.url!, '_blank')}
                                >
                                    <ExternalLink className="w-4 h-4 mr-2" />
                                    Access Tool
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                </motion.div>
            ))}
        </div>
    );
}
