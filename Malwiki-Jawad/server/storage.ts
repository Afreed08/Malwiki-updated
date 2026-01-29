// server/storage.ts - Complete Fixed Version
import {
  type User, type InsertUser,
  type MalwareFamily, type InsertMalwareFamily,
  type IOC, type InsertIOC,
  type MitreTechnique, type InsertMitreTechnique,
  type Artifact, type InsertArtifact,
  type UploadReport, type InsertUploadReport,
  type BehavioralTrait, type InsertBehavioralTrait,
  type Decryptor, type InsertDecryptor,
  type MalwareFamilyWithRelations,
  type MalwareFilters,
  type ExecutionNode,
  type ExecutionFlowHistory,
  type InsertExecutionFlowHistory,
} from "@shared/schema";
import { generateSlug, generateUniqueSlug } from "@shared/slug";
import { randomUUID } from "crypto";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined>;

  // Malware operations
  getAllMalware(filters?: MalwareFilters): Promise<MalwareFamily[]>;
  getMalwareById(id: string): Promise<MalwareFamilyWithRelations | undefined>;
  getMalwareBySlug(slug: string): Promise<MalwareFamilyWithRelations | undefined>;
  createMalware(malware: InsertMalwareFamily): Promise<MalwareFamily>;
  updateMalware(id: string, malware: Partial<InsertMalwareFamily>): Promise<MalwareFamily | undefined>;
  deleteMalware(id: string): Promise<boolean>;

  // IOC operations
  getIOCsByMalwareId(malwareId: string): Promise<IOC[]>;
  createIOC(ioc: InsertIOC): Promise<IOC>;
  createManyIOCs(iocs: InsertIOC[]): Promise<IOC[]>;
  updateIOC(id: string, ioc: Partial<InsertIOC>): Promise<IOC | undefined>;
  deleteIOC(id: string): Promise<boolean>;

  // MITRE operations
  getMitreTechniquesByMalwareId(malwareId: string): Promise<MitreTechnique[]>;
  createMitreTechnique(technique: InsertMitreTechnique): Promise<MitreTechnique>;
  createManyMitreTechniques(techniques: InsertMitreTechnique[]): Promise<MitreTechnique[]>;
  updateMitreTechnique(id: string, data: Partial<InsertMitreTechnique>): Promise<MitreTechnique | undefined>;
  deleteMitreTechnique(id: string): Promise<boolean>;

  // Artifact operations
  getArtifactsByMalwareId(malwareId: string): Promise<Artifact[]>;
  getArtifactById(id: string): Promise<Artifact | undefined>;
  createArtifact(artifact: InsertArtifact): Promise<Artifact>;
  updateArtifact(id: string, data: Partial<InsertArtifact>): Promise<Artifact | undefined>;
  deleteArtifact(id: string): Promise<boolean>;

  // Upload report operations
  createUploadReport(report: InsertUploadReport): Promise<UploadReport>;
  getUploadReportById(id: string): Promise<UploadReport | undefined>;
  updateUploadReport(id: string, data: Partial<InsertUploadReport>): Promise<UploadReport | undefined>;

  // Behavioral Traits operations
  getBehavioralTraitsByMalwareId(malwareId: string): Promise<BehavioralTrait[]>;
  createBehavioralTrait(trait: InsertBehavioralTrait): Promise<BehavioralTrait>;
  createManyBehavioralTraits(traits: InsertBehavioralTrait[]): Promise<BehavioralTrait[]>;
  deleteBehavioralTrait(id: string): Promise<boolean>;
  updateBehavioralTrait(id: string, trait: Partial<BehavioralTrait>): Promise<boolean>;

  // Decryptor operations
  getDecryptorsByMalwareId(malwareId: string): Promise<Decryptor[]>;
  getDecryptorsByFamilyName(familyName: string): Promise<Decryptor[]>;
  createDecryptor(decryptor: InsertDecryptor): Promise<Decryptor>;
  updateDecryptor(id: string, data: Partial<InsertDecryptor>): Promise<Decryptor | undefined>;
  deleteDecryptor(id: string): Promise<boolean>;

  // Execution Flow Operations
  updateExecutionFlow(malwareId: string, flow: ExecutionNode[]): Promise<ExecutionNode[]>;
  getExecutionFlowHistory(malwareId: string): Promise<ExecutionFlowHistory[]>;
  addExecutionFlowHistory(entry: InsertExecutionFlowHistory): Promise<ExecutionFlowHistory>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private malwareFamilies: Map<string, MalwareFamily>;
  private iocs: Map<string, IOC>;
  private mitreTechniques: Map<string, MitreTechnique>;
  private artifacts: Map<string, Artifact>;
  private uploadReports: Map<string, UploadReport>;
  private behavioralTraits: Map<string, BehavioralTrait>;
  private decryptors: Map<string, Decryptor>;
  private executionFlows: Map<string, ExecutionNode[]>;
  private executionFlowHistories: ExecutionFlowHistory[];

  constructor() {
    this.users = new Map();
    this.malwareFamilies = new Map();
    this.iocs = new Map();
    this.mitreTechniques = new Map();
    this.artifacts = new Map();
    this.uploadReports = new Map();
    this.behavioralTraits = new Map();
    this.decryptors = new Map();
    this.executionFlows = new Map();
    this.executionFlowHistories = [];

    // Seed ONLY with admin user - NO hardcoded malware data

    this.seedData();
  }

  private seedData() {
    // ONLY create admin user - remove all sample malware
    const adminUser: User = {
      id: "user-admin-001",
      username: "admin",
      email: "admin@malwiki.com",
      password: "$2a$10$wH6dJw5Z5C6E6N5x4P0G0eYpP6U9b5cF6dZ7kX8ZxN2rQzF4p8X1a",
      role: "admin",
      createdAt: new Date(),
    };
    this.users.set(adminUser.id, adminUser);

    console.log("[MemStorage] Initialized with admin user only - no sample malware");
  }

  // ========================================
  // USER OPERATIONS
  // ========================================
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined> {
    const existing = this.users.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...data };
    this.users.set(id, updated);
    return updated;
  }

  // ========================================
  // MALWARE OPERATIONS
  // ========================================
  async getAllMalware(filters?: MalwareFilters): Promise<MalwareFamily[]> {
    let result = Array.from(this.malwareFamilies.values());

    if (filters?.search) {
      const search = filters.search.toLowerCase();
      result = result.filter(m =>
        m.name.toLowerCase().includes(search) ||
        m.aliases?.some(a => a.toLowerCase().includes(search)) ||
        m.description?.toLowerCase().includes(search)
      );
    }

    if (filters?.category) {
      result = result.filter(m => m.category.toLowerCase() === filters.category?.toLowerCase());
    }

    result.sort((a, b) => {
      const dateA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const dateB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return dateB - dateA;
    });

    return result;
  }

  async getMalwareById(id: string): Promise<MalwareFamilyWithRelations | undefined> {
    const malware = this.malwareFamilies.get(id);
    if (!malware) return undefined;

    const iocs = await this.getIOCsByMalwareId(id);
    const mitreTechniques = await this.getMitreTechniquesByMalwareId(id);
    const artifacts = await this.getArtifactsByMalwareId(id);
    const behavioralTraits = await this.getBehavioralTraitsByMalwareId(id);

    return {
      ...malware,
      iocs,
      mitreTechniques,
      artifacts,
      behavioralTraits,
      decryptors: await this.getDecryptorsByMalwareId(id),
      executionFlow: await this.getExecutionFlowByMalwareId(id),
    };
  }

  async getMalwareBySlug(slug: string): Promise<MalwareFamilyWithRelations | undefined> {
    // Find malware by slug
    let malwareEntry: MalwareFamily | undefined;
    for (const malware of this.malwareFamilies.values()) {
      if (malware.slug === slug) {
        malwareEntry = malware;
        break;
      }
    }

    if (!malwareEntry) return undefined;

    // Return the full malware with relations
    return this.getMalwareById(malwareEntry.id);
  }

  async createMalware(insertMalware: InsertMalwareFamily): Promise<MalwareFamily> {
    const id = randomUUID();

    // Generate slug for human-readable URL
    const existingSlugs = new Set<string>();
    for (const malware of this.malwareFamilies.values()) {
      existingSlugs.add(malware.slug);
    }
    const slug = await generateUniqueSlug(insertMalware.name, existingSlugs);

    const malware: MalwareFamily = {
      ...insertMalware,
      id,
      slug,
      aliases: insertMalware.aliases ?? null,
      description: insertMalware.description ?? null,
      threatScore: insertMalware.threatScore ?? null,
      behaviorSeverity: insertMalware.behaviorSeverity ?? null,
      firstSeen: insertMalware.firstSeen ?? null,
      lastSeen: insertMalware.lastSeen ?? null,
      platforms: insertMalware.platforms ?? null,
      capabilities: insertMalware.capabilities ?? null,
      tags: insertMalware.tags ?? null,
      overview: insertMalware.overview ?? null,
      behaviorSummary: insertMalware.behaviorSummary ?? null,
      networkActivity: insertMalware.networkActivity ?? null,
      rawReport: insertMalware.rawReport ?? null,
      executionFlow: (insertMalware.executionFlow as any) ?? [],
      attackProgression: insertMalware.attackProgression ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.malwareFamilies.set(id, malware);

    // Store execution flow separately if needed by helper methods (backward compatibility)
    if (insertMalware.executionFlow) {
      this.executionFlows.set(id, insertMalware.executionFlow as ExecutionNode[]);
    } else {
      this.executionFlows.set(id, []);
    }

    return malware;
  }

  async updateMalware(id: string, data: Partial<InsertMalwareFamily>): Promise<MalwareFamily | undefined> {
    const existing = this.malwareFamilies.get(id);
    if (!existing) return undefined;

    const updated = {
      ...existing,
      ...data,
      updatedAt: new Date()
    };
    this.malwareFamilies.set(id, updated);
    return updated;
  }

  async deleteMalware(id: string): Promise<boolean> {
    const deleted = this.malwareFamilies.delete(id);

    if (deleted) {
      Array.from(this.iocs.entries()).forEach(([iocId, ioc]) => {
        if (ioc.malwareId === id) this.iocs.delete(iocId);
      });

      Array.from(this.mitreTechniques.entries()).forEach(([techId, tech]) => {
        if (tech.malwareId === id) this.mitreTechniques.delete(techId);
      });

      Array.from(this.artifacts.entries()).forEach(([artId, art]) => {
        if (art.malwareId === id) this.artifacts.delete(artId);
      });

      Array.from(this.behavioralTraits.entries()).forEach(([traitId, trait]) => {
        if (trait.malwareId === id) this.behavioralTraits.delete(traitId);
      });

      Array.from(this.decryptors.entries()).forEach(([decId, dec]) => {
        if (dec.malwareId === id) this.decryptors.delete(decId);
      });
    }

    return deleted;
  }

  // ========================================
  // DECRYPTOR OPERATIONS
  // ========================================
  async getDecryptorsByMalwareId(malwareId: string): Promise<Decryptor[]> {
    return Array.from(this.decryptors.values()).filter(d => d.malwareId === malwareId);
  }

  // ✅ Agentic AI helper: decryptors by family name
async getDecryptorsByFamilyName(familyName: string): Promise<Decryptor[]> {
  const family = familyName.toLowerCase();

  // 1. Find malware IDs matching name or aliases
  const matchingMalwareIds = Array.from(this.malwareFamilies.values())
    .filter(m =>
      m.name.toLowerCase().includes(family) ||
      m.aliases?.some(a => a.toLowerCase().includes(family))
    )
    .map(m => m.id);

  // 2. Return decryptors linked to those malware IDs
  return Array.from(this.decryptors.values())
    .filter(d => matchingMalwareIds.includes(d.malwareId));
}


  async createDecryptor(insertDecryptor: InsertDecryptor): Promise<Decryptor> {
    const id = randomUUID();
    const decryptor: Decryptor = {
      ...insertDecryptor,
      id,
      url: insertDecryptor.url ?? null,
      description: insertDecryptor.description ?? null,
      key: insertDecryptor.key ?? null,
    };
    this.decryptors.set(id, decryptor);
    return decryptor;
  }

  async updateDecryptor(id: string, data: Partial<InsertDecryptor>): Promise<Decryptor | undefined> {
    const existing = this.decryptors.get(id);
    if (!existing) return undefined;

    const updated = {
      ...existing,
      ...data,
    };
    this.decryptors.set(id, updated);
    return updated;
  }

  async deleteDecryptor(id: string): Promise<boolean> {
    return this.decryptors.delete(id);
  }

  // ========================================
  // IOC OPERATIONS
  // ========================================
  async getIOCsByMalwareId(malwareId: string): Promise<IOC[]> {
    return Array.from(this.iocs.values()).filter(ioc => ioc.malwareId === malwareId);
  }

  async createIOC(insertIOC: InsertIOC): Promise<IOC> {
    const id = randomUUID();
    const ioc = {
      id,
      malwareId: insertIOC.malwareId,
      type: insertIOC.type, // Removed 'as any'
      value: insertIOC.value,
      description: insertIOC.description ?? null,
    } as IOC;
    this.iocs.set(id, ioc);
    return ioc;
  }

  async createManyIOCs(iocs: InsertIOC[]): Promise<IOC[]> {
    return Promise.all(iocs.map(ioc => this.createIOC(ioc)));
  }

  async updateIOC(id: string, data: Partial<InsertIOC>): Promise<IOC | undefined> {
    const existing = this.iocs.get(id);
    if (!existing) return undefined;

    const updated = {
      ...existing,
      ...data,
    } as IOC;
    this.iocs.set(id, updated);
    return updated;
  }

  async deleteIOC(id: string): Promise<boolean> {
    const deleted = this.iocs.delete(id);
    if (deleted) {
      console.log(`[MemStorage] ✓ Deleted IOC: ${id}`);
    }
    return deleted;
  }

  // ========================================
  // MITRE TECHNIQUE OPERATIONS
  // ========================================
  async getMitreTechniquesByMalwareId(malwareId: string): Promise<MitreTechnique[]> {
    return Array.from(this.mitreTechniques.values()).filter(t => t.malwareId === malwareId);
  }

  async createMitreTechnique(insertTechnique: InsertMitreTechnique): Promise<MitreTechnique> {
    const id = randomUUID();
    const technique: MitreTechnique = {
      ...insertTechnique,
      id,
      description: insertTechnique.description ?? null,
    };
    this.mitreTechniques.set(id, technique);
    return technique;
  }

  async createManyMitreTechniques(techniques: InsertMitreTechnique[]): Promise<MitreTechnique[]> {
    return Promise.all(techniques.map(t => this.createMitreTechnique(t)));
  }

  async updateMitreTechnique(id: string, data: Partial<InsertMitreTechnique>): Promise<MitreTechnique | undefined> {
    const existing = this.mitreTechniques.get(id);
    if (!existing) return undefined;

    const updated = {
      ...existing,
      ...data,
    };
    this.mitreTechniques.set(id, updated);
    return updated;
  }

  async deleteMitreTechnique(id: string): Promise<boolean> {
    const deleted = this.mitreTechniques.delete(id);
    if (deleted) {
      console.log(`[MemStorage] ✓ Deleted MITRE technique: ${id}`);
    }
    return deleted;
  }

  // ========================================
  // ARTIFACT OPERATIONS
  // ========================================
  async getArtifactsByMalwareId(malwareId: string): Promise<Artifact[]> {
    return Array.from(this.artifacts.values()).filter(a => a.malwareId === malwareId);
  }

  async getArtifactById(id: string): Promise<Artifact | undefined> {
    return this.artifacts.get(id);
  }

  async createArtifact(insertArtifact: InsertArtifact): Promise<Artifact> {
    const id = randomUUID();
    const artifact: Artifact = {
      ...insertArtifact,
      id,
      description: insertArtifact.description ?? null,
      url: insertArtifact.url ?? null,
    };
    this.artifacts.set(id, artifact);
    return artifact;
  }

  async updateArtifact(id: string, data: Partial<InsertArtifact>): Promise<Artifact | undefined> {
    const existing = this.artifacts.get(id);
    if (!existing) return undefined;

    const updated = {
      ...existing,
      ...data,
    };
    this.artifacts.set(id, updated);
    return updated;
  }

  async deleteArtifact(id: string): Promise<boolean> {
    return this.artifacts.delete(id);
  }

  // ========================================
  // UPLOAD REPORT OPERATIONS
  // ========================================
  async createUploadReport(insertReport: InsertUploadReport): Promise<UploadReport> {
    const id = randomUUID();
    const report: UploadReport = {
      ...insertReport,
      id,
      status: insertReport.status ?? 'pending',
      parsedData: insertReport.parsedData ?? null,
      createdAt: insertReport.createdAt ?? null,
    };
    this.uploadReports.set(id, report);
    return report;
  }

  async getUploadReportById(id: string): Promise<UploadReport | undefined> {
    return this.uploadReports.get(id);
  }

  async updateUploadReport(id: string, data: Partial<InsertUploadReport>): Promise<UploadReport | undefined> {
    const existing = this.uploadReports.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...data };
    this.uploadReports.set(id, updated);
    return updated;
  }

  // ========================================
  // BEHAVIORAL TRAITS OPERATIONS
  // ========================================
  async getBehavioralTraitsByMalwareId(malwareId: string): Promise<BehavioralTrait[]> {
    return Array.from(this.behavioralTraits.values()).filter(t => t.malwareId === malwareId);
  }

  async createBehavioralTrait(insertTrait: InsertBehavioralTrait): Promise<BehavioralTrait> {
    const id = randomUUID();
    const trait: BehavioralTrait = {
      ...insertTrait,
      id,
      evidence: insertTrait.evidence ?? null,
      platform: insertTrait.platform ?? null,
      preconditions: insertTrait.preconditions ?? null,
      relatedIOCs: insertTrait.relatedIOCs ?? null,
      mitreTechniqueId: insertTrait.mitreTechniqueId ?? null,
      mitreTechniqueName: insertTrait.mitreTechniqueName ?? null,
      detectionPriority: insertTrait.detectionPriority ?? "Medium",
    };
    this.behavioralTraits.set(id, trait);
    return trait;
  }

  async createManyBehavioralTraits(traits: InsertBehavioralTrait[]): Promise<BehavioralTrait[]> {
    return Promise.all(traits.map(t => this.createBehavioralTrait(t)));
  }

  async updateBehavioralTrait(id: string, data: Partial<BehavioralTrait>): Promise<boolean> {
    const existing = this.behavioralTraits.get(id);
    if (!existing) return false;

    const updated = {
      ...existing,
      ...data,
    };
    this.behavioralTraits.set(id, updated);
    return true;
  }

  async deleteBehavioralTrait(id: string): Promise<boolean> {
    return this.behavioralTraits.delete(id);
  }

  // ========================================
  // EXECUTION FLOW OPERATIONS
  // ========================================
  async updateExecutionFlow(malwareId: string, flow: ExecutionNode[]): Promise<ExecutionNode[]> {
    this.executionFlows.set(malwareId, flow);
    return flow;
  }

  async getExecutionFlowHistory(malwareId: string): Promise<ExecutionFlowHistory[]> {
    return this.executionFlowHistories.filter(h => h.malwareId === malwareId);
  }

  async addExecutionFlowHistory(entry: InsertExecutionFlowHistory): Promise<ExecutionFlowHistory> {
    const id = randomUUID();
    const history: ExecutionFlowHistory = {
      ...entry,
      id,
      oldValue: entry.oldValue ?? null,
      newValue: entry.newValue ?? null,
    };
    this.executionFlowHistories.push(history);
    return history;
  }

  // Helper method for getMalwareById
  async getExecutionFlowByMalwareId(malwareId: string): Promise<ExecutionNode[]> {
    return this.executionFlows.get(malwareId) || [];
  }
}

// Import AzurePersistentStorage
import { AzurePersistentStorage } from "./azurePersistentStorage";

console.log(`[Storage] Checking configuration...`);
console.log(`[Storage] AZURE_STORAGE_CONNECTION_STRING: ${process.env.AZURE_STORAGE_CONNECTION_STRING ? 'SET' : 'NOT SET'}`);
console.log(`[Storage] MONGODB_URI: ${process.env.MONGODB_URI ? 'SET' : 'NOT SET'}`);

// Use AzurePersistentStorage if Azure is configured, otherwise fall back to MemStorage
export const storage = process.env.AZURE_STORAGE_CONNECTION_STRING
  ? new AzurePersistentStorage()
  : new MemStorage();

if (process.env.AZURE_STORAGE_CONNECTION_STRING) {
  console.log(`[Storage] ✅ Using AzurePersistentStorage (Azure + MongoDB)`);
} else {
  console.log(`[Storage] ⚠️  Using MemStorage (in-memory only) - Data will be lost on restart!`);
}