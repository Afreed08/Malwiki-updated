// client/src/components/ArtifactGrid.tsx - FIXED VERSION with Multi-Format Support

import { motion } from "framer-motion";
import { Image, FileText, Database, Download, Eye, Trash2, Loader2, AlertTriangle, ExternalLink, FileImage, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Artifact } from "@shared/schema";
import { EditArtifactDialog } from "@/components/dialogs/EditArtifactDialog";

interface ArtifactGridProps {
  artifacts: Artifact[];
  malwareId: string;
  showAdminActions?: boolean;
}

// ✅ Helper to detect if URL is an image based on extension or data URI
function isImageUrl(url: string): boolean {
  if (url.startsWith('data:image/')) return true;

  const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp', '.svg', '.ico'];
  const lowerUrl = url.toLowerCase();
  return imageExtensions.some(ext => lowerUrl.includes(ext));
}

// ✅ Helper to detect if URL is a document
function isDocumentUrl(url: string): boolean {
  const docExtensions = ['.pdf', '.docx', '.doc', '.xlsx', '.xls', '.txt'];
  const lowerUrl = url.toLowerCase();
  return docExtensions.some(ext => lowerUrl.includes(ext));
}

// ✅ Helper to get file extension from URL
function getFileExtension(url: string): string {
  const match = url.match(/\.([a-z0-9]+)(\?|$)/i);
  return match ? match[1].toLowerCase() : '';
}

