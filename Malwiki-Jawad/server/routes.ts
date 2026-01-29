// server/routes.ts - FIXED VERSION WITH CJS COMPATIBILITY
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { azureStorage } from "./azureStorage";
import { insertMalwareFamilySchema, insertIOCSchema, insertMitreTechniqueSchema, insertArtifactSchema, insertDecryptorSchema, insertBehavioralTraitSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import fs from "fs";
import path from "path";
import os from "os";
import express from "express";
import { fileURLToPath } from "url";
import { loginSchema, signupSchema } from "@shared/schema";
import { spawn } from "child_process";
import { authenticateToken, requireAdmin, hashPassword, verifyPassword, generateToken, type AuthRequest } from "./auth";

interface ParsedArtifact {
  type: string;
  filename?: string;
  name?: string;
  data?: string;
  description?: string | null;
  mime_type?: string;
  mimeType?: string;
  url?: string;
}

interface ParsedIOC {
  type: string;
  value: string;
  description?: string | null;
}

interface ParsedMitreTechnique {
  technique_id?: string;
  techniqueId?: string;
  technique_name?: string;
  techniqueName?: string;
  tactic: string;
  description?: string | null;
}

// ✅ FIX: Handle both ESM and CJS environments
let __dirname: string;
let __filename: string;

if (typeof import.meta !== 'undefined' && import.meta.url) {
  // ESM environment
  __filename = fileURLToPath(import.meta.url);
  __dirname = path.dirname(__filename);
} else {
  // CJS environment - use global __dirname which exists in CJS
  // @ts-ignore - __dirname exists in CJS but TypeScript doesn't know that
  __dirname = typeof globalThis.__dirname !== 'undefined' ? globalThis.__dirname : process.cwd();
  // @ts-ignore
  __filename = typeof globalThis.__filename !== 'undefined' ? globalThis.__filename : '';
}

async function convertArtifactToSchema(artifact: ParsedArtifact, malwareId: string) {
  console.log('[DEBUG] Converting artifact:', {
    type: artifact.type,
    filename: artifact.filename || artifact.name,
    hasData: !!artifact.data,
    hasUrl: !!artifact.url,
    mimeType: artifact.mime_type || artifact.mimeType
  });

  let finalUrl: string | null = null;

  // ✅ FIX 1: Check if artifact already has an Azure URL
  if (artifact.url && artifact.url.includes('blob.core.windows.net')) {
    finalUrl = artifact.url;
    console.log('[DEBUG] ✓ Using existing Azure URL:', finalUrl.substring(0, 100));

    // Refresh the SAS token to ensure it's valid
    const refreshedUrl = azureStorage.refreshSasUrl(finalUrl);
    if (refreshedUrl) {
      finalUrl = refreshedUrl;
      console.log('[DEBUG] ✓ Refreshed SAS token');
    }
  }
  // ✅ FIX 2: If artifact has data (base64), upload to Azure
  else if (artifact.data) {
    const cleanData = artifact.data.trim();

    // Extract base64 content and mime type
    let base64Data = cleanData;
    let mimeType = artifact.mime_type || artifact.mimeType || 'image/png';

    // Handle data URI format
    if (cleanData.startsWith('data:')) {
      const matches = cleanData.match(/^data:([^;]+);base64,(.+)$/);
      if (matches) {
        mimeType = matches[1];
        base64Data = matches[2];
      }
    }

    // Remove any whitespace/newlines
    base64Data = base64Data.replace(/[\r\n\s]/g, '');

    // Generate a filename
    const timestamp = Date.now();
    const extension = mimeType.split('/')[1] || 'png';
    const filename = artifact.filename || artifact.name || `artifact-${timestamp}.${extension}`;

    console.log('[DEBUG] Uploading to Azure:', {
      filename,
      mimeType,
      dataLength: base64Data.length
    });

    try {
      // ✅ Upload to Azure and get URL with SAS token
      const azureUrl = await azureStorage.uploadBase64Artifact(
        malwareId,
        filename,
        base64Data,
        mimeType
      );

      if (azureUrl) {
        finalUrl = azureUrl;
        console.log('[DEBUG] ✓ Uploaded to Azure successfully');
        console.log('[DEBUG] ✓ Azure URL:', azureUrl.substring(0, 100));
      } else {
        console.error('[ERROR] Azure upload returned null');
        return null;
      }
    } catch (error) {
      console.error('[ERROR] Failed to upload to Azure:', error);
      return null;
    }
  }
  // ✅ FIX 3: No data and no URL - skip this artifact
  else {
    console.warn('[WARN] Artifact has no data or URL, skipping:', artifact.filename || artifact.name);
    return null;
  }

  // Validate final URL
  if (!finalUrl) {
    console.warn('[WARN] No valid URL generated, skipping artifact');
    return null;
  }

  // ✅ IMPORTANT: Return the Azure blob URL, NOT base64 data
  const result = {
    type: artifact.type || 'screenshot',
    name: artifact.filename || artifact.name || 'Artifact',
    description: artifact.description || null,
    url: finalUrl, // This should be Azure URL like: https://{account}.blob.core.windows.net/...
  };

  console.log('[DEBUG] ✓ Artifact converted successfully');
  console.log('[DEBUG] ✓ Final URL type:', finalUrl.startsWith('https://') ? 'Azure' : 'Other');

  return result;
}

const uploadsDir = path.join(__dirname, "..", "uploads");
const parsedDir = path.join(__dirname, "..", "parsed");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(parsedDir)) {
  fs.mkdirSync(parsedDir, { recursive: true });
}

const tempDir = path.join(os.tmpdir(), 'malware-uploads');
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

const reportUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, tempDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname);
      if (ext !== ".docx" && ext !== ".pdf") {
        cb(new Error("Only .docx and .pdf files are allowed"), "");
      } else {
        cb(null, uniqueSuffix + ext);
      }
    },
  }),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

const artifactUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, tempDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      const ext = path.extname(file.originalname);
      cb(null, uniqueSuffix + ext);
    },
  }),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

function runPythonParser(filePath: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const possiblePaths = [
      path.join(__dirname, "..", "malware_parser.py"),
      path.join(process.cwd(), "malware_parser.py"),
      path.join(__dirname, "..", "..", "malware_parser.py"),
    ];

    let pythonScript: string | null = null;
    for (const scriptPath of possiblePaths) {
      if (fs.existsSync(scriptPath)) {
        pythonScript = scriptPath;
        console.log(`[*] Found Python script at: ${scriptPath}`);
        break;
      }
    }

    if (!pythonScript) {
      console.error("❌ Python parser script not found");
      return reject(new Error("Python parser script not found"));
    }

    // Use venv Python on Linux/production, fallback to system Python on Windows/dev
    const pythonPath = process.platform === 'win32'
      ? "python"
      : path.join(process.cwd(), ".venv", "bin", "python");

    let pythonProcess: any = null;

    try {
      pythonProcess = spawn(pythonPath, [pythonScript, filePath]);
      console.log(`[*] Using Python: ${pythonPath}`);
    } catch (error) {
      console.error(`[!] Failed to spawn Python at ${pythonPath}:`, error);
      return reject(new Error("Failed to start Python"));
    }

    if (!pythonProcess) {
      return reject(new Error("Failed to start Python"));
    }

    let output = "";
    let errorOutput = "";

    pythonProcess.stdout.on("data", (data: Buffer) => {
      output += data.toString();
    });

    pythonProcess.stderr.on("data", (data: Buffer) => {
      errorOutput += data.toString();
    });

    pythonProcess.on("close", async (code: number) => {
      if (code !== 0) {
        return reject(new Error(`Python parser failed: ${errorOutput} \nOutput: ${output}`));
      }

      try {
        const reportIdMatch = output.match(/Report ID: ([a-f0-9]+)/);
        if (!reportIdMatch) {
          return reject(new Error("Failed to extract report ID"));
        }

        const reportId = reportIdMatch[1];

        const jsonFilePath = path.join(tempDir, `parsed_${reportId}.json`);
        const altJsonPath = path.join(process.cwd(), `parsed_${reportId}.json`);

        let jsonData: string;
        let actualPath: string;

        if (fs.existsSync(jsonFilePath)) {
          actualPath = jsonFilePath;
        } else if (fs.existsSync(altJsonPath)) {
          actualPath = altJsonPath;
        } else {
          return reject(new Error(`Parsed JSON file not found`));
        }

        jsonData = fs.readFileSync(actualPath, "utf-8");
        const parsedResult = JSON.parse(jsonData);

        await azureStorage.uploadParsedReport(reportId, parsedResult);

        try {
          fs.unlinkSync(actualPath);
          console.log(`[✓] Cleaned up local JSON file`);
        } catch (e) {
          console.warn("Failed to cleanup JSON file:", e);
        }

        resolve(parsedResult);
      } catch (error: any) {
        reject(new Error(`Failed to read parsed data: ${error.message}`));
      }
    });

    pythonProcess.on("error", (error: Error) => {
      reject(new Error(`Failed to start Python parser: ${error.message}`));
    });
  });
}

