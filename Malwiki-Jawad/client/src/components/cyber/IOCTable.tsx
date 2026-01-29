// ============================================
// IOCTable.tsx - With Dialog Confirmation
// ============================================
import { motion } from "framer-motion";
import { Copy, Check, Hash, Globe, Server, Terminal, FileText, Key, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { IOC } from "@shared/schema";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Edit } from "lucide-react";

interface IOCTableProps {
  iocs: IOC[];
  title?: string;
  malwareId?: string;
  onDelete?: (iocId: string) => void;
  isAdmin?: boolean;
}

export function IOCTable({ iocs, title, malwareId, onDelete, isAdmin }: IOCTableProps) {
  const getIconForType = (type: string) => {
    const icons: Record<string, typeof Hash> = {
      hash_sha256: Hash,
      hash_md5: Hash,
      hash_imphash: Hash,
      domain: Globe,
      ip: Server,
      url: Globe,
      registry: Key,
      command: Terminal,
      file: FileText,
      filename: FileText,
    };
    return icons[type] || Hash;
  };

  const formatType = (type: string) => {
    return type.replace(/_/g, " ").replace(/hash /gi, "").toUpperCase();
  };

  if (!iocs || iocs.length === 0) {
    return (
      <div className="glass-card rounded-md p-8 text-center">
        <Hash className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
        <p className="text-muted-foreground">No indicators available</p>
      </div>
    );
  }

  return (
    <div className="glass-card rounded-md overflow-hidden">
      {title && (
        <div className="px-4 py-3 border-b border-border/50">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        </div>
      )}

      <div className="overflow-x-auto scrollbar-cyber">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border/50">
              <th className="px-2 py-2 sm:px-4 sm:py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Type</th>
              <th className="px-2 py-2 sm:px-4 sm:py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Value</th>
              <th className="px-2 py-2 sm:px-4 sm:py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Description</th>
              <th className="px-2 py-2 sm:px-4 sm:py-3 text-right text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/30">
            {iocs.map((ioc, index) => (
              <IOCRow
                key={ioc.id || index}
                ioc={ioc}
                delay={index * 0.05}
                malwareId={malwareId}
                onDelete={onDelete}
                isAdmin={isAdmin}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function IOCRow({
  ioc,
  delay,
  malwareId,
  onDelete,
  isAdmin
}: {
  ioc: IOC;
  delay: number;
  malwareId?: string;
  onDelete?: (iocId: string) => void;
  isAdmin?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: async (iocId: string) => {
      const response = await fetch(`/api/iocs/${iocId}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('Failed to delete IOC');
      }
    },
    onSuccess: () => {
      if (malwareId) {
        queryClient.invalidateQueries({ queryKey: [`/api/malware/${malwareId}`] });
      }
      if (onDelete) {
        onDelete(ioc.id);
      }
    },
  });

  const getIconForType = (type: string) => {
    const icons: Record<string, typeof Hash> = {
      hash_sha256: Hash,
      hash_md5: Hash,
      hash_imphash: Hash,
      domain: Globe,
      ip: Server,
      url: Globe,
      registry: Key,
      command: Terminal,
      file: FileText,
      filename: FileText,
    };
    return icons[type] || Hash;
  };

  const getColorForType = (type: string) => {
    const colors: Record<string, string> = {
      hash_sha256: "text-neon-cyan",
      hash_md5: "text-neon-cyan",
      hash_imphash: "text-neon-cyan",
      domain: "text-neon-purple",
      ip: "text-neon-red",
      url: "text-neon-purple",
      registry: "text-yellow-500",
      command: "text-neon-green",
      file: "text-orange-500",
      filename: "text-orange-500",
    };
    return colors[type] || "text-foreground";
  };

  const formatType = (type: string) => {
    return type.replace(/_/g, " ").replace(/hash /gi, "").toUpperCase();
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(ioc.value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeleteConfirm = async () => {
    setShowDeleteDialog(false);
    setIsDeleting(true);
    try {
      await deleteMutation.mutateAsync(ioc.id);
    } catch (error) {
      console.error('Failed to delete IOC:', error);
      alert('Failed to delete indicator. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  const Icon = getIconForType(ioc.type);

  return (
    <>
      <motion.tr
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, delay }}
        className="hover:bg-muted/30 transition-colors group"
        data-testid={`row-ioc-${ioc.id}`}
      >
        <td className="px-2 py-2 sm:px-4 sm:py-3">
          <div className="flex items-center gap-1 sm:gap-2">
            <Icon className={cn("w-3 h-3 sm:w-4 sm:h-4", getColorForType(ioc.type))} />
            <Badge variant="outline" className="text-[10px] sm:text-xs font-mono px-1 sm:px-2">
              {formatType(ioc.type)}
            </Badge>
          </div>
        </td>
        <td className="px-2 py-2 sm:px-4 sm:py-3">
          <code className="text-xs sm:text-sm font-mono text-foreground/90 break-words">
            {ioc.value}
          </code>
        </td>
        <td className="px-2 py-2 sm:px-4 sm:py-3 hidden sm:table-cell">
          <span className="text-xs sm:text-sm text-muted-foreground">
            {ioc.description || "-"}
          </span>
        </td>
        <td className="px-2 py-2 sm:px-4 sm:py-3 text-right">
          <div className="flex items-center justify-end gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={handleCopy}
              data-testid={`button-copy-ioc-${ioc.id}`}
            >
              {copied ? (
                <Check className="w-4 h-4 text-neon-green" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
            {isAdmin && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-neon-cyan"
                  onClick={() => setShowEditDialog(true)}
                  data-testid={`button-edit-ioc-${ioc.id}`}
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-neon-red"
                  onClick={() => setShowDeleteDialog(true)}
                  disabled={isDeleting}
                  data-testid={`button-delete-ioc-${ioc.id}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </td>
      </motion.tr>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {formatType(ioc.type)}?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this indicator?
              <div className="mt-3 p-3 rounded-md bg-muted/50 border border-border">
                <div className="text-xs text-muted-foreground mb-1">Type: {formatType(ioc.type)}</div>
                <code className="text-sm font-mono text-foreground break-all">
                  {ioc.value}
                </code>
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

      {/* Edit Dialog */}
      {showEditDialog && (
        <EditIOCDialog
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          ioc={ioc}
          malwareId={malwareId}
        />
      )}
    </>
  );
}

interface IOCGroupedProps {
  iocs: IOC[];
  malwareId?: string;
  onDelete?: (iocId: string) => void;
  isAdmin?: boolean;
}

export function IOCGrouped({ iocs, malwareId, onDelete, isAdmin }: IOCGroupedProps) {
  const grouped = iocs.reduce((acc, ioc) => {
    const category = ioc.type.startsWith("hash") ? "hashes" :
      ioc.type === "domain" || ioc.type === "url" ? "network" :
        ioc.type === "ip" ? "network" :
          ioc.type === "registry" ? "registry" :
            ioc.type === "command" ? "commands" :
            ioc.type === "filename" ? "files" : "other";

    if (!acc[category]) acc[category] = [];
    acc[category].push(ioc);
    return acc;
  }, {} as Record<string, IOC[]>);

  const categoryTitles: Record<string, string> = {
    hashes: "File Hashes",
    network: "Network Indicators",
    registry: "Registry Keys",
    commands: "Behavioral Traits",
    files: "Dropped/Targeted Files",
    other: "Other Indicators",
  };

  return (
    <div className="space-y-6">
      {Object.entries(grouped).map(([category, categoryIocs]) => (
        <IOCTable
          key={category}
          iocs={categoryIocs}
          title={categoryTitles[category] || category}
          malwareId={malwareId}
          onDelete={onDelete}
          isAdmin={isAdmin}
        />
      ))}
    </div>
  );
}

function EditIOCDialog({
  open,
  onOpenChange,
  ioc,
  malwareId
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ioc: IOC;
  malwareId?: string;
}) {
  const [value, setValue] = useState(ioc.value);
  const [description, setDescription] = useState(ioc.description || "");
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string, value: string, description: string }) => {
      const response = await fetch(`/api/iocs/${data.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: data.value, description: data.description }),
      });

      if (!response.ok) {
        throw new Error('Failed to update IOC');
      }
      return response.json();
    },
    onSuccess: () => {
      if (malwareId) {
        queryClient.invalidateQueries({ queryKey: [`/api/malware/${malwareId}`] });
      }
      onOpenChange(false);
    },
  });

  const handleSave = () => {
    updateMutation.mutate({ id: ioc.id, value, description });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] border-l border-neon-cyan/20 bg-background/95 backdrop-blur-md">
        <DialogHeader>
          <DialogTitle className="text-neon-cyan font-display">Edit Indicator</DialogTitle>
          <DialogDescription>
            Modify the details of this indicator of compromise.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="type">Type</Label>
            <Input id="type" value={ioc.type} disabled className="bg-muted/50 border-input/50" />
            <p className="text-[10px] text-muted-foreground">Type cannot be changed once created.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="value">Value</Label>
            <Input
              id="value"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="e.g. 192.168.1.1"
              className="bg-muted/20 border-border/50 focus:border-neon-cyan/50"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context..."
              className="min-h-[100px] bg-muted/20 border-border/50 focus:border-neon-cyan/50"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="bg-neon-cyan text-black hover:bg-neon-cyan/90"
          >
            {updateMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
