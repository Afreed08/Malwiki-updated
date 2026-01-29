import { motion } from "framer-motion";
import { Upload, FileText, X, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";

interface UploadBoxProps {
  onUpload: (file: File) => Promise<void>;
  isUploading?: boolean;
  uploadProgress?: number;
  acceptedTypes?: string[];
}

export function UploadBox({
  onUpload,
  isUploading = false,
  uploadProgress = 0,
  acceptedTypes = [".docx", ".pdf"]
}: UploadBoxProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<"idle" | "success" | "error">("idle");

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      const file = files[0];
      const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
      if (acceptedTypes.includes(extension)) {
        setSelectedFile(file);
        setUploadStatus("idle");
      }
    }
  }, [acceptedTypes]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setSelectedFile(files[0]);
      setUploadStatus("idle");
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      await onUpload(selectedFile);
      setUploadStatus("success");
    } catch (error) {
      setUploadStatus("error");
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setUploadStatus("idle");
  };

  return (
    <div className="space-y-4">
      {/* Upload Zone */}
      <motion.div
        className={cn(
          "relative rounded-md border-2 border-dashed transition-all duration-300 overflow-hidden",
          isDragActive
            ? "border-neon-cyan bg-neon-cyan/5 glow-cyan"
            : "border-border/50 hover:border-neon-cyan/50",
          isUploading && "pointer-events-none opacity-70"
        )}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        animate={{
          scale: isDragActive ? 1.02 : 1,
        }}
        data-testid="upload-dropzone"
      >
        {/* Background Effects */}
        <div className="absolute inset-0 cyber-grid opacity-20" />
        <div className={cn(
          "absolute inset-0 bg-gradient-to-br from-neon-cyan/5 via-transparent to-neon-purple/5 opacity-0 transition-opacity",
          isDragActive && "opacity-100"
        )} />

        {/* Holographic border effect */}
        <div className="absolute inset-0 pointer-events-none">
          <motion.div
            className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-neon-cyan to-transparent"
            animate={{
              x: ["-100%", "100%"],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        </div>

        {/* Content */}
        <div className="relative p-12 flex flex-col items-center justify-center text-center">
          <motion.div
            className={cn(
              "w-20 h-20 rounded-full flex items-center justify-center mb-6",
              "bg-gradient-to-br from-neon-cyan/20 to-neon-purple/20 border border-neon-cyan/30"
            )}
            animate={{
              y: [0, -10, 0],
              rotate: isDragActive ? [0, 5, -5, 0] : 0,
            }}
            transition={{
              y: { duration: 3, repeat: Infinity, ease: "easeInOut" },
              rotate: { duration: 0.5 },
            }}
          >
            <Upload className={cn(
              "w-10 h-10",
              isDragActive ? "text-neon-cyan" : "text-muted-foreground"
            )} />
          </motion.div>

          <h3 className="text-xl font-display font-semibold text-foreground mb-2">
            {isDragActive ? "Drop your file here" : "Upload Malware Analysis Report"}
          </h3>

          <p className="text-muted-foreground mb-6 max-w-md">
            Drag and drop your <span className="text-neon-cyan font-medium">.docx</span> or{" "}
            <span className="text-neon-purple font-medium">.pdf</span> malware analysis report
            for automated parsing and data extraction.
          </p>

          <div className="flex items-center gap-4">
            <label>
              <input
                type="file"
                accept={acceptedTypes.join(",")}
                onChange={handleFileSelect}
                className="hidden"
                data-testid="input-file"
              />
              <Button
                variant="outline"
                className="border-neon-cyan/50 text-neon-cyan hover:bg-neon-cyan/10"
                asChild
                data-testid="button-browse-files"
              >
                <span className="cursor-pointer">
                  Browse Files
                </span>
              </Button>
            </label>
            <span className="text-sm text-muted-foreground">or drag & drop</span>
          </div>

          <p className="text-xs text-muted-foreground/60 mt-4">
            Supported formats: DOCX, PDF (max 50MB)
          </p>
        </div>
      </motion.div>

      {/* Selected File */}
      {selectedFile && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-md p-4"
          data-testid="selected-file"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-md bg-neon-purple/10 border border-neon-purple/30">
              <FileText className="w-6 h-6 text-neon-purple" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">{selectedFile.name}</p>
              <p className="text-sm text-muted-foreground">
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>

            {/* Status Icon */}
            {uploadStatus === "success" && (
              <CheckCircle className="w-5 h-5 text-neon-green" data-testid="icon-upload-success" />
            )}
            {uploadStatus === "error" && (
              <AlertCircle className="w-5 h-5 text-neon-red" data-testid="icon-upload-error" />
            )}

            {/* Actions */}
            {!isUploading && uploadStatus === "idle" && (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={clearFile}
                  data-testid="button-clear-file"
                >
                  <X className="w-4 h-4" />
                </Button>
                <Button
                  onClick={handleUpload}
                  className="bg-neon-cyan text-black hover:bg-neon-cyan/90"
                  data-testid="button-upload"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Parse Report
                </Button>
              </div>
            )}

            {isUploading && (
              <Loader2 className="w-5 h-5 text-neon-cyan animate-spin" data-testid="loader-upload" />
            )}
          </div>

          {/* Progress Bar */}
          {isUploading && (
            <div className="mt-4" data-testid="upload-progress">
              <Progress value={uploadProgress} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1 text-right">
                {uploadProgress}% uploaded
              </p>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

// UPDATED: Added proper TypeScript interface with all fields and isCreating prop
interface ParsedDataPreviewProps {
  data: {
    familyName?: string;
    aliases?: string[];
    category?: string;
    description?: string;
    threatScore?: number;
    behaviorSeverity?: number;
    firstSeen?: string;
    lastSeen?: string;
    platforms?: string[];
    capabilities?: string[];
    tags?: string[];
    overview?: string;
    behaviorSummary?: string;
    networkActivity?: string;
    iocs?: Array<{
      type: string;
      value: string;
      description?: string;
    }>;
    mitreTechniques?: Array<{
      techniqueId: string;
      techniqueName: string;
      tactic: string;
      description?: string;
    }>;
    rawReport?: string;
    // Legacy fields for backwards compatibility
    hashes?: string[];
    domains?: string[];
    ips?: string[];
    registryKeys?: string[];
    commands?: string[];
  };
  onCreateProfile: () => void;
  isCreating?: boolean; // <-- ADDED THIS PROP
}

export function ParsedDataPreview({ data, onCreateProfile, isCreating = false }: ParsedDataPreviewProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-md overflow-hidden"
      data-testid="parsed-data-preview"
    >
      <div className="p-4 border-b border-border/50 bg-neon-green/5">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-neon-green" />
          <h3 className="font-semibold text-foreground">Parsing Complete</h3>
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Detected Family */}
        {data.familyName && (
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider">
              Detected Family
            </label>
            <p className="text-lg font-display font-bold text-neon-cyan mt-1">
              {data.familyName}
            </p>
          </div>
        )}

        {/* Category & Threat Score */}
        {(data.category || data.threatScore) && (
          <div className="flex gap-4">
            {data.category && (
              <div className="flex-1">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">
                  Category
                </label>
                <p className="text-sm font-medium text-neon-purple mt-1">
                  {data.category}
                </p>
              </div>
            )}
            {data.threatScore && (
              <div className="flex-1">
                <label className="text-xs text-muted-foreground uppercase tracking-wider">
                  Threat Score
                </label>
                <p className="text-sm font-medium text-neon-red mt-1">
                  {data.threatScore}/100
                </p>
              </div>
            )}
          </div>
        )}

        {/* Extracted IOCs */}
        {data.iocs && data.iocs.length > 0 && (
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider">
              Extracted IOCs ({data.iocs.length})
            </label>
            <div className="mt-1 space-y-1">
              {data.iocs.slice(0, 3).map((ioc, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="px-2 py-0.5 text-xs rounded bg-neon-purple/10 text-neon-purple border border-neon-purple/30">
                    {ioc.type}
                  </span>
                  <code className="text-xs font-mono text-foreground/80 truncate flex-1">
                    {ioc.value}
                  </code>
                </div>
              ))}
              {data.iocs.length > 3 && (
                <span className="text-xs text-muted-foreground">
                  +{data.iocs.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* MITRE Techniques */}
        {data.mitreTechniques && data.mitreTechniques.length > 0 && (
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider">
              MITRE ATT&CK Techniques ({data.mitreTechniques.length})
            </label>
            <div className="mt-1 space-y-1">
              {data.mitreTechniques.slice(0, 3).map((tech, i) => (
                <div key={i} className="text-xs">
                  <span className="text-neon-cyan font-mono font-bold">{tech.techniqueId}</span>
                  <span className="text-muted-foreground"> - {tech.techniqueName}</span>
                  <span className="text-muted-foreground/60"> ({tech.tactic})</span>
                </div>
              ))}
              {data.mitreTechniques.length > 3 && (
                <span className="text-xs text-muted-foreground">
                  +{data.mitreTechniques.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Capabilities */}
        {data.capabilities && data.capabilities.length > 0 && (
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider">
              Capabilities ({data.capabilities.length})
            </label>
            <div className="mt-1 flex flex-wrap gap-1">
              {data.capabilities.slice(0, 6).map((capability, i) => (
                <span key={i} className="px-2 py-0.5 text-xs rounded bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/30">
                  {capability}
                </span>
              ))}
              {data.capabilities.length > 6 && (
                <span className="text-xs text-muted-foreground">
                  +{data.capabilities.length - 6} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Platforms */}
        {data.platforms && data.platforms.length > 0 && (
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider">
              Target Platforms
            </label>
            <div className="mt-1 flex flex-wrap gap-1">
              {data.platforms.map((platform, i) => (
                <span key={i} className="px-2 py-0.5 text-xs rounded bg-neon-purple/10 text-neon-purple border border-neon-purple/30">
                  {platform}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Legacy Fields Support */}
        {data.hashes && data.hashes.length > 0 && (
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider">
              Extracted Hashes ({data.hashes.length})
            </label>
            <div className="mt-1 space-y-1">
              {data.hashes.slice(0, 3).map((hash, i) => (
                <code key={i} className="block text-xs font-mono text-foreground/80 truncate">
                  {hash}
                </code>
              ))}
              {data.hashes.length > 3 && (
                <span className="text-xs text-muted-foreground">
                  +{data.hashes.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {data.domains && data.domains.length > 0 && (
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider">
              Found Domains ({data.domains.length})
            </label>
            <div className="mt-1 flex flex-wrap gap-1">
              {data.domains.slice(0, 5).map((domain, i) => (
                <span key={i} className="px-2 py-0.5 text-xs rounded bg-neon-purple/10 text-neon-purple border border-neon-purple/30">
                  {domain}
                </span>
              ))}
            </div>
          </div>
        )}

        {data.registryKeys && data.registryKeys.length > 0 && (
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider">
              Registry Keys ({data.registryKeys.length})
            </label>
            <div className="mt-1">
              {data.registryKeys.slice(0, 2).map((key, i) => (
                <code key={i} className="block text-xs font-mono text-foreground/80 truncate">
                  {key}
                </code>
              ))}
            </div>
          </div>
        )}

        {/* Behavior Summary */}
        {data.behaviorSummary && (
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-wider">
              Behavior Summary
            </label>
            <p className="text-sm text-muted-foreground mt-1 line-clamp-3">
              {data.behaviorSummary}
            </p>
          </div>
        )}

        {/* CTA Button with loading state */}
        <Button
          className="w-full mt-4 bg-neon-cyan text-black hover:bg-neon-cyan/90"
          onClick={onCreateProfile}
          disabled={isCreating}
          data-testid="button-view-profile"
        >
          {isCreating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Loading...
            </>
          ) : (
            <>
              <CheckCircle className="w-4 h-4 mr-2" />
              View Malware Profile
            </>
          )}
        </Button>
      </div>
    </motion.div>
  );
}