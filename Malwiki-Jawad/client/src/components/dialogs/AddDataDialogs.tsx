import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, X, Upload as UploadIcon, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { getAuthHeaders } from "@/lib/auth"; // Import the helper

// ============================================
// ADD IOC DIALOG
// ============================================
interface AddIOCDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    malwareId: string;
}

export function AddIOCDialog({ open, onOpenChange, malwareId }: AddIOCDialogProps) {
    const queryClient = useQueryClient();
    const [iocs, setIocs] = useState([{ type: "", customType: "", value: "", description: "" }]);

    const addMutation = useMutation({
        mutationFn: async (data: any[]) => {
            const response = await fetch(`/api/malware/${malwareId}/iocs`, {
                method: "POST",
                headers: getAuthHeaders(), // ✅ FIX: Add auth headers
                body: JSON.stringify(data),
            });
            if (!response.ok) throw new Error("Failed to add IOCs");
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/malware", malwareId] });
            toast.success("IOCs added successfully!");
            setIocs([{ type: "", customType: "", value: "", description: "" }]);
            onOpenChange(false);
        },
        onError: () => {
            toast.error("Failed to add IOCs");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const processedIOCs = iocs.map(ioc => ({
            ...ioc,
            type: ioc.type === "Other" ? ioc.customType : ioc.type
        }));

        const validIOCs = processedIOCs.filter(ioc => ioc.type && ioc.value);

        if (validIOCs.length === 0) {
            toast.error("At least one IOC with type and value is required");
            return;
        }

        const payload = validIOCs.map(({ customType, ...rest }: any) => rest);
        addMutation.mutate(payload);
    };

    const addIOCRow = () => {
        setIocs([...iocs, { type: "", customType: "", value: "", description: "" }]);
    };

    const removeIOCRow = (index: number) => {
        setIocs(iocs.filter((_, i) => i !== index));
    };

    const updateIOC = (index: number, field: string, value: string) => {
        const updated = [...iocs];
        updated[index] = { ...updated[index], [field]: value };
        setIocs(updated);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Add IOCs</DialogTitle>
                    <DialogDescription>
                        Add Indicators of Compromise to this malware profile
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {iocs.map((ioc, index) => (
                        <div key={index} className="p-4 border rounded-md space-y-3">
                            <div className="flex justify-between items-center">
                                <h4 className="font-medium">IOC #{index + 1}</h4>
                                {iocs.length > 1 && (
                                    <Button type="button" variant="ghost" size="icon" onClick={() => removeIOCRow(index)}>
                                        <X className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-2">
                                    <Label>Type *</Label>
                                    <Select value={ioc.type} onValueChange={(value) => updateIOC(index, "type", value)}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="hash_sha256">SHA256 Hash</SelectItem>
                                            <SelectItem value="hash_md5">MD5 Hash</SelectItem>
                                            <SelectItem value="hash_imphash">Imphash</SelectItem>
                                            <SelectItem value="domain">Domain</SelectItem>
                                            <SelectItem value="ip">IP Address</SelectItem>
                                            <SelectItem value="url">URL</SelectItem>
                                            <SelectItem value="registry">Registry Key</SelectItem>
                                            <SelectItem value="command">Command</SelectItem>
                                            <SelectItem value="file">File Path</SelectItem>
                                            <SelectItem value="filename">Filename</SelectItem>
                                            <SelectItem value="file_extension">File Extension</SelectItem>
                                            <SelectItem value="Other">Other (Custom)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {ioc.type === "Other" && (
                                        <Input
                                            value={(ioc as any).customType || ""}
                                            onChange={(e) => updateIOC(index, "customType", e.target.value)}
                                            placeholder="Enter custom type"
                                            className="mt-2"
                                        />
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label>Value *</Label>
                                    <Input
                                        value={ioc.value}
                                        onChange={(e) => updateIOC(index, "value", e.target.value)}
                                        placeholder="IOC value"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Description</Label>
                                <Input
                                    value={ioc.description}
                                    onChange={(e) => updateIOC(index, "description", e.target.value)}
                                    placeholder="Optional description"
                                />
                            </div>
                        </div>
                    ))}

                    <Button type="button" variant="outline" onClick={addIOCRow} className="w-full">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Another IOC
                    </Button>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={addMutation.isPending}>
                            {addMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Add IOCs
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ============================================
// ADD MITRE DIALOG
// ============================================
interface AddMITREDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    malwareId: string;
}

export function AddMITREDialog({ open, onOpenChange, malwareId }: AddMITREDialogProps) {
    const queryClient = useQueryClient();
    const [techniques, setTechniques] = useState([{ techniqueId: "", techniqueName: "", tactic: "", customTactic: "", description: "" }]);

    const addMutation = useMutation({
        mutationFn: async (data: typeof techniques) => {
            const response = await fetch(`/api/malware/${malwareId}/mitre`, {
                method: "POST",
                headers: getAuthHeaders(), // ✅ FIX: Add auth headers
                body: JSON.stringify(data),
            });
            if (!response.ok) throw new Error("Failed to add MITRE techniques");
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/malware", malwareId] });
            toast.success("MITRE techniques added successfully!");
            setTechniques([{ techniqueId: "", techniqueName: "", tactic: "", customTactic: "", description: "" }]);
            onOpenChange(false);
        },
        onError: () => {
            toast.error("Failed to add MITRE techniques");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const processedTechniques = techniques.map(t => ({
            ...t,
            tactic: t.tactic === "Other" ? t.customTactic : t.tactic
        }));

        const validTechniques = processedTechniques.filter(t => t.techniqueId && t.techniqueName && t.tactic);

        if (validTechniques.length === 0) {
            toast.error("At least one complete technique is required");
            return;
        }

        const payload = validTechniques.map(({ customTactic, ...rest }: any) => rest);
        addMutation.mutate(payload);
    };

    const addTechniqueRow = () => {
        setTechniques([...techniques, { techniqueId: "", techniqueName: "", tactic: "", customTactic: "", description: "" }]);
    };

    const removeTechniqueRow = (index: number) => {
        setTechniques(techniques.filter((_, i) => i !== index));
    };

    const updateTechnique = (index: number, field: string, value: string) => {
        const updated = [...techniques];
        updated[index] = { ...updated[index], [field]: value };
        setTechniques(updated);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Add MITRE ATT&CK Techniques</DialogTitle>
                    <DialogDescription>
                        Map MITRE ATT&CK techniques to this malware profile
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {techniques.map((technique, index) => (
                        <div key={index} className="p-4 border rounded-md space-y-3">
                            <div className="flex justify-between items-center">
                                <h4 className="font-medium">Technique #{index + 1}</h4>
                                {techniques.length > 1 && (
                                    <Button type="button" variant="ghost" size="icon" onClick={() => removeTechniqueRow(index)}>
                                        <X className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-2">
                                    <Label>Technique ID *</Label>
                                    <Input
                                        value={technique.techniqueId}
                                        onChange={(e) => updateTechnique(index, "techniqueId", e.target.value)}
                                        placeholder="T1486"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Tactic *</Label>
                                    <Select value={technique.tactic} onValueChange={(value) => updateTechnique(index, "tactic", value)}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select tactic" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Reconnaissance">Reconnaissance</SelectItem>
                                            <SelectItem value="Resource Development">Resource Development</SelectItem>
                                            <SelectItem value="Initial Access">Initial Access</SelectItem>
                                            <SelectItem value="Execution">Execution</SelectItem>
                                            <SelectItem value="Persistence">Persistence</SelectItem>
                                            <SelectItem value="Privilege Escalation">Privilege Escalation</SelectItem>
                                            <SelectItem value="Defense Evasion">Defense Evasion</SelectItem>
                                            <SelectItem value="Credential Access">Credential Access</SelectItem>
                                            <SelectItem value="Discovery">Discovery</SelectItem>
                                            <SelectItem value="Lateral Movement">Lateral Movement</SelectItem>
                                            <SelectItem value="Collection">Collection</SelectItem>
                                            <SelectItem value="Command and Control">Command and Control</SelectItem>
                                            <SelectItem value="Exfiltration">Exfiltration</SelectItem>
                                            <SelectItem value="Impact">Impact</SelectItem>
                                            <SelectItem value="Other">Other (Custom)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {technique.tactic === "Other" && (
                                        <Input
                                            value={(technique as any).customTactic || ""}
                                            onChange={(e) => updateTechnique(index, "customTactic", e.target.value)}
                                            placeholder="Enter custom tactic"
                                            className="mt-2"
                                        />
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Technique Name *</Label>
                                <Input
                                    value={technique.techniqueName}
                                    onChange={(e) => updateTechnique(index, "techniqueName", e.target.value)}
                                    placeholder="e.g., Data Encrypted for Impact"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Description</Label>
                                <Textarea
                                    value={technique.description}
                                    onChange={(e) => updateTechnique(index, "description", e.target.value)}
                                    placeholder="Optional description"
                                    rows={2}
                                />
                            </div>
                        </div>
                    ))}

                    <Button type="button" variant="outline" onClick={addTechniqueRow} className="w-full">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Another Technique
                    </Button>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={addMutation.isPending}>
                            {addMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Add Techniques
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ============================================
// ADD ARTIFACT DIALOG
// ============================================
interface AddArtifactDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    malwareId: string;
    initialType?: string;
}

// ✅ Helper to detect if file is an image based on MIME type
function isImageMimeType(mimeType: string): boolean {
    return mimeType.startsWith('image/');
}

// ✅ Helper to detect if file is a document
function isDocumentMimeType(mimeType: string): boolean {
    return [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/plain'
    ].includes(mimeType);
}

// ✅ Auto-detect artifact type from file
function detectArtifactType(file: File): string {
    const mimeType = file.type;
    const extension = file.name.split('.').pop()?.toLowerCase() || '';

    // Image types
    if (isImageMimeType(mimeType)) {
        if (file.name.toLowerCase().includes('screenshot')) return 'screenshot';
        if (file.name.toLowerCase().includes('diagram')) return 'diagram';
        if (file.name.toLowerCase().includes('icon')) return 'icon';
        return 'screenshot'; // Default for images
    }

    // Document types
    if (mimeType === 'application/pdf' || extension === 'pdf') {
        return 'analysis_report';
    }

    if (mimeType.includes('word') || extension === 'docx' || extension === 'doc') {
        return 'analysis_report';
    }

    // Executables/samples
    if (['exe', 'dll', 'bin', 'sys', 'bat', 'ps1', 'vbs'].includes(extension)) {
        return 'sample';
    }

    // Config files
    if (['json', 'xml', 'yaml', 'yml', 'conf', 'ini', 'cfg'].includes(extension)) {
        return 'config';
    }

    // Memory dumps
    if (['dmp', 'dump', 'mem'].includes(extension)) {
        return 'memory_dump';
    }

    return 'sample'; // Default fallback
}

export function AddArtifactDialog({ open, onOpenChange, malwareId, initialType }: AddArtifactDialogProps) {
    const queryClient = useQueryClient();
    const [isUploading, setIsUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [uploadedFile, setUploadedFile] = useState<File | null>(null);
    const [uploadedFileUrl, setUploadedFileUrl] = useState<string>(""); // ✅ Store uploaded URL separately
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [formData, setFormData] = useState({
        type: initialType || "",
        customType: "",
        name: "",
        description: "",
        url: "", // ✅ User-editable URL field (empty by default)
        mimeType: "", // ✅ Store MIME type
        category: "Forensics",
    });

    // Reset form when dialog opens
    if (open && initialType && formData.type !== initialType) {
        setFormData(prev => ({ ...prev, type: initialType }));
        setUploadStatus('idle');
        setUploadedFile(null);
        setUploadedFileUrl("");
    }

    const addMutation = useMutation({
        mutationFn: async (data: typeof formData) => {
            const response = await fetch(`/api/malware/${malwareId}/artifacts`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to add artifact");
            }
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/malware", malwareId] });
            toast.success("Artifact added successfully!");
            resetForm();
            onOpenChange(false);
        },
        onError: (error: Error) => {
            toast.error(error.message || "Failed to add artifact");
        },
    });

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        setUploadStatus('idle');
        setUploadedFile(file);

        const uploadFormData = new FormData();
        uploadFormData.append("file", file);

        try {
            console.log(`[DEBUG] Uploading file: ${file.name} (${file.type || 'unknown type'})`);

            const response = await fetch(`/api/malware/${malwareId}/upload/file`, {
                method: "POST",
                body: uploadFormData,
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Upload failed");
            }

            const data = await response.json();
            console.log('[DEBUG] Upload response:', data);

            // ✅ Auto-detect type if not set
            const detectedType = formData.type || detectArtifactType(file);

            // ✅ Store uploaded URL separately, don't auto-populate the visible URL field
            setUploadedFileUrl(data.url);

            setFormData(prev => ({
                ...prev,
                // url: keep empty unless user manually enters one
                name: prev.name || file.name,
                type: detectedType,
                mimeType: data.mimetype || file.type, // ✅ Store MIME type
            }));

            setUploadStatus('success');
            toast.success("File uploaded successfully");
        } catch (error) {
            console.error('[ERROR] Upload failed:', error);
            setUploadStatus('error');
            setUploadedFile(null);
            toast.error(error instanceof Error ? error.message : "Failed to upload file");
        } finally {
            setIsUploading(false);
            // Don't clear file input to preserve the file reference
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const finalType = formData.type === "Other" ? formData.customType : formData.type;

        if (!finalType || !formData.name) {
            toast.error("Type and name are required");
            return;
        }

        // ✅ Use manual URL if provided, otherwise use uploaded file URL, otherwise empty (null allowed)
        const finalUrl = formData.url.trim() || uploadedFileUrl || "";

        const payload = { ...formData, type: finalType, url: finalUrl };
        delete (payload as any).customType;

        console.log('[DEBUG] Submitting artifact:', payload);
        addMutation.mutate(payload);
    };

    const resetForm = () => {
        setFormData({ type: "", customType: "", name: "", description: "", url: "", mimeType: "", category: "Forensics" });
        setUploadStatus('idle');
        setUploadedFile(null);
        setUploadedFileUrl("");
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // ✅ Generate preview for uploaded file
    const renderPreview = () => {
        if (!uploadedFile || !uploadedFileUrl) return null;

        const mimeType = formData.mimeType || uploadedFile.type;

        // Image preview
        if (isImageMimeType(mimeType)) {
            return (
                <div className="mt-4 border rounded-md p-4 bg-muted/30">
                    <Label className="text-xs text-muted-foreground mb-2 block">Preview</Label>
                    <img
                        src={uploadedFileUrl}
                        alt="Preview"
                        className="max-h-48 rounded object-contain mx-auto"
                        onError={() => {
                            console.error('Preview image failed to load');
                            toast.error("Preview failed to load");
                        }}
                    />
                </div>
            );
        }

        // Document preview
        if (isDocumentMimeType(mimeType)) {
            return (
                <div className="mt-4 border rounded-md p-4 bg-muted/30">
                    <Label className="text-xs text-muted-foreground mb-2 block">Document Ready</Label>
                    <div className="flex items-center gap-2 text-sm text-foreground">
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        <span>{uploadedFile.name}</span>
                        <span className="text-muted-foreground">
                            ({(uploadedFile.size / 1024).toFixed(1)} KB)
                        </span>
                    </div>
                </div>
            );
        }

        // Generic file preview
        return (
            <div className="mt-4 border rounded-md p-4 bg-muted/30">
                <Label className="text-xs text-muted-foreground mb-2 block">File Ready</Label>
                <div className="flex items-center gap-2 text-sm text-foreground">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span>{uploadedFile.name}</span>
                </div>
            </div>
        );
    };

    return (
        <Dialog open={open} onOpenChange={(isOpen) => {
            if (!isOpen) resetForm();
            onOpenChange(isOpen);
        }}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
                <DialogHeader>
                    <DialogTitle>Add Artifact</DialogTitle>
                    <DialogDescription>
                        Add a malware artifact (screenshot, sample, config, document, etc.)
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto flex-1 pr-2">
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

                    {/* File Upload Section */}
                    <div className="space-y-2">
                        <Label>File Upload (Optional)</Label>
                        <div className="space-y-2">
                            <div className="flex gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                >
                                    {isUploading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                            Uploading...
                                        </>
                                    ) : (
                                        <>
                                            <UploadIcon className="w-4 h-4 mr-2" />
                                            Select File
                                        </>
                                    )}
                                </Button>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    onChange={handleFileSelect}
                                    accept="image/*,.pdf,.docx,.doc,.xlsx,.xls,.txt,.json,.xml,.exe,.dll,.bin,.dmp,.cfg,.ini"
                                />
                            </div>

                            {/* Upload Status */}
                            {uploadStatus === 'success' && uploadedFileUrl && (
                                <div className="flex items-center gap-2 text-sm text-green-500">
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>File uploaded successfully</span>
                                </div>
                            )}
                            {uploadStatus === 'error' && (
                                <div className="flex items-center gap-2 text-sm text-destructive">
                                    <AlertCircle className="w-4 h-4" />
                                    <span>Upload failed - please try again</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* ✅ Preview Section */}
                    {renderPreview()}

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
                        <Label>Description</Label>
                        <Textarea
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Optional description"
                            rows={2}
                        />
                    </div>



                    <div className="sticky bottom-0 bg-background pt-4 pb-2 border-t mt-4">
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    resetForm();
                                    onOpenChange(false);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={addMutation.isPending || isUploading}
                            >
                                {addMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                Add Artifact
                            </Button>
                        </DialogFooter>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}


// ============================================
// ADD BEHAVIOR DIALOG
// ============================================
export interface AddBehaviorDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    malwareId: string;
}

export function AddBehaviorDialog({ open, onOpenChange, malwareId }: AddBehaviorDialogProps) {
    const queryClient = useQueryClient();
    const [behaviors, setBehaviors] = useState([
        { phase: "Execution", value: "", description: "", evidence: "", platform: "Windows", detectionPriority: "Medium" }
    ]);

    const addMutation = useMutation({
        mutationFn: async (data: any[]) => {
            const response = await fetch(`/api/malware/${malwareId}/behavior-traits`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(data),
            });
            if (!response.ok) throw new Error("Failed to add behavioral traits");
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [`/api/malware/${malwareId}`] });
            toast.success("Behavioral traits added successfully!");
            setBehaviors([{ phase: "Execution", value: "", description: "", evidence: "", platform: "Windows", detectionPriority: "Medium" }]);
            onOpenChange(false);
        },
        onError: () => {
            toast.error("Failed to add behavioral traits");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const validBehaviors = behaviors.filter(b => b.value && b.description);

        if (validBehaviors.length === 0) {
            toast.error("At least one behavior with Value and Description is required");
            return;
        }

        addMutation.mutate(validBehaviors);
    };

    const addRow = () => {
        setBehaviors([...behaviors, { phase: "Execution", value: "", description: "", evidence: "", platform: "Windows", detectionPriority: "Medium" }]);
    };

    const removeRow = (index: number) => {
        setBehaviors(behaviors.filter((_, i) => i !== index));
    };

    const updateBehavior = (index: number, field: string, value: string) => {
        const updated = [...behaviors];
        updated[index] = { ...updated[index], [field]: value };
        setBehaviors(updated);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-background/95 backdrop-blur-md border border-border/50">
                <DialogHeader>
                    <DialogTitle className="text-neon-cyan">Add Behavioral Traits</DialogTitle>
                    <DialogDescription>
                        Add SOC-actionable behavioral traits aligned with the kill chain.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {behaviors.map((behavior, index) => (
                        <div key={index} className="p-4 border border-border/50 rounded-md space-y-3 bg-muted/10">
                            <div className="flex justify-between items-center">
                                <h4 className="font-medium text-neon-cyan">Behavior #{index + 1}</h4>
                                {behaviors.length > 1 && (
                                    <Button type="button" variant="ghost" size="icon" onClick={() => removeRow(index)} className="hover:text-destructive">
                                        <X className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                <div className="space-y-2">
                                    <Label>Kill Chain Phase *</Label>
                                    <Select value={behavior.phase} onValueChange={(value) => updateBehavior(index, "phase", value)}>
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
                                        value={behavior.value}
                                        onChange={(e) => updateBehavior(index, "value", e.target.value)}
                                        placeholder="e.g. certutil -urlcache"
                                        className="font-mono text-xs bg-background/50 border-border/50"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Detection Priority</Label>
                                    <Select value={behavior.detectionPriority} onValueChange={(value) => updateBehavior(index, "detectionPriority", value)}>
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
                                    value={behavior.description}
                                    onChange={(e) => updateBehavior(index, "description", e.target.value)}
                                    placeholder="Brief explanation of the behavior"
                                    className="bg-background/50 border-border/50"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div className="space-y-2">
                                    <Label>Evidence (Log/Artifact/Event ID)</Label>
                                    <Textarea
                                        value={behavior.evidence}
                                        onChange={(e) => updateBehavior(index, "evidence", e.target.value)}
                                        placeholder="e.g. Event ID 4688, C:\Temp\file.exe"
                                        className="font-mono text-xs h-20 bg-background/50 border-border/50"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Platform</Label>
                                    <Select value={behavior.platform} onValueChange={(value) => updateBehavior(index, "platform", value)}>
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
                            </div>
                        </div>
                    ))}

                    <Button type="button" variant="outline" onClick={addRow} className="w-full border-dashed hover:bg-muted/50">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Another Behavior
                    </Button>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={addMutation.isPending} className="bg-neon-cyan text-black hover:bg-neon-cyan/90">
                            {addMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Save Behaviors
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}