export function ArtifactGrid({ artifacts, malwareId, showAdminActions = false }: ArtifactGridProps) {
  const [selectedArtifact, setSelectedArtifact] = useState<Artifact | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [imageError, setImageError] = useState<Record<string, boolean>>({});
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: async (artifactId: string) => {
      const response = await fetch(`/api/artifacts/${artifactId}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete artifact");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/malware", malwareId] });
      toast.success("Artifact deleted successfully");
      setDeleteDialogOpen(false);
      setSelectedArtifact(null);
    },
    onError: () => {
      toast.error("Failed to delete artifact");
    },
  });

  const getArtifactSrc = (artifact: Artifact): string | null => {
    if (!artifact.url) return null;
    const url = artifact.url.trim();

    if (url.startsWith('https://') ||
      url.startsWith('http://') ||
      url.startsWith('data:') ||
      url.startsWith('/uploads/')) {
      return url;
    }

    return null;
  };

  // ✅ Enhanced image type detection
  const isImageType = (artifact: Artifact): boolean => {
    // Check by type first
    if (["screenshot", "diagram", "icon"].includes(artifact.type)) return true;

    // Check by URL if type is generic
    const src = getArtifactSrc(artifact);
    if (src) return isImageUrl(src);

    return false;
  };

  // ✅ Check if artifact is a document
  const isDocumentType = (artifact: Artifact): boolean => {
    if (artifact.type === "analysis_report") return true;

    const src = getArtifactSrc(artifact);
    if (src) return isDocumentUrl(src);

    return false;
  };

  const getIconForType = (type: string) => {
    const icons: Record<string, typeof Image> = {
      screenshot: Image,
      diagram: Image,
      icon: Image,
      sample: FileText,
      config: FileText,
      memory_dump: Database,
      analysis_report: FileText,
    };
    return icons[type] || FileText;
  };

  const getColorForType = (type: string) => {
    const colors: Record<string, string> = {
      screenshot: "text-neon-cyan bg-neon-cyan/10 border-neon-cyan/30",
      diagram: "text-neon-purple bg-neon-purple/10 border-neon-purple/30",
      icon: "text-yellow-500 bg-yellow-500/10 border-yellow-500/30",
      sample: "text-neon-red bg-neon-red/10 border-neon-red/30",
      config: "text-neon-purple bg-neon-purple/10 border-neon-purple/30",
      memory_dump: "text-yellow-500 bg-yellow-500/10 border-yellow-500/30",
      analysis_report: "text-neon-cyan bg-neon-cyan/10 border-neon-cyan/30",
    };
    return colors[type] || "text-foreground bg-muted/50 border-muted";
  };

  const handleDownload = (artifact: Artifact) => {
    const src = getArtifactSrc(artifact);
    if (!src) {
      toast.error("No data available for download");
      return;
    }

    try {
      const link = document.createElement("a");
      link.href = src;
      link.download = artifact.name || `artifact_${artifact.id}`;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Download started");
    } catch (error) {
      console.error("Download failed:", error);
      toast.error("Failed to download artifact");
    }
  };

  const handleImageError = (artifactId: string) => {
    console.error(`Image load failed for artifact: ${artifactId}`);
    setImageError(prev => ({ ...prev, [artifactId]: true }));
  };

  const openInNewTab = (artifact: Artifact) => {
    const src = getArtifactSrc(artifact);
    if (src) {
      window.open(src, "_blank");
    }
  };

  // Group artifacts by category
  const categories = ["Threat Intel", "Static Analysis", "Dynamic Analysis", "Forensics"];

  const groupedArtifacts = artifacts ? artifacts.reduce((acc, artifact) => {
    // Default to 'Forensics' if category is missing or invalid
    let category = artifact.category || "Forensics";
    if (!categories.includes(category)) {
      category = "Forensics";
    }

    if (!acc[category]) acc[category] = [];
    acc[category].push(artifact);
    return acc;
  }, {} as Record<string, Artifact[]>) : {};

  if (!artifacts || artifacts.length === 0) {
    return (
      <div className="glass-card rounded-md p-8 text-center">
        <Image className="w-12 h-12 text-muted-foreground/50 mx-auto mb-3" />
        <p className="text-muted-foreground">No artifacts available</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-8">
        {categories.map(category => {
          const categoryArtifacts = groupedArtifacts[category];
          if (!categoryArtifacts || categoryArtifacts.length === 0) return null;

          return (
            <div key={category} className="space-y-4">
              <h3 className="text-lg font-semibold text-neon-cyan/80 flex items-center gap-2 border-b border-white/5 pb-2">
                {category === "Threat Intel" && <Database className="w-4 h-4" />}
                {category === "Static Analysis" && <FileText className="w-4 h-4" />}
                {category === "Dynamic Analysis" && <Loader2 className="w-4 h-4" />}
                {category === "Forensics" && <Eye className="w-4 h-4" />}
                {category}
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {categoryArtifacts.map((artifact, index) => {
                  const Icon = getIconForType(artifact.type);
                  const colors = getColorForType(artifact.type);
                  const src = getArtifactSrc(artifact);
                  const isImage = isImageType(artifact);
                  const isDocument = isDocumentType(artifact);
                  const hasError = imageError[artifact.id];
                  const fileExt = src ? getFileExtension(src) : '';

                  return (
                    <motion.div
                      key={artifact.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                      className="group glass-card rounded-md overflow-hidden hover:border-neon-cyan/40 transition-all cursor-pointer"
                      onClick={() => setSelectedArtifact(artifact)}
                      data-testid={`artifact-${artifact.id}`}
                    >
                      {/* Thumbnail */}
                      <div className="relative aspect-square bg-gradient-to-br from-muted/50 to-muted/30 flex items-center justify-center overflow-hidden">
                        {isImage && src && !hasError ? (
                          <>
                            <img
                              src={src}
                              alt={artifact.description || artifact.name}
                              className="w-full h-full object-cover"
                              onError={() => handleImageError(artifact.id)}
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye className="w-6 h-6 text-white" />
                            </div>
                          </>
                        ) : isDocument && src ? (
                          <>
                            <div className="absolute inset-0 cyber-grid opacity-30" />
                            <motion.div
                              className="relative z-10 flex flex-col items-center gap-2"
                              whileHover={{ scale: 1.1 }}
                              transition={{ type: "spring", stiffness: 400, damping: 10 }}
                            >
                              <FileText className={cn("w-10 h-10", colors.split(" ")[0])} />
                              <span className="text-xs text-muted-foreground uppercase">{fileExt || 'doc'}</span>
                            </motion.div>
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <ExternalLink className="w-6 h-6 text-white" />
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="absolute inset-0 cyber-grid opacity-30" />
                            <motion.div
                              className="relative z-10 flex flex-col items-center gap-2"
                              whileHover={{ scale: 1.1 }}
                              transition={{ type: "spring", stiffness: 400, damping: 10 }}
                            >
                              <Icon className={cn("w-10 h-10", colors.split(" ")[0])} />
                              {hasError && (
                                <span className="text-xs text-destructive">Load failed</span>
                              )}
                              {fileExt && (
                                <span className="text-xs text-muted-foreground uppercase">{fileExt}</span>
                              )}
                            </motion.div>
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye className="w-6 h-6 text-white" />
                            </div>
                          </>
                        )}

                        {/* Type badge */}
                        <div className="absolute top-2 left-2">
                          <Badge variant="outline" className={cn("text-xs", colors)}>
                            {artifact.type.replace(/_/g, " ")}
                          </Badge>
                        </div>
                      </div>

                      {/* Info */}
                      <div className="p-3">
                        <h4 className="text-sm font-medium text-foreground truncate group-hover:text-neon-cyan transition-colors">
                          {artifact.name}
                        </h4>
                        {artifact.description && (
                          <p className="text-xs text-muted-foreground truncate mt-0.5">
                            {artifact.description}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Artifact Detail Dialog */}
      <Dialog open={!!selectedArtifact} onOpenChange={(open) => !open && setSelectedArtifact(null)}>
        <DialogContent className="glass-strong border-neon-cyan/30 max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-neon-cyan flex items-center gap-2">
              {selectedArtifact && (
                <>
                  {(() => {
                    const Icon = getIconForType(selectedArtifact.type);
                    return <Icon className="w-5 h-5" />;
                  })()}
                  {selectedArtifact.name}
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              View artifact details and management options
            </DialogDescription>
          </DialogHeader>

          {selectedArtifact && (
            <div className="space-y-4 overflow-y-auto flex-1">
              {/* Preview area */}
              <div className="bg-gradient-to-br from-muted/50 to-muted/30 rounded-md flex items-center justify-center min-h-[400px] max-h-[600px] overflow-hidden">
                {isImageType(selectedArtifact) && getArtifactSrc(selectedArtifact) && !imageError[selectedArtifact.id] ? (
                  <img
                    src={getArtifactSrc(selectedArtifact)!}
                    alt={selectedArtifact.description || selectedArtifact.name}
                    className="max-w-full max-h-full object-contain"
                    onError={() => handleImageError(selectedArtifact.id)}
                  />
                ) : isDocumentType(selectedArtifact) && getArtifactSrc(selectedArtifact) ? (
                  <div className="text-center p-8">
                    <FileText className="w-16 h-16 text-neon-cyan mx-auto mb-4" />
                    <p className="text-foreground text-lg mb-2">{selectedArtifact.type.replace(/_/g, " ")}</p>
                    <p className="text-muted-foreground mb-4">
                      {getFileExtension(getArtifactSrc(selectedArtifact)!).toUpperCase()} Document
                    </p>
                    <Button
                      variant="outline"
                      onClick={() => openInNewTab(selectedArtifact)}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Open in New Tab
                    </Button>
                  </div>
                ) : imageError[selectedArtifact.id] ? (
                  <div className="text-center p-8">
                    <AlertTriangle className="w-16 h-16 text-destructive mx-auto mb-4" />
                    <p className="text-destructive text-lg mb-2">Failed to load artifact</p>
                    <p className="text-muted-foreground text-sm mb-4">
                      The artifact file may be inaccessible or expired
                    </p>
                  </div>
                ) : (
                  <div className="text-center p-8">
                    {(() => {
                      const Icon = getIconForType(selectedArtifact.type);
                      const src = getArtifactSrc(selectedArtifact);
                      const fileExt = src ? getFileExtension(src) : '';
                      return (
                        <>
                          <Icon className="w-16 h-16 text-muted-foreground/50 mx-auto mb-2" />
                          {!src && <p className="text-sm text-muted-foreground mb-2">No preview available</p>}
                          {src && <p className="text-sm text-muted-foreground mb-2">Preview not available</p>}
                          {fileExt && (
                            <p className="text-xs text-muted-foreground uppercase">{fileExt} file</p>
                          )}
                          {src && (
                            <Button
                              variant="outline"
                              onClick={() => openInNewTab(selectedArtifact)}
                              className="mt-4"
                            >
                              <ExternalLink className="w-4 h-4 mr-2" />
                              Open File
                            </Button>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Type</span>
                  <Badge variant="outline" className={getColorForType(selectedArtifact.type)}>
                    {selectedArtifact.type.replace(/_/g, " ")}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Category</span>
                  <span className="text-sm text-neon-cyan">{selectedArtifact.category || "Forensics"}</span>
                </div>

                {selectedArtifact.description && (
                  <div>
                    <span className="text-sm text-muted-foreground block mb-1">Description</span>
                    <p className="text-sm text-foreground">{selectedArtifact.description}</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <Button
                  className="flex-1"
                  variant="outline"
                  onClick={() => handleDownload(selectedArtifact)}
                  disabled={!getArtifactSrc(selectedArtifact)}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
                {showAdminActions && (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => setEditDialogOpen(true)}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      className="border-destructive/30 text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteDialogOpen(true)}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </Button>
                  </>
                )}
                <Button variant="ghost" onClick={() => setSelectedArtifact(null)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      {showAdminActions && (
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent className="glass-strong border-neon-cyan/20">
            <AlertDialogHeader>
              <div className="flex items-center gap-2 text-neon-red mb-2">
                <AlertTriangle className="w-5 h-5" />
                <AlertDialogTitle>Delete Artifact?</AlertDialogTitle>
              </div>
              <AlertDialogDescription className="text-muted-foreground">
                Are you sure you want to delete <strong>{selectedArtifact?.name}</strong>? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-transparent border-white/10 hover:bg-white/5">Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => selectedArtifact && deleteMutation.mutate(selectedArtifact.id)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Edit Artifact Dialog */}
      {showAdminActions && selectedArtifact && (
        <EditArtifactDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          artifact={selectedArtifact}
          malwareId={malwareId}
        />
      )}
    </>
  );
}