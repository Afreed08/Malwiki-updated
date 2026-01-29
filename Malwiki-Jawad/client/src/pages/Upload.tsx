// client/src/pages/Upload.tsx - FIXED VERSION
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { Upload as UploadIcon, FileText, Zap, Shield, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CyberBackground } from "@/components/cyber/CyberBackground";
import { UploadBox, ParsedDataPreview } from "@/components/cyber/UploadBox";
import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

interface ParsedReportData {
  familyName: string;
  aliases: string[];
  category: string;
  description: string;
  threatScore: number;
  behaviorSeverity: number;
  firstSeen: string;
  lastSeen: string;
  platforms: string[];
  capabilities: string[];
  tags: string[];
  overview: string;
  behaviorSummary: string;
  networkActivity: string;
  iocs: Array<{
    type: string;
    value: string;
    description?: string;
  }>;
  mitreTechniques: Array<{
    techniqueId: string;
    techniqueName: string;
    tactic: string;
    description?: string;
  }>;
  rawReport: string;
}

const FEATURES = [
  {
    icon: FileText,
    title: "Multi-Format Support",
    description: "Upload .docx or .pdf malware analysis reports",
  },
  {
    icon: Zap,
    title: "Automated Extraction",
    description: "AI-powered parsing of IOCs, hashes, and behaviors",
  },
  {
    icon: Shield,
    title: "Instant Profiles",
    description: "Generate comprehensive malware profiles automatically",
  },
];

function convertParsedData(pythonData: any): ParsedReportData {
  return {
    familyName: pythonData.familyName || pythonData.family_name,
    aliases: pythonData.aliases || [],
    category: pythonData.category,
    description: pythonData.description,
    threatScore: pythonData.threatScore || pythonData.threat_score,
    behaviorSeverity: pythonData.behaviorSeverity || pythonData.behavior_severity,
    firstSeen: pythonData.firstSeen || pythonData.first_seen,
    lastSeen: pythonData.lastSeen || pythonData.last_seen,
    platforms: pythonData.platforms || [],
    capabilities: pythonData.capabilities || [],
    tags: pythonData.tags || [],
    overview: pythonData.overview,
    behaviorSummary: pythonData.behaviorSummary || pythonData.behavior_summary,
    networkActivity: pythonData.networkActivity || pythonData.network_activity,
    iocs: pythonData.iocs || [],
    mitreTechniques: (pythonData.mitreTechniques || pythonData.mitre_techniques || []).map((mt: any) => ({
      techniqueId: mt.techniqueId || mt.technique_id,
      techniqueName: mt.techniqueName || mt.technique_name,
      tactic: mt.tactic,
      description: mt.description,
    })),
    rawReport: pythonData.rawReport || pythonData.raw_report_text,
  };
}

export default function Upload() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, isAdmin, isLoading, token } = useAuth();
  const [parsedData, setParsedData] = useState<ParsedReportData | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [createdMalwareId, setCreatedMalwareId] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAdmin) {
      toast({
        title: "Access Denied",
        description: "This page is only accessible to administrators.",
        variant: "destructive",
      });
      setLocation("/");
    }
  }, [isAdmin, isLoading, setLocation, toast]);

  // FIXED: Single upload mutation that creates everything
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      console.log('[Upload] Starting upload for file:', file.name);

      const formData = new FormData();
      formData.append("file", file);

      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      try {
        const response = await fetch("/api/upload", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

        clearInterval(progressInterval);
        setUploadProgress(100);

        if (!response.ok) {
          if (response.status === 401 || response.status === 403) {
            throw new Error("Unauthorized. Admin access required.");
          }
          const errorData = await response.json();
          throw new Error(errorData.details || "Upload failed");
        }

        const result = await response.json();
        console.log('[Upload] Server response:', result);

        return result;
      } catch (error) {
        clearInterval(progressInterval);
        throw error;
      }
    },
    onSuccess: (data) => {
      console.log('[Upload] Success! Malware ID:', data.malwareId);
      console.log('[Upload] Artifacts created:', data.artifactsCreated);
      console.log('[Upload] IOCs created:', data.iocsCreated);
      console.log('[Upload] MITRE techniques created:', data.mitreCreated);

      // Store the malware ID
      setCreatedMalwareId(data.malwareId);

      // Convert and display parsed data
      const convertedData = convertParsedData(data.parsedData);
      setParsedData(convertedData);

      toast({
        title: "✅ Malware Profile Created!",
        description: `${convertedData.familyName} profile created with ${data.artifactsCreated} artifacts, ${data.iocsCreated} IOCs, and ${data.mitreCreated} MITRE techniques.`,
      });
    },
    onError: (error: Error) => {
      console.error('[Upload] Error:', error);
      setUploadProgress(0);
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload and parse the report.",
        variant: "destructive",
      });
    },
  });

  const handleUpload = async (file: File) => {
    console.log('[Upload] handleUpload called with file:', file.name);
    setUploadProgress(0);
    setParsedData(null);
    setCreatedMalwareId(null);
    await uploadMutation.mutateAsync(file);
  };

  // FIXED: Just navigate to the profile, don't create it again
  const handleViewProfile = () => {
    if (!createdMalwareId) {
      console.error('[Upload] No malware ID available!');
      toast({
        title: "Error",
        description: "Malware ID not found. Please try uploading again.",
        variant: "destructive",
      });
      return;
    }

    console.log('[Upload] Navigating to malware profile:', createdMalwareId);

    // Invalidate queries to ensure fresh data
    queryClient.invalidateQueries({ queryKey: ["/api/malware"] });
    queryClient.invalidateQueries({ queryKey: ["/api/malware", createdMalwareId] });

    // Navigate to the profile
    setLocation(`/malware/${createdMalwareId}`);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <CyberBackground variant="grid" intensity="low" />
        <div className="relative text-center">
          <div className="relative inline-block">
            <Shield className="w-16 h-16 text-neon-cyan animate-pulse" />
            <div className="absolute inset-0 blur-xl bg-neon-cyan/30 animate-pulse" />
          </div>
          <p className="mt-4 text-muted-foreground">Verifying access...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <CyberBackground variant="particles" intensity="medium" />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative text-center max-w-md p-8 glass-card rounded-lg border border-red-500/20"
        >
          <div className="relative inline-block mb-4">
            <AlertTriangle className="w-16 h-16 text-red-400" />
            <div className="absolute inset-0 blur-xl bg-red-400/30" />
          </div>
          <h1 className="text-2xl font-display font-bold text-red-400 mb-2">
            Access Denied
          </h1>
          <p className="text-muted-foreground mb-6">
            This page is only accessible to administrators.
          </p>
          <Button
            onClick={() => setLocation("/")}
            variant="outline"
            className="border-neon-cyan/50 text-neon-cyan hover:bg-neon-cyan/10"
          >
            Return to Home
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-20">
      <CyberBackground variant="grid" intensity="low" />

      <div className="relative content-container py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-neon-purple/10 border border-neon-purple/30 mb-4 relative">
            <UploadIcon className="w-8 h-8 text-neon-purple" />
            <div className="absolute -top-2 -right-2">
              <Badge variant="outline" className="text-xs border-neon-purple/50 text-neon-purple">
                Admin
              </Badge>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl font-display font-bold text-foreground mb-2">
            Automated Malware Parser
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Upload your malware analysis report and let our AI-powered engine
            extract indicators of compromise automatically.
          </p>

          <div className="flex items-center justify-center gap-2 mt-4">
            <Badge variant="outline" className="text-neon-cyan border-neon-cyan/30">
              Supports DOCX & PDF formats
            </Badge>
            <Badge variant="outline" className="text-neon-purple border-neon-purple/30">
              Admin Only
            </Badge>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-12"
        >
          <UploadBox
            onUpload={handleUpload}
            isUploading={uploadMutation.isPending}
            uploadProgress={uploadProgress}
          />
        </motion.div>

        {/* FIXED: Show preview with "View Profile" button instead of "Create Profile" */}
        {parsedData && createdMalwareId && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-12"
          >
            <ParsedDataPreview
              data={parsedData}
              onCreateProfile={handleViewProfile} // This now just navigates
              isCreating={false} // Never show loading since profile is already created
            />
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="text-xl font-display font-semibold text-foreground text-center mb-6">
            How It Works
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className="glass-card rounded-md p-6 text-center"
                >
                  <div className="w-12 h-12 rounded-full bg-neon-cyan/10 border border-neon-cyan/30 flex items-center justify-center mx-auto mb-4">
                    <Icon className="w-6 h-6 text-neon-cyan" />
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </motion.div>
              );
            })}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-12 glass-card rounded-md p-6"
        >
          <h3 className="font-semibold text-foreground mb-4">Extraction Pipeline</h3>

          <div className="space-y-4">
            {[
              { step: 1, title: "Document Parsing", description: "Extract text and images from uploaded document" },
              { step: 2, title: "Pattern Recognition", description: "Identify hashes, IPs, domains, and registry keys" },
              { step: 3, title: "Behavior Analysis", description: "Analyze behavioral patterns and MITRE techniques" },
              { step: 4, title: "Profile Generation", description: "Create comprehensive malware family profile with artifacts" },
            ].map((item, index) => (
              <div key={item.step} className="flex items-start gap-4 relative">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-neon-cyan/10 border border-neon-cyan/30 flex items-center justify-center relative z-10">
                  <span className="text-sm font-semibold text-neon-cyan">{item.step}</span>
                </div>
                <div className="flex-1 pt-1">
                  <h4 className="font-medium text-foreground">{item.title}</h4>
                  <p className="text-sm text-muted-foreground">{item.description}</p>
                </div>
                {index < 3 && (
                  <div className="absolute left-4 top-10 w-px h-8 bg-gradient-to-b from-neon-cyan/50 to-transparent" />
                )}
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-8 text-center"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neon-purple/5 border border-neon-purple/20">
            <Shield className="w-4 h-4 text-neon-purple" />
            <span className="text-sm text-muted-foreground">
              Logged in as <span className="text-neon-purple font-medium">{user?.username}</span>
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}