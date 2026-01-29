import { motion } from "framer-motion";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { MitreTechnique } from "@shared/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

interface MitreMatrixProps {
  techniques: MitreTechnique[];
  malwareId?: string;
  onDelete?: (techniqueId: string) => void;
  isAdmin?: boolean;
}

const TACTICS = [
  "Initial Access",
  "Execution",
  "Persistence",
  "Privilege Escalation",
  "Defense Evasion",
  "Credential Access",
  "Discovery",
  "Lateral Movement",
  "Collection",
  "Command and Control",
  "Exfiltration",
  "Impact"
];

export function MitreMatrix({ techniques, malwareId, onDelete, isAdmin }: MitreMatrixProps) {
  const techniquesByTactic = TACTICS.reduce((acc, tactic) => {
    acc[tactic] = techniques.filter(t =>
      t.tactic.toLowerCase() === tactic.toLowerCase()
    );
    return acc;
  }, {} as Record<string, MitreTechnique[]>);

  if (!techniques || techniques.length === 0) {
    return (
      <div className="glass-card rounded-md p-8 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-md bg-muted/50 flex items-center justify-center">
          <svg className="w-8 h-8 text-muted-foreground/50" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
        </div>
        <p className="text-muted-foreground">No MITRE ATT&CK techniques mapped</p>
      </div>
    );
  }

  return (
    <div className="glass-card rounded-md overflow-hidden">
      <div className="p-4 border-b border-border/50">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <svg className="w-5 h-5 text-neon-red" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
          MITRE ATT&CK Matrix
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          {techniques.length} technique{techniques.length !== 1 ? "s" : ""} identified
        </p>
      </div>

      <div className="p-4 overflow-x-auto scrollbar-cyber">
        <div className="grid grid-cols-12 gap-2 min-w-[1200px]">
          {TACTICS.map((tactic, index) => (
            <motion.div
              key={tactic}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: index * 0.05 }}
              className="flex flex-col"
            >
              <div className={cn(
                "p-2 rounded-t-md text-center text-xs font-medium border-b-2",
                techniquesByTactic[tactic].length > 0
                  ? "bg-neon-red/10 border-neon-red text-neon-red"
                  : "bg-muted/30 border-muted-foreground/20 text-muted-foreground"
              )}>
                {tactic}
              </div>

              <div className="flex-1 bg-muted/10 rounded-b-md p-1 space-y-1 min-h-[100px]">
                {techniquesByTactic[tactic].map((technique, techIndex) => (
                  <TechniqueCard
                    key={technique.id}
                    technique={technique}
                    index={index}
                    techIndex={techIndex}
                    malwareId={malwareId}
                    onDelete={onDelete}
                    isAdmin={isAdmin}
                  />
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface TechniqueCardProps {
  technique: MitreTechnique;
  index: number;
  techIndex: number;
  malwareId?: string;
  onDelete?: (techniqueId: string) => void;
  isAdmin?: boolean;
}

function TechniqueCard({
  technique,
  index,
  techIndex,
  malwareId,
  onDelete,
  isAdmin
}: TechniqueCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: async (techniqueId: string) => {
      const response = await fetch(`/api/mitre/${techniqueId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to delete MITRE technique');
      }
    },
    onSuccess: () => {
      if (malwareId) {
        queryClient.invalidateQueries({ queryKey: [`/api/malware/${malwareId}`] });
      }
      if (onDelete) {
        onDelete(technique.id);
      }
    },
  });

  const handleDeleteConfirm = async () => {
    setShowDeleteDialog(false);
    setIsDeleting(true);
    try {
      await deleteMutation.mutateAsync(technique.id);
    } catch (error) {
      console.error('Failed to delete technique:', error);
      alert('Failed to delete technique. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, delay: (index * 0.05) + (techIndex * 0.02) }}
        className="group relative"
      >
        <div className={cn(
          "p-1.5 rounded-sm text-xs cursor-default transition-all",
          "bg-neon-red/20 border border-neon-red/30 text-neon-red",
          "hover:bg-neon-red/30 hover:border-neon-red/50"
        )}>
          <div className="flex items-center justify-between gap-1">
            <div className="flex-1 min-w-0">
              <div className="font-mono text-[10px] opacity-70">{technique.techniqueId}</div>
              <div className="truncate" title={technique.techniqueName}>
                {technique.techniqueName}
              </div>
            </div>
            {isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 opacity-0 group-hover:opacity-100 hover:bg-neon-red/20 hover:text-neon-red transition-opacity"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowDeleteDialog(true);
                }}
                disabled={isDeleting}
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            )}
          </div>
        </div>

        <div className="absolute z-20 left-full ml-2 top-0 w-48 p-2 rounded-md bg-popover border border-popover-border shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all pointer-events-none">
          <div className="text-xs font-semibold text-foreground">{technique.techniqueName}</div>
          <div className="text-[10px] font-mono text-neon-cyan">{technique.techniqueId}</div>
          {technique.description && (
            <div className="text-xs text-muted-foreground mt-1">{technique.description}</div>
          )}
        </div>
      </motion.div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete MITRE Technique?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this technique?
              <div className="mt-3 p-3 rounded-md bg-muted/50 border border-border">
                <div className="font-mono text-sm text-neon-cyan mb-1">{technique.techniqueId}</div>
                <div className="text-sm font-medium text-foreground">{technique.techniqueName}</div>
                <div className="text-xs text-muted-foreground mt-1">Tactic: {technique.tactic}</div>
                {technique.description && (
                  <div className="text-xs text-muted-foreground mt-2">{technique.description}</div>
                )}
              </div>
              <div className="mt-3 text-sm text-destructive">
                This action cannot be undone.
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

interface TechniqueListProps {
  techniques: MitreTechnique[];
  malwareId?: string;
  onDelete?: (techniqueId: string) => void;
  isAdmin?: boolean;
}

export function TechniqueList({ techniques, malwareId, onDelete, isAdmin }: TechniqueListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingTechnique, setEditingTechnique] = useState<MitreTechnique | null>(null);
  const [description, setDescription] = useState("");
  const [selectedTechnique, setSelectedTechnique] = useState<MitreTechnique | null>(null);
  const queryClient = useQueryClient();

  const handleEditClick = (technique: MitreTechnique) => {
    setEditingTechnique(technique);
    setDescription(technique.description || "");
    setIsSheetOpen(true);
  };

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string, description: string }) => {
      const response = await fetch(`/api/mitre/${data.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: data.description }),
      });

      if (!response.ok) {
        throw new Error('Failed to update technique');
      }
      return response.json();
    },
    onSuccess: () => {
      if (malwareId) {
        queryClient.invalidateQueries({ queryKey: [`/api/malware/${malwareId}`] });
      }
      setIsSheetOpen(false);
      setEditingTechnique(null);
    },
  });

  const handleSaveDescription = () => {
    if (editingTechnique) {
      updateMutation.mutate({ id: editingTechnique.id, description });
    }
  };

  const deleteMutation = useMutation({
    mutationFn: async (techniqueId: string) => {
      const response = await fetch(`/api/mitre/${techniqueId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to delete MITRE technique');
      }
    },
    onSuccess: () => {
      if (malwareId) {
        queryClient.invalidateQueries({ queryKey: [`/api/malware/${malwareId}`] });
      }
      setDeletingId(null);
    },
  });

  const handleDeleteClick = (technique: MitreTechnique) => {
    setSelectedTechnique(technique);
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedTechnique) return;

    setShowDeleteDialog(false);
    setDeletingId(selectedTechnique.id);
    try {
      await deleteMutation.mutateAsync(selectedTechnique.id);
      if (onDelete) {
        onDelete(selectedTechnique.id);
      }
    } catch (error) {
      console.error('Failed to delete technique:', error);
      alert('Failed to delete technique. Please try again.');
      setDeletingId(null);
    }
  };

  if (!techniques || techniques.length === 0) {
    return null;
  }

  return (
    <>
      <div className="space-y-2">
        {techniques.map((technique, index) => (
          <motion.div
            key={technique.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: index * 0.05 }}
            className="glass-card rounded-md p-3 flex items-start gap-3 hover:border-neon-red/30 transition-colors group cursor-pointer"
            onClick={() => handleEditClick(technique)}
            data-testid={`technique-${technique.techniqueId}`}
          >
            <div className="flex-shrink-0 px-2 py-1 rounded-sm bg-neon-red/10 border border-neon-red/30">
              <span className="font-mono text-xs text-neon-red">{technique.techniqueId}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm text-foreground">{technique.techniqueName}</div>
              <div className="text-xs text-neon-purple mt-0.5">{technique.tactic}</div>
              {technique.description && (
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{technique.description}</p>
              )}
            </div>
            {isAdmin && (
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-neon-cyan hover:text-neon-cyan/80 hover:bg-neon-cyan/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleEditClick(technique);
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 hover:text-neon-red hover:bg-neon-red/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteClick(technique);
                  }}
                  disabled={deletingId === technique.id}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            )}
            {!isAdmin && (
              <div className="flex gap-1 opacity-0">
                {/* Placeholder to maintain spacing if needed, or simply empty */}
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete MITRE Technique?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this technique?
              {selectedTechnique && (
                <div className="mt-3 p-3 rounded-md bg-muted/50 border border-border">
                  <div className="font-mono text-sm text-neon-cyan mb-1">{selectedTechnique.techniqueId}</div>
                  <div className="text-sm font-medium text-foreground">{selectedTechnique.techniqueName}</div>
                  <div className="text-xs text-muted-foreground mt-1">Tactic: {selectedTechnique.tactic}</div>
                  {selectedTechnique.description && (
                    <div className="text-xs text-muted-foreground mt-2">{selectedTechnique.description}</div>
                  )}
                </div>
              )}
              <div className="mt-3 text-sm text-destructive">
                This action cannot be undone.
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="sm:max-w-xl w-full border-l border-neon-cyan/20 bg-black/95 backdrop-blur-xl p-0 shadow-2xl shadow-neon-cyan/5">
          <div className="relative h-32 bg-gradient-to-b from-neon-red/10 to-transparent p-6 border-b border-white/5">
            <div className="absolute inset-0 cyber-grid opacity-20" />
            <SheetHeader className="relative z-10">
              <SheetTitle className="text-2xl font-display font-bold text-foreground">Technique Details</SheetTitle>
              <SheetDescription className="text-muted-foreground/80">
                Detailed analysis of how this technique is employed.
              </SheetDescription>
            </SheetHeader>
          </div>

          {editingTechnique && (
            <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-8rem)]">
              <div className="flex items-start gap-4 p-4 rounded-lg bg-white/5 border border-white/10">
                <div className="flex-shrink-0 w-12 h-12 rounded bg-neon-red/10 flex items-center justify-center border border-neon-red/20 text-neon-red shadow-[0_0_15px_-3px_rgba(255,50,50,0.3)]">
                  <span className="font-mono font-bold text-sm tracking-tighter">
                    {editingTechnique.techniqueId.replace('T', '')}
                  </span>
                </div>
                <div className="space-y-1">
                  <h3 className="font-semibold text-lg text-foreground tracking-tight">{editingTechnique.techniqueName}</h3>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-neon-red/5 text-neon-red border-neon-red/20 text-[10px] h-5">
                      {editingTechnique.techniqueId}
                    </Badge>
                    <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{editingTechnique.tactic}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Label htmlFor="description" className="text-xs font-semibold uppercase tracking-wider text-neon-cyan/80">Observations & Analysis</Label>
                {isAdmin ? (
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Enter detailed description of how this technique is used..."
                    className="min-h-[300px] bg-black/50 border-white/10 focus:border-neon-cyan/50 font-mono text-sm leading-relaxed"
                  />
                ) : (
                  <div className="min-h-[200px] p-5 rounded-lg bg-black/30 text-sm leading-7 text-gray-300 border border-white/5 font-mono">
                    {description ? (
                      <div className="whitespace-pre-wrap">{description}</div>
                    ) : (
                      <span className="text-muted-foreground italic">No detailed analysis available for this technique.</span>
                    )}
                  </div>
                )}
              </div>

              <SheetFooter>
                {isAdmin && (
                  <Button
                    onClick={handleSaveDescription}
                    disabled={updateMutation.isPending}
                    className="w-full bg-neon-cyan text-black hover:bg-neon-cyan/90"
                  >
                    {updateMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                )}
              </SheetFooter>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}