function convertParsedDataToSchema(parsedData: any) {
  const pd = parsedData.parsed_data;

  return {
    familyName: pd.family_name || "Unknown Malware",
    aliases: pd.aliases || [],
    category: pd.category || "Unknown",
    description: pd.description || pd.behavior_summary || "",
    threatScore: pd.threat_score || 50,
    behaviorSeverity: pd.behavior_severity || 50,
    firstSeen: pd.first_seen || new Date().toISOString().split("T")[0],
    lastSeen: pd.last_seen || new Date().toISOString().split("T")[0],
    platforms: pd.platforms || ["Windows"],
    capabilities: pd.capabilities || [],
    tags: pd.tags || [],
    overview: pd.overview || "",
    behaviorSummary: pd.behavior_summary || "",
    networkActivity: pd.network_activity || "",
    iocs: (pd.iocs || []).map((ioc: ParsedIOC) => ({
      type: ioc.type,
      value: ioc.value,
      description: ioc.description || null,
    })),
    mitreTechniques: (pd.mitre_techniques || []).map((mt: ParsedMitreTechnique) => ({
      techniqueId: mt.technique_id || mt.techniqueId || '',
      techniqueName: mt.technique_name || mt.techniqueName || '',
      tactic: mt.tactic,
      description: mt.description || null,
    })),
    artifacts: pd.artifacts || [],
    rawReport: pd.raw_report_text || null,
    executionFlow: pd.execution_flow || [],
    attackProgression: pd.attack_progression || "",
    behavioralTraits: (pd.behavior_traits || []).map((bt: any) => ({
      phase: bt.phase,
      value: bt.value,
      description: bt.description,
      evidence: bt.evidence || null,
      platform: bt.platform || null,
      preconditions: bt.preconditions || null,
      relatedIOCs: bt.related_iocs || null,
      mitreTechniqueId: bt.mitre_technique_id || null,
      mitreTechniqueName: bt.mitre_technique_name || null,
      detectionPriority: bt.detection_priority || "Medium",
    })),
  };
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.use("/uploads", express.static(uploadsDir));

  // Generic file upload endpoint for artifacts
  app.post("/api/malware/:malwareId/upload/file", artifactUpload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      const malwareId = req.params.malwareId;

      const malware = await storage.getMalwareById(malwareId);
      if (!malware) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ error: "Malware not found" });
      }

      console.log(`[DEBUG] Uploading file to Azure: ${req.file.originalname}`);

      const azureUrl = await azureStorage.uploadFile(
        `artifacts/${malwareId}`,
        req.file.originalname,
        req.file.path
      );

      // Clean up temp file
      fs.unlinkSync(req.file.path);

      if (azureUrl) {
        console.log(`[✓] File uploaded successfully to: ${azureUrl}`);
        res.json({
          url: azureUrl,
          filename: req.file.originalname,
          size: req.file.size,
          mimetype: req.file.mimetype
        });
      } else {
        console.error('[ERROR] Azure upload returned no URL');
        res.status(500).json({
          error: "Failed to upload to Azure. Check Azure storage configuration."
        });
      }
    } catch (error) {
      console.error("File upload error:", error);
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({
        error: "File upload failed",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });


  // Upload and parse report
  app.post("/api/upload", authenticateToken, requireAdmin, reportUpload.single("file"), async (req, res) => {
    let uploadedFilePath: string | undefined;

    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      uploadedFilePath = req.file.path;
      console.log(`[*] Processing uploaded file: ${req.file.filename}`);

      const parsedResult = await runPythonParser(uploadedFilePath);
      console.log("[✓] Python parser completed successfully");

      const parsedData = convertParsedDataToSchema(parsedResult);
      console.log(`[*] Converted data for malware: ${parsedData.familyName}`);

      const malware = await storage.createMalware({
        name: parsedData.familyName,
        aliases: parsedData.aliases,
        category: parsedData.category,
        description: parsedData.description,
        threatScore: parsedData.threatScore,
        behaviorSeverity: parsedData.behaviorSeverity,
        firstSeen: parsedData.firstSeen,
        lastSeen: parsedData.lastSeen,
        platforms: parsedData.platforms,
        capabilities: parsedData.capabilities,
        tags: parsedData.tags,
        overview: parsedData.overview,
        behaviorSummary: parsedData.behaviorSummary,
        networkActivity: parsedData.networkActivity,
        rawReport: parsedData.rawReport,
        executionFlow: (parsedData as any).executionFlow || [],
        attackProgression: (parsedData as any).attackProgression || "",
      });

      console.log(`[✓] Malware entry created with ID: ${malware.id}`);

      if (parsedData.iocs && parsedData.iocs.length > 0) {
        const iocsToCreate = parsedData.iocs.map((ioc: any) => ({
          type: ioc.type,
          value: ioc.value,
          description: ioc.description || null,
          malwareId: malware.id,
        }));
        const createdIOCs = await storage.createManyIOCs(iocsToCreate);
        console.log(`[✓] Created ${createdIOCs.length} IOCs`);
      }

      if (parsedData.mitreTechniques && parsedData.mitreTechniques.length > 0) {
        const techniquesToCreate = parsedData.mitreTechniques.map((tech: any) => ({
          techniqueId: tech.techniqueId,
          techniqueName: tech.techniqueName,
          tactic: tech.tactic,
          description: tech.description || null,
          malwareId: malware.id,
        }));
        const createdTechniques = await storage.createManyMitreTechniques(techniquesToCreate);
        console.log(`[✓] Created ${createdTechniques.length} MITRE techniques`);
      }

      if ((parsedData as any).behavioralTraits && (parsedData as any).behavioralTraits.length > 0) {
        const traitsToCreate = (parsedData as any).behavioralTraits.map((trait: any) => ({
          ...trait,
          malwareId: malware.id,
        }));
        const createdTraits = await storage.createManyBehavioralTraits(traitsToCreate);
        console.log(`[✓] Created ${createdTraits.length} behavioral traits`);
      }

      let artifactsCreated = 0;
      let artifactsSkipped = 0;
      if (parsedData.artifacts && parsedData.artifacts.length > 0) {
        console.log(`[*] Processing ${parsedData.artifacts.length} artifacts...`);

        for (let i = 0; i < parsedData.artifacts.length; i++) {
          const artifact = parsedData.artifacts[i];

          try {
            const convertedArtifact = await convertArtifactToSchema(artifact, malware.id);

            if (!convertedArtifact || !convertedArtifact.url) {
              console.warn(`[!] Skipping artifact ${i + 1}: No URL/data available`);
              artifactsSkipped++;
              continue;
            }

            const createdArtifact = await storage.createArtifact({
              type: convertedArtifact.type,
              name: convertedArtifact.name,
              description: convertedArtifact.description,
              url: convertedArtifact.url,
              malwareId: malware.id,
            });

            artifactsCreated++;
            console.log(`[✓] Created artifact ${i + 1}: ${convertedArtifact.name}`);
          } catch (artifactError: any) {
            console.error(`[✗] Failed to create artifact ${i + 1}:`, artifactError.message);
            artifactsSkipped++;
          }
        }
      }

      if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
        try {
          fs.unlinkSync(uploadedFilePath);
          console.log(`[✓] Cleaned up uploaded file`);
        } catch (cleanupError) {
          console.warn("Failed to cleanup uploaded file:", cleanupError);
        }
      }

      res.json({
        success: true,
        malwareId: malware.id,
        parsedData: parsedData,
        pythonReportId: parsedResult.report_id,
        artifactsCreated: artifactsCreated,
        artifactsSkipped: artifactsSkipped,
        artifactsTotal: parsedData.artifacts?.length || 0,
        iocsCreated: parsedData.iocs?.length || 0,
        mitreCreated: parsedData.mitreTechniques?.length || 0,
      });
    } catch (error: any) {
      console.error("❌ Error processing upload:", error);

      if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
        try {
          fs.unlinkSync(uploadedFilePath);
        } catch (cleanupError) {
          console.error("Failed to cleanup file:", cleanupError);
        }
      }

      res.status(500).json({
        error: "Failed to process upload",
        details: error.message,
      });
    }
  });

  app.get("/api/upload/:id", async (req, res) => {
    try {
      const report = await storage.getUploadReportById(req.params.id);
      if (!report) {
        return res.status(404).json({ error: "Report not found" });
      }
      res.json(report);
    } catch (error) {
      console.error("Error fetching report:", error);
      res.status(500).json({ error: "Failed to fetch report" });
    }
  });

  app.get("/api/malware", async (req, res) => {
    try {
      const filters = {
        search: req.query.search as string | undefined,
        category: req.query.category as string | undefined,
        severity: req.query.severity as string | undefined,
        platform: req.query.platform as string | undefined,
        year: req.query.year as string | undefined,
      };

      const malware = await storage.getAllMalware(filters);
      res.json(malware);
    } catch (error) {
      console.error("Error fetching malware:", error);
      res.status(500).json({ error: "Failed to fetch malware" });
    }
  });

  app.post("/api/malware", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const malware = await storage.createMalware(req.body);
      res.status(201).json(malware);
    } catch (error) {
      console.error("Error creating malware:", error);
      res.status(500).json({ error: "Failed to create malware" });
    }
  });

  // ========================================
  // DECRYPTOR RECOMMENDATION & ADMIN ROUTES
  // ========================================

  // GET: Recommend decryptors by malware family name
  app.get(
    "/api/malware/recommend/:malwareFamily",
    authenticateToken,
    async (req, res) => {
      try {
        const { malwareFamily } = req.params;
        console.log(`[*] Recommending decryptors for: ${malwareFamily}`);

        // ✅ LAZY IMPORT
        const { recommendDecryptor } = await import(
          "./agents/decryptorAgent"
        );

        const result = await recommendDecryptor(malwareFamily);
        res.json(result);
      } catch (error) {
        console.error("Recommend decryptor error:", error);
        res.status(500).json({ error: "Failed to recommend decryptors" });
      }
    }
  );

  // ✅ FIXED: Remove authenticateToken requirement - this is a public read endpoint
  app.get(
    "/api/malware/:id/ai-decryptor-recommendations",
    async (req, res) => {
      try {
        const { id } = req.params;
        console.log(`[*] Fetching AI decryptor recommendations for malware ID: ${id}`);

        // Get malware to find family name
        const malware = await storage.getMalwareById(id);
        if (!malware) {
          return res.status(404).json({ error: "Malware not found" });
        }

        // ✅ LAZY IMPORT
        const { recommendDecryptor } = await import(
          "./agents/decryptorAgent"
        );

        const result = await recommendDecryptor(malware.name);
        res.json(result);
      } catch (error) {
        console.error("AI recommendations error:", error);
        res.status(500).json({ 
          error: "Failed to load AI recommendations",
          details: error instanceof Error ? error.message : "Unknown error"
        });
      }
    }
  );

  // POST: Add decryptor (ADMIN only)
  app.post(
    "/api/malware/:malwareId/decryptor",
    authenticateToken,
    requireAdmin,
    async (req: AuthRequest, res) => {
      try {
        const { name, url, description } = req.body;

        // ✅ FIXED: Changed from 'source' and 'link' to 'name' and 'url' to match schema
        if (!name || !url) {
          return res.status(400).json({ error: "Missing required fields: name and url" });
        }

        const decryptor = {
          malwareId: req.params.malwareId,
          name,
          url,
          description: description || undefined, // ✅ FIXED: Use undefined instead of null
        };

        const created = await storage.createDecryptor(decryptor);

        console.log(`[✓] Decryptor added by ${req.user?.username}`);
        res.status(201).json(created);
      } catch (error) {
        console.error("Add decryptor error:", error);
        res.status(500).json({ error: "Failed to add decryptor" });
      }
    }
  );

  // DELETE: Remove decryptor (ADMIN only)
  app.delete(
    "/api/decryptor/:id",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
      try {
        const success = await storage.deleteDecryptor(req.params.id);

        if (!success) {
          return res.status(404).json({ error: "Decryptor not found" });
        }

        console.log(`[✓] Decryptor deleted: ${req.params.id}`);
        res.status(204).send();
      } catch (error) {
        console.error("Delete decryptor error:", error);
        res.status(500).json({ error: "Failed to delete decryptor" });
      }
    }
  );

  app.get("/api/malware/:id/decryptors", async (req, res) => {
    try {
      const decryptors = await storage.getDecryptorsByMalwareId(req.params.id);
      res.json(decryptors);
    } catch (error) {
      console.error("Error fetching decryptors:", error);
      res.status(500).json({ error: "Failed to fetch decryptors" });
    }
  });

  app.post("/api/malware/:id/decryptors", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { name, url, description, key } = req.body;
      if (!name) return res.status(400).json({ error: "Name is required" });

      const decryptor = await storage.createDecryptor({
        malwareId: req.params.id,
        name,
        url: url || null,
        description: description || null,
        key: key || null,
      });
      res.status(201).json(decryptor);
    } catch (error) {
      console.error("Error creating decryptor:", error);
      res.status(500).json({ error: "Failed to create decryptor" });
    }
  });

  app.patch("/api/decryptors/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const updated = await storage.updateDecryptor(req.params.id, req.body);
      if (updated) {
        res.json(updated);
      } else {
        res.status(404).json({ error: "Decryptor not found" });
      }
    } catch (error) {
      console.error("Error updating decryptor:", error);
      res.status(500).json({ error: "Failed to update decryptor" });
    }
  });

  app.delete("/api/decryptors/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const success = await storage.deleteDecryptor(req.params.id);
      if (success) {
        res.status(204).end();
      } else {
        res.status(404).json({ error: "Decryptor not found" });
      }
    } catch (error) {
      console.error("Error deleting decryptor:", error);
      res.status(500).json({ error: "Failed to delete decryptor" });
    }
  });

  app.get("/api/malware/:id", async (req, res) => {
    try {
      const { id } = req.params;

      // Try to fetch by slug first (more common), then fall back to ID
      let malware = await storage.getMalwareBySlug(id);
      if (!malware) {
        malware = await storage.getMalwareById(id);
      }

      if (!malware) {
        return res.status(404).json({ error: "Malware not found" });
      }
      res.json(malware);
    } catch (error) {
      console.error("Error fetching malware:", error);
      res.status(500).json({ error: "Failed to fetch malware" });
    }
  });

  app.post("/api/malware", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertMalwareFamilySchema.parse(req.body);
      const { id, ...dataWithoutId } = validatedData as any;
      const malware = await storage.createMalware(dataWithoutId);
      res.status(201).json(malware);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      console.error("Error creating malware:", error);
      res.status(500).json({ error: "Failed to create malware" });
    }
  });

  // ✅ FIXED: Update malware - ONLY updates main fields, preserves nested data
  app.patch("/api/malware/:id", async (req, res) => {
    try {
      const validatedData = insertMalwareFamilySchema.partial().parse(req.body);
      const malware = await storage.updateMalware(req.params.id, validatedData);

      if (!malware) {
        return res.status(404).json({ error: "Malware not found" });
      }

      console.log(`[✓] Successfully updated malware: ${req.params.id}`);
      res.json(malware);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      console.error("Error updating malware:", error);
      res.status(500).json({ error: "Failed to update malware" });
    }
  });

  app.delete("/api/malware/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const malwareId = req.params.id;
      console.log(`[*] Starting deletion for malware ID: ${malwareId}`);

      // Get the malware to find its family name
      const malware = await storage.getMalwareById(malwareId);
      if (!malware) {
        return res.status(404).json({ error: "Malware not found" });
      }

      const familyName = malware.name;
      console.log(`[*] Deleting all reports for family: ${familyName}`);

      // ✅ FIX 1: Delete artifacts directly associated with this malware ID
      console.log(`[*] Deleting artifacts for malware ID: ${malwareId}`);
      try {
        const directArtifacts = await azureStorage.listBlobs(`artifacts/${malwareId}/`);
        console.log(`[*] Found ${directArtifacts.length} direct artifact(s) for malware ID: ${malwareId}`);

        for (const artifactBlob of directArtifacts) {
          try {
            await azureStorage.deleteBlob(artifactBlob);
            console.log(`[✓] Deleted direct artifact: ${artifactBlob}`);
          } catch (error) {
            console.error(`[✗] Failed to delete artifact ${artifactBlob}:`, error);
          }
        }
      } catch (error) {
        console.error(`[!] Error listing/deleting direct artifacts:`, error);
      }

      // ✅ FIX 2: Find and delete all parsed reports with matching family name
      const allParsedBlobs = await azureStorage.listBlobs("parsed/");
      const reportsToDelete: string[] = [];

      for (const blobName of allParsedBlobs) {
        try {
          const reportId = blobName.replace("parsed/", "").replace(".json", "");
          const parsedData = await azureStorage.downloadParsedReport(reportId);

          if (parsedData && parsedData.parsed_data) {
            const reportFamilyName = parsedData.parsed_data.family_name || "Unknown Malware";

            // If this report matches the family name, mark it for deletion
            if (reportFamilyName === familyName) {
              reportsToDelete.push(reportId);
              console.log(`[*] Found duplicate report to delete: ${reportId}`);
            }
          }
        } catch (error) {
          console.error(`[!] Failed to check ${blobName}:`, error);
        }
      }

      console.log(`[*] Found ${reportsToDelete.length} report(s) to delete for family: ${familyName}`);

      // Delete all reports and their artifacts
      let successCount = 0;
      let failCount = 0;

      for (const reportId of reportsToDelete) {
        try {
          // Delete artifacts for this report (from parsed reports)
          const artifactBlobs = await azureStorage.listBlobs(`artifacts/${reportId}/`);
          console.log(`[*] Deleting ${artifactBlobs.length} artifact(s) for report: ${reportId}`);

          for (const artifactBlob of artifactBlobs) {
            try {
              await azureStorage.deleteBlob(artifactBlob);
              console.log(`[✓] Deleted report artifact: ${artifactBlob}`);
            } catch (error) {
              console.error(`[✗] Failed to delete artifact ${artifactBlob}:`, error);
            }
          }

          // Delete the parsed report
          await azureStorage.deleteBlobWithAllVersions(`parsed/${reportId}.json`);
          console.log(`[✓] Deleted parsed report: ${reportId}`);
          successCount++;
        } catch (error) {
          console.error(`[✗] Failed to delete report ${reportId}:`, error);
          failCount++;
        }
      }

      // ✅ FIX 3: Delete from database (this will cascade delete IOCs, MITRE techniques, artifacts, decryptors)
      const storageDeleted = await storage.deleteMalware(malwareId);

      console.log(`[✓] Deletion complete: ${successCount} reports succeeded, ${failCount} reports failed`);

      res.json({
        success: true,
        message: `Deleted malware family: ${familyName}`,
        directArtifactsDeleted: true,
        reportsDeleted: successCount,
        reportsFailed: failCount,
        totalReports: reportsToDelete.length
      });
    } catch (error) {
      console.error("❌ Error deleting malware:", error);
      res.status(500).json({
        error: "Failed to delete malware",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });





  app.post("/api/malware/:id/iocs", async (req, res) => {
    try {
      const malware = await storage.getMalwareById(req.params.id);
      if (!malware) {
        return res.status(404).json({ error: "Malware not found" });
      }

      const iocs = Array.isArray(req.body) ? req.body : [req.body];
      const validatedIOCs = iocs.map((ioc: ParsedIOC) =>
        insertIOCSchema.parse({ ...ioc, malwareId: req.params.id })
      );

      const createdIOCs = await storage.createManyIOCs(validatedIOCs);
      res.status(201).json(createdIOCs);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      console.error("Error adding IOCs:", error);
      res.status(500).json({ error: "Failed to add IOCs" });
    }
  });

  app.post("/api/malware/:id/mitre", async (req, res) => {
    try {
      const malware = await storage.getMalwareById(req.params.id);
      if (!malware) {
        return res.status(404).json({ error: "Malware not found" });
      }

      const techniques = Array.isArray(req.body) ? req.body : [req.body];
      const validatedTechniques = techniques.map((tech: ParsedMitreTechnique) =>
        insertMitreTechniqueSchema.parse({ ...tech, malwareId: req.params.id })
      );

      const createdTechniques = await storage.createManyMitreTechniques(validatedTechniques);
      res.status(201).json(createdTechniques);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      console.error("Error adding MITRE techniques:", error);
      res.status(500).json({ error: "Failed to add MITRE techniques" });
    }
  });

  app.post("/api/malware/:id/behavior-traits", async (req, res) => {
    try {
      const malware = await storage.getMalwareById(req.params.id);
      if (!malware) {
        return res.status(404).json({ error: "Malware not found" });
      }

      const traits = Array.isArray(req.body) ? req.body : [req.body];
      const validatedTraits = traits.map((trait: any) =>
        insertBehavioralTraitSchema.parse({ ...trait, malwareId: req.params.id })
      );

      const createdTraits = await storage.createManyBehavioralTraits(validatedTraits);
      res.status(201).json(createdTraits);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      console.error("Error adding behavioral traits:", error);
      res.status(500).json({ error: "Failed to add behavioral traits" });
    }
  });

  app.patch("/api/behavioral-traits/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const success = await storage.updateBehavioralTrait(req.params.id, req.body);
      if (!success) {
        return res.status(404).json({ error: "Behavioral trait not found" });
      }
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating behavioral trait:", error);
      res.status(500).json({ error: "Failed to update behavioral trait" });
    }
  });

  app.delete("/api/behavioral-traits/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const success = await storage.deleteBehavioralTrait(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Behavioral trait not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting behavioral trait:", error);
      res.status(500).json({ error: "Failed to delete behavioral trait" });
    }
  });

  // Execution Flow Routes

  app.get("/api/malware/:id/execution-flow", async (req, res) => {
    try {
      const malware = await storage.getMalwareById(req.params.id);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const flow = malware.executionFlow || [];
      // Normalize field names: convert snake_case to camelCase for frontend
      const normalizedFlow = flow.map((node: any) => ({
        id: node.id,
        phase: node.phase,
        action: node.action,
        intent: node.intent,
        evidence: node.evidence || [],
        mitreTechniques: node.mitre_techniques || node.mitreTechniques || [],
        source: node.source || "auto",
        confidence: node.confidence || "medium",
        lastModifiedBy: node.last_modified_by || node.lastModifiedBy,
        lastModifiedAt: node.last_modified_at || node.lastModifiedAt,
        drilldownData: node.drilldownData
      }));
      res.json(normalizedFlow);
    } catch (error) {
      console.error("Error fetching execution flow:", error);
      res.status(500).json({ error: "Failed to fetch execution flow" });
    }
  });

  app.post("/api/malware/:id/execution-flow", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const malwareId = req.params.id;
      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const newFlow = req.body;
      if (!Array.isArray(newFlow)) {
        return res.status(400).json({ error: "Invalid data: execution flow must be an array" });
      }

      // Normalize field names: ensure camelCase for IStorage (which then converts to snake_case if needed)
      const normalizedFlow = newFlow.map((node: any) => {
        const evidence = Array.isArray(node.evidence)
          ? node.evidence.filter((e: any) => e && typeof e === 'string' && e.trim().length > 0)
          : [];

        const mitreTechniques = Array.isArray(node.mitreTechniques || node.mitre_techniques)
          ? (node.mitreTechniques || node.mitre_techniques)
          : [];

        return {
          id: node.id || `node-${Date.now()}-${Math.random()}`,
          phase: node.phase || "Execution",
          action: node.action || "",
          intent: node.intent || "",
          evidence: evidence,
          mitreTechniques: mitreTechniques,
          source: node.source || "admin",
          confidence: node.confidence || "medium",
          lastModifiedBy: node.lastModifiedBy || node.last_modified_by || "admin",
          lastModifiedAt: node.lastModifiedAt || node.last_modified_at || new Date().toISOString(),
          drilldownData: node.drilldownData
        };
      });

      // Get old flow for history
      const oldFlow = malware.executionFlow || [];

      // Update Flow
      const updatedFlow = await storage.updateExecutionFlow(malwareId, normalizedFlow);

      // Convert back to camelCase for response (consistent mapping)
      const responseFlow = updatedFlow.map((node: any) => ({
        id: node.id,
        phase: node.phase,
        action: node.action,
        intent: node.intent,
        evidence: node.evidence || [],
        mitreTechniques: node.mitreTechniques || node.mitre_techniques || [],
        source: node.source || "admin",
        confidence: node.confidence || "medium",
        lastModifiedBy: node.lastModifiedBy || node.last_modified_by,
        lastModifiedAt: node.lastModifiedAt || node.last_modified_at
      }));

      // Log History
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: "BATCH_UPDATE", // Global update identifier
        malwareId: malwareId,
        changeType: "edit",
        oldValue: { flow: oldFlow },
        newValue: { flow: responseFlow },
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.json(responseFlow);
    } catch (error: any) {
      console.error("Error updating execution flow:", error);
      const errorMessage = error?.message || error?.toString() || "Unknown error occurred";
      console.error("Error details:", {
        message: errorMessage,
        stack: error?.stack,
        malwareId: req.params.id,
        flowLength: req.body?.length
      });
      res.status(500).json({
        error: "Failed to update execution flow",
        details: errorMessage
      });
    }
  });

  app.get("/api/malware/:id/execution-flow/history", async (req, res) => {
    try {
      const history = await storage.getExecutionFlowHistory(req.params.id);
      res.json(history);
    } catch (error) {
      console.error("Error fetching execution flow history:", error);
      res.status(500).json({ error: "Failed to fetch history" });
    }
  });

  // ========================================
  // FLOW DRILL-DOWN ENDPOINTS
  // ========================================

  // Get drill-down data for a specific execution node
  app.get("/api/malware/:id/execution-flow/:nodeId/drilldown", async (req, res) => {
    try {
      const malware = await storage.getMalwareById(req.params.id);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const node = executionFlow.find((n: any) => n.id === req.params.nodeId);

      if (!node) {
        return res.status(404).json({ error: "Execution node not found" });
      }

      res.json(node.drilldownData || {
        executiveSummary: [],
        evidenceItems: [],
        deepDive: []
      });
    } catch (error) {
      console.error("Error fetching drill-down data:", error);
      res.status(500).json({ error: "Failed to fetch drill-down data" });
    }
  });

  // Update entire drill-down data for a node
  app.put("/api/malware/:id/execution-flow/:nodeId/drilldown", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId } = req.params;
      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);

      if (nodeIndex === -1) {
        return res.status(404).json({ error: "Execution node not found" });
      }

      // Update the node's drill-down data
      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...updatedFlow[nodeIndex],
        drilldownData: req.body
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "edit",
        oldValue: { drilldownData: executionFlow[nodeIndex].drilldownData },
        newValue: { drilldownData: req.body },
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.json(req.body);
    } catch (error) {
      console.error("Error updating drill-down data:", error);
      res.status(500).json({ error: "Failed to update drill-down data" });
    }
  });

  // ===== EXECUTIVE SUMMARY ENDPOINTS =====

  // Update a specific executive summary point
  app.patch("/api/malware/:id/execution-flow/:nodeId/drilldown/summary/:index", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId, index } = req.params;
      const pointIndex = parseInt(index);

      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);

      if (nodeIndex === -1) {
        return res.status(404).json({ error: "Execution node not found" });
      }

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { executiveSummary: [], evidenceItems: [], deepDive: [] };
      const executiveSummary = drilldownData.executiveSummary || [];

      if (pointIndex < 0 || pointIndex >= executiveSummary.length) {
        return res.status(404).json({ error: "Summary point not found" });
      }

      // Update the specific point
      executiveSummary[pointIndex] = {
        action: req.body.action,
        implication: req.body.implication
      };

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: {
          ...drilldownData,
          executiveSummary
        }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "edit",
        oldValue: { summaryPoint: node.drilldownData?.executiveSummary?.[pointIndex] },
        newValue: { summaryPoint: executiveSummary[pointIndex] },
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.json(executiveSummary[pointIndex]);
    } catch (error) {
      console.error("Error updating summary point:", error);
      res.status(500).json({ error: "Failed to update summary point" });
    }
  });

  // Delete a specific executive summary point
  app.delete("/api/malware/:id/execution-flow/:nodeId/drilldown/summary/:index", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId, index } = req.params;
      const pointIndex = parseInt(index);

      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);

      if (nodeIndex === -1) {
        return res.status(404).json({ error: "Execution node not found" });
      }

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { executiveSummary: [], evidenceItems: [], deepDive: [] };
      const executiveSummary = drilldownData.executiveSummary || [];

      if (pointIndex < 0 || pointIndex >= executiveSummary.length) {
        return res.status(404).json({ error: "Summary point not found" });
      }

      const deletedPoint = executiveSummary[pointIndex];
      executiveSummary.splice(pointIndex, 1);

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: {
          ...drilldownData,
          executiveSummary
        }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "delete",
        oldValue: { summaryPoint: deletedPoint },
        newValue: null,
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting summary point:", error);
      res.status(500).json({ error: "Failed to delete summary point" });
    }
  });

  // ===== EVIDENCE ITEMS ENDPOINTS =====

  // Update a specific evidence item
  app.patch("/api/malware/:id/execution-flow/:nodeId/drilldown/evidence/:evidenceId", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId, evidenceId } = req.params;

      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);

      if (nodeIndex === -1) {
        return res.status(404).json({ error: "Execution node not found" });
      }

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { executiveSummary: [], evidenceItems: [], deepDive: [] };
      const evidenceItems = drilldownData.evidenceItems || [];

      const evidenceIndex = evidenceItems.findIndex((e: any) => e.id === evidenceId);
      if (evidenceIndex === -1) {
        return res.status(404).json({ error: "Evidence item not found" });
      }

      // Update the evidence item
      evidenceItems[evidenceIndex] = {
        id: evidenceId,
        type: req.body.type,
        value: req.body.value,
        description: req.body.description,
        why: req.body.why,
        behavior: req.body.behavior,
        securityRelevance: req.body.securityRelevance
      };

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: {
          ...drilldownData,
          evidenceItems
        }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "edit",
        oldValue: { evidenceItem: node.drilldownData?.evidenceItems?.[evidenceIndex] },
        newValue: { evidenceItem: evidenceItems[evidenceIndex] },
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.json(evidenceItems[evidenceIndex]);
    } catch (error) {
      console.error("Error updating evidence item:", error);
      res.status(500).json({ error: "Failed to update evidence item" });
    }
  });

  // Delete a specific evidence item
  app.delete("/api/malware/:id/execution-flow/:nodeId/drilldown/evidence/:evidenceId", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId, evidenceId } = req.params;

      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);

      if (nodeIndex === -1) {
        return res.status(404).json({ error: "Execution node not found" });
      }

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { executiveSummary: [], evidenceItems: [], deepDive: [] };
      const evidenceItems = drilldownData.evidenceItems || [];

      const evidenceIndex = evidenceItems.findIndex((e: any) => e.id === evidenceId);
      if (evidenceIndex === -1) {
        return res.status(404).json({ error: "Evidence item not found" });
      }

      const deletedItem = evidenceItems[evidenceIndex];
      evidenceItems.splice(evidenceIndex, 1);

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: {
          ...drilldownData,
          evidenceItems
        }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "delete",
        oldValue: { evidenceItem: deletedItem },
        newValue: null,
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting evidence item:", error);
      res.status(500).json({ error: "Failed to delete evidence item" });
    }
  });

  // ===== DEEP DIVE SECTION ENDPOINTS =====

  // Update a specific deep dive section
  app.patch("/api/malware/:id/execution-flow/:nodeId/drilldown/deepdive/:index", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId, index } = req.params;
      const sectionIndex = parseInt(index);

      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);

      if (nodeIndex === -1) {
        return res.status(404).json({ error: "Execution node not found" });
      }

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { executiveSummary: [], evidenceItems: [], deepDive: [] };
      const deepDive = drilldownData.deepDive || [];

      if (sectionIndex < 0 || sectionIndex >= deepDive.length) {
        return res.status(404).json({ error: "Deep dive section not found" });
      }

      // Update the section
      deepDive[sectionIndex] = {
        title: req.body.title,
        content: req.body.content,
        relatedTechniques: req.body.relatedTechniques
      };

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: {
          ...drilldownData,
          deepDive
        }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "edit",
        oldValue: { deepDiveSection: node.drilldownData?.deepDive?.[sectionIndex] },
        newValue: { deepDiveSection: deepDive[sectionIndex] },
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.json(deepDive[sectionIndex]);
    } catch (error) {
      console.error("Error updating deep dive section:", error);
      res.status(500).json({ error: "Failed to update deep dive section" });
    }
  });

  // Delete a specific deep dive section
  app.delete("/api/malware/:id/execution-flow/:nodeId/drilldown/deepdive/:index", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId, index } = req.params;
      const sectionIndex = parseInt(index);

      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);

      if (nodeIndex === -1) {
        return res.status(404).json({ error: "Execution node not found" });
      }

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { executiveSummary: [], evidenceItems: [], deepDive: [] };
      const deepDive = drilldownData.deepDive || [];

      if (sectionIndex < 0 || sectionIndex >= deepDive.length) {
        return res.status(404).json({ error: "Deep dive section not found" });
      }

      const deletedSection = deepDive[sectionIndex];
      deepDive.splice(sectionIndex, 1);

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: {
          ...drilldownData,
          deepDive
        }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "delete",
        oldValue: { deepDiveSection: deletedSection },
        newValue: null,
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting deep dive section:", error);
      res.status(500).json({ error: "Failed to delete deep dive section" });
    }
  });

  // ===== CREATE NEW DRILLDOWN COMPONENT ENDPOINTS =====

  // Add a new executive summary point
  app.post("/api/malware/:id/execution-flow/:nodeId/drilldown/summary", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId } = req.params;
      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);
      if (nodeIndex === -1) return res.status(404).json({ error: "Execution node not found" });

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { executiveSummary: [], evidenceItems: [], deepDive: [], artifacts: [] };
      const executiveSummary = drilldownData.executiveSummary || [];

      const newPoint = {
        action: req.body.action || "New Action",
        implication: req.body.implication || "New Implication"
      };

      executiveSummary.push(newPoint);

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: { ...drilldownData, executiveSummary }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "create",
        oldValue: null,
        newValue: { summaryPoint: newPoint },
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.status(201).json(newPoint);
    } catch (error) {
      console.error("Error adding summary point:", error);
      res.status(500).json({ error: "Failed to add summary point" });
    }
  });

  // Add a new evidence item
  app.post("/api/malware/:id/execution-flow/:nodeId/drilldown/evidence", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId } = req.params;
      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);
      if (nodeIndex === -1) return res.status(404).json({ error: "Execution node not found" });

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { executiveSummary: [], evidenceItems: [], deepDive: [], artifacts: [] };
      const evidenceItems = drilldownData.evidenceItems || [];

      const newEvidence = {
        id: `ev-${Date.now()}`,
        type: req.body.type || "command",
        value: req.body.value || "",
        description: req.body.description || "",
        why: req.body.why || "",
        behavior: req.body.behavior || "",
        securityRelevance: req.body.securityRelevance || ""
      };

      evidenceItems.push(newEvidence);

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: { ...drilldownData, evidenceItems }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "create",
        oldValue: null,
        newValue: { evidenceItem: newEvidence },
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.status(201).json(newEvidence);
    } catch (error) {
      console.error("Error adding evidence item:", error);
      res.status(500).json({ error: "Failed to add evidence item" });
    }
  });

  // Add a new deep dive section
  app.post("/api/malware/:id/execution-flow/:nodeId/drilldown/deepdive", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId } = req.params;
      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);
      if (nodeIndex === -1) return res.status(404).json({ error: "Execution node not found" });

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { executiveSummary: [], evidenceItems: [], deepDive: [], artifacts: [] };
      const deepDive = drilldownData.deepDive || [];

      const newSection = {
        title: req.body.title || "New Section",
        content: req.body.content || "",
        relatedTechniques: req.body.relatedTechniques || []
      };

      deepDive.push(newSection);

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: { ...drilldownData, deepDive }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "create",
        oldValue: null,
        newValue: { deepDiveSection: newSection },
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.status(201).json(newSection);
    } catch (error) {
      console.error("Error adding deep dive section:", error);
      res.status(500).json({ error: "Failed to add deep dive section" });
    }
  });

  // ===== ARTIFACT ENDPOINTS =====

  // Add a new artifact (handles base64 image upload)
  app.post("/api/malware/:id/execution-flow/:nodeId/drilldown/artifacts", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId } = req.params;
      const { type, title, description, category, imageData } = req.body;

      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);
      if (nodeIndex === -1) return res.status(404).json({ error: "Execution node not found" });

      let imageUrl = null;
      if (imageData) {
        const filename = `drilldown_${nodeId}_${Date.now()}.png`;
        imageUrl = await azureStorage.uploadBase64Artifact(malwareId, filename, imageData, "image/png");
      }

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { executiveSummary: [], evidenceItems: [], deepDive: [], artifacts: [] };
      const artifactsList = drilldownData.artifacts || [];

      const newArtifact = {
        id: `art-${Date.now()}`,
        type: type || "screenshot",
        title: title || "New Artifact",
        description: description || "",
        category: category || "Forensics",
        imageUrl: imageUrl || undefined
      };

      artifactsList.push(newArtifact);

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: { ...drilldownData, artifacts: artifactsList }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "create",
        oldValue: null,
        newValue: { artifact: newArtifact },
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.status(201).json(newArtifact);
    } catch (error) {
      console.error("Error adding artifact:", error);
      res.status(500).json({ error: "Failed to add artifact" });
    }
  });

  // Update an artifact
  app.patch("/api/malware/:id/execution-flow/:nodeId/drilldown/artifacts/:artifactId", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId, artifactId } = req.params;
      const { type, title, description, category, imageData } = req.body;

      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);
      if (nodeIndex === -1) return res.status(404).json({ error: "Execution node not found" });

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { artifacts: [] };
      const artifactsList = drilldownData.artifacts || [];

      const artIndex = artifactsList.findIndex((a: any) => a.id === artifactId);
      if (artIndex === -1) return res.status(404).json({ error: "Artifact not found" });

      const oldArtifact = artifactsList[artIndex];

      let imageUrl = oldArtifact.imageUrl;
      if (imageData) {
        const filename = `drilldown_${nodeId}_${Date.now()}.png`;
        imageUrl = await azureStorage.uploadBase64Artifact(malwareId, filename, imageData, "image/png");
      }

      const updatedArtifact = {
        ...oldArtifact,
        type: type || oldArtifact.type,
        title: title || oldArtifact.title,
        description: description || oldArtifact.description,
        category: category || oldArtifact.category,
        imageUrl: imageUrl
      };

      artifactsList[artIndex] = updatedArtifact;

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: { ...drilldownData, artifacts: artifactsList }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "edit",
        oldValue: { artifact: oldArtifact },
        newValue: { artifact: updatedArtifact },
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.json(updatedArtifact);
    } catch (error) {
      console.error("Error updating artifact:", error);
      res.status(500).json({ error: "Failed to update artifact" });
    }
  });

  // Delete an artifact
  app.delete("/api/malware/:id/execution-flow/:nodeId/drilldown/artifacts/:artifactId", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const { id: malwareId, nodeId, artifactId } = req.params;

      const malware = await storage.getMalwareById(malwareId);
      if (!malware) return res.status(404).json({ error: "Malware not found" });

      const executionFlow = malware.executionFlow || [];
      const nodeIndex = executionFlow.findIndex((n: any) => n.id === nodeId);
      if (nodeIndex === -1) return res.status(404).json({ error: "Execution node not found" });

      const node = executionFlow[nodeIndex];
      const drilldownData = node.drilldownData || { artifacts: [] };
      const artifactsList = drilldownData.artifacts || [];

      const artIndex = artifactsList.findIndex((a: any) => a.id === artifactId);
      if (artIndex === -1) return res.status(404).json({ error: "Artifact not found" });

      const deletedArtifact = artifactsList[artIndex];
      artifactsList.splice(artIndex, 1);

      const updatedFlow = [...executionFlow];
      updatedFlow[nodeIndex] = {
        ...node,
        drilldownData: { ...drilldownData, artifacts: artifactsList }
      };

      await storage.updateExecutionFlow(malwareId, updatedFlow);

      // Log history
      const user = (req as AuthRequest).user;
      await storage.addExecutionFlowHistory({
        nodeId: nodeId,
        malwareId: malwareId,
        changeType: "delete",
        oldValue: { artifact: deletedArtifact },
        newValue: null,
        modifiedBy: user?.username || "admin",
        modifiedAt: new Date().toISOString()
      });

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting artifact:", error);
      res.status(500).json({ error: "Failed to delete artifact" });
    }
  });


  app.post("/api/malware/:id/artifacts", async (req, res) => {
    try {
      const malware = await storage.getMalwareById(req.params.id);
      if (!malware) {
        return res.status(404).json({ error: "Malware not found" });
      }

      // Validate the incoming artifact data
      const validatedArtifact = insertArtifactSchema.parse({
        ...req.body,
        malwareId: req.params.id
      });

      // ✅ Process the artifact URL (null/empty allowed)
      let processedUrl = validatedArtifact.url || "";

      // If the URL is already an Azure URL or external URL, use it as-is
      if (processedUrl && (

        processedUrl.startsWith('https://') ||
        processedUrl.startsWith('http://') ||
        processedUrl.startsWith('/uploads/')
      )) {
        // URL is already valid - use as-is
        console.log('[DEBUG] Using existing URL:', processedUrl);
      }

      // Create the artifact with the processed URL (can be empty)
      const artifact = await storage.createArtifact({
        ...validatedArtifact,
        url: processedUrl
      });

      console.log(`[✓] Created artifact: ${artifact.name} with URL: ${artifact.url || '(empty)'}`);
      res.status(201).json(artifact);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      console.error("Error adding artifact:", error);
      res.status(500).json({ error: "Failed to add artifact" });
    }
  });


  app.delete("/api/artifacts/:id", async (req, res) => {
    try {
      const success = await storage.deleteArtifact(req.params.id);
      if (!success) {
        return res.status(404).json({ error: "Artifact not found" });
      }
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting artifact:", error);
      res.status(500).json({ error: "Failed to delete artifact" });
    }
  });

  app.patch("/api/artifacts/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      // Validate that we're not updating malwareId or id
      const allowedFields = ['name', 'description', 'type', 'url', 'category'];
      const updateData: any = {};

      for (const field of allowedFields) {
        if (field in updates) {
          updateData[field] = updates[field];
        }
      }

      if (Object.keys(updateData).length === 0) {
        return res.status(400).json({ error: "No valid fields to update" });
      }

      // Get current artifact to ensure it exists
      const currentArtifact = await storage.getArtifactById(id);
      if (!currentArtifact) {
        return res.status(404).json({ error: "Artifact not found" });
      }

      // Update the artifact
      const updatedArtifact = await storage.updateArtifact(id, updateData);

      if (!updatedArtifact) {
        return res.status(404).json({ error: "Artifact not found" });
      }

      console.log(`[✓] Updated artifact: ${id}`);
      res.json(updatedArtifact);
    } catch (error) {
      console.error("Error updating artifact:", error);
      res.status(500).json({ error: "Failed to update artifact" });
    }
  });

  app.delete("/api/malware/:id/report", async (req, res) => {
    try {
      const malware = await storage.getMalwareById(req.params.id);
      if (!malware) {
        return res.status(404).json({ error: "Malware not found" });
      }

      await storage.updateMalware(req.params.id, { rawReport: null });
      res.status(204).send();
    } catch (error) {
      console.error("Error clearing report:", error);
      res.status(500).json({ error: "Failed to clear report" });
    }
  });

  // Authentication routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const validatedData = signupSchema.parse(req.body);

      console.log(`[*] Signup attempt for username: ${validatedData.username}`);

      // ✅ Check MongoDB for existing username
      const existingUser = await storage.getUserByUsername(validatedData.username);
      if (existingUser) {
        console.log(`[!] Username already exists in MongoDB: ${validatedData.username}`);
        return res.status(400).json({
          error: "Username already exists. Please choose a different username."
        });
      }

      console.log(`[✓] Username available: ${validatedData.username}`);

      const hashedPassword = await hashPassword(validatedData.password);

      const user = await storage.createUser({
        username: validatedData.username,
        email: validatedData.email,
        password: hashedPassword,
        role: "user",
      });

      const token = generateToken(user.id, user.username, user.role || "user");

      console.log(`[✓] User created successfully: ${user.username} (${user.id})`);

      res.status(201).json({
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role || "user",
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      console.error("Signup error:", error);
      res.status(500).json({ error: "Failed to create account" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const validatedData = loginSchema.parse(req.body);

      const user = await storage.getUserByUsername(validatedData.username);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const isValid = await verifyPassword(validatedData.password, user.password);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      const token = generateToken(user.id, user.username, user.role || "user");

      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role || "user",
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid data", details: error.errors });
      }
      console.error("Login error:", error);
      res.status(500).json({ error: "Failed to login" });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const user = await storage.getUser(req.user!.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role || "user",
      });
    } catch (error) {
      console.error("Get user error:", error);
      res.status(500).json({ error: "Failed to get user" });
    }
  });

  app.patch("/api/auth/profile", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const { email, currentPassword, newPassword } = req.body;
      const userId = req.user!.id;

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const updateData: any = {};

      if (email !== undefined) {
        updateData.email = email;
      }

      if (newPassword) {
        if (!currentPassword) {
          return res.status(400).json({ error: "Current password required" });
        }

        const isValid = await verifyPassword(currentPassword, user.password);
        if (!isValid) {
          return res.status(401).json({ error: "Invalid current password" });
        }

        updateData.password = await hashPassword(newPassword);
      }

      const updatedUser = await storage.updateUser(userId, updateData);

      res.json({
        id: updatedUser!.id,
        username: updatedUser!.username,
        email: updatedUser!.email,
        role: updatedUser!.role || "user",
      });
    } catch (error) {
      console.error("Update profile error:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });



  app.post("/api/artifacts/refresh-url", async (req, res) => {
    try {
      const { url } = req.body;

      if (!url) {
        return res.status(400).json({ error: "URL is required" });
      }

      // Refresh the SAS token
      const newUrl = azureStorage.refreshSasUrl(url);

      if (!newUrl) {
        return res.status(500).json({ error: "Failed to refresh SAS token" });
      }

      res.json({ url: newUrl });
    } catch (error) {
      console.error("Error refreshing SAS token:", error);
      res.status(500).json({ error: "Failed to refresh SAS token" });
    }
  });

  // Batch refresh multiple artifact URLs
  app.post("/api/artifacts/refresh-urls", async (req, res) => {
    try {
      const { urls } = req.body;

      if (!urls || !Array.isArray(urls)) {
        return res.status(400).json({ error: "URLs array is required" });
      }

      const refreshedUrls = urls.map(url => {
        const newUrl = azureStorage.refreshSasUrl(url);
        return {
          original: url,
          refreshed: newUrl || url
        };
      });

      res.json({ urls: refreshedUrls });
    } catch (error) {
      console.error("Error refreshing SAS tokens:", error);
      res.status(500).json({ error: "Failed to refresh SAS tokens" });
    }
  });

  app.delete("/api/iocs/:id", async (req, res) => {
    try {
      console.log(`[*] Attempting to delete IOC: ${req.params.id}`);

      const success = await storage.deleteIOC(req.params.id);

      if (!success) {
        console.warn(`[!] IOC not found: ${req.params.id}`);
        return res.status(404).json({ error: "IOC not found" });
      }

      console.log(`[✓] Successfully deleted IOC: ${req.params.id}`);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting IOC:", error);
      res.status(500).json({
        error: "Failed to delete IOC",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // ✅ Added: Update IOC
  app.patch("/api/iocs/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      console.log(`[*] Update IOC: ${req.params.id}`, req.body);
      const updated = await storage.updateIOC(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "IOC not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating IOC:", error);
      res.status(500).send("Failed to update IOC");
    }
  });

  // Delete MITRE technique
  app.delete("/api/mitre/:id", async (req, res) => {
    try {
      console.log(`[*] Attempting to delete MITRE technique: ${req.params.id}`);

      const success = await storage.deleteMitreTechnique(req.params.id);

      if (!success) {
        console.warn(`[!] MITRE technique not found: ${req.params.id}`);
        return res.status(404).json({ error: "MITRE technique not found" });
      }

      console.log(`[✓] Successfully deleted MITRE technique: ${req.params.id}`);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting MITRE technique:", error);
      res.status(500).json({
        error: "Failed to delete MITRE technique",
        details: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // ✅ Added: Update MITRE technique (e.g., description)
  app.patch("/api/mitre/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      console.log(`[*] Update MITRE technique: ${req.params.id}`, req.body);
      const updated = await storage.updateMitreTechnique(req.params.id, req.body);
      if (!updated) {
        return res.status(404).json({ error: "Technique not found" });
      }
      res.json(updated);
    } catch (error) {
      console.error("Error updating MITRE technique:", error);
      res.status(500).send("Failed to update technique");
    }
  });

  app.get("/api/stats", async (req, res) => {
    try {
      console.log("[*] Fetching statistics...");

      // Get all malware (lightweight - just basic info)
      const allMalware = await storage.getAllMalware();

      let totalIOCs = 0;
      let rawReportsCount = 0;

      // Count IOCs and raw reports efficiently
      for (const malware of allMalware) {
        // Get full malware details to count IOCs
        const fullMalware = await storage.getMalwareById(malware.id);
        if (fullMalware) {
          // Count IOCs
          if (fullMalware.iocs && Array.isArray(fullMalware.iocs)) {
            totalIOCs += fullMalware.iocs.length;
          }

          // Count raw reports
          if (fullMalware.rawReport) {
            rawReportsCount++;
          }
        }
      }

      console.log(`[✓] Stats calculated: ${allMalware.length} families, ${totalIOCs} IOCs, ${rawReportsCount} reports`);

      res.json({
        malwareFamilies: allMalware.length,
        iocsTracked: totalIOCs,
        rawReports: rawReportsCount,
        lastUpdated: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error fetching statistics:", error);
      res.status(500).json({
        error: "Failed to fetch statistics",
        malwareFamilies: 0,
        iocsTracked: 0,
        rawReports: 0
      });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      azureConfigured: !!process.env.AZURE_STORAGE_CONNECTION_STRING
    });
  });

  return httpServer;
}
