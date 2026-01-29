// Create a new file: server/hybridStorage.ts
// This combines MongoDB for users with MemStorage for malware data

import type {
    User, InsertUser,
    MalwareFamily, InsertMalwareFamily,
    IOC, InsertIOC,
    MitreTechnique, InsertMitreTechnique,
    Artifact, InsertArtifact,
    Decryptor, InsertDecryptor,
    UploadReport, InsertUploadReport,
    MalwareFamilyWithRelations,
    MalwareFilters
} from "@shared/schema";
import type { IStorage } from "./storage";
import { MemStorage } from "./storage";
import { MongoStorage } from "./mongoStorage";

export class HybridStorage implements IStorage {
    private mongoStorage: MongoStorage;
    private memStorage: MemStorage;

    constructor() {
        this.mongoStorage = new MongoStorage();
        this.memStorage = new MemStorage();
        console.log("[HybridStorage] Using MongoDB for users, MemStorage for malware data");
    }

    // ========================================
    // USER OPERATIONS - USE MONGODB
    // ========================================
    async getUser(id: string): Promise<User | undefined> {
        return this.mongoStorage.getUser(id);
    }

    async getUserByUsername(username: string): Promise<User | undefined> {
        return this.mongoStorage.getUserByUsername(username);
    }

    async createUser(user: InsertUser): Promise<User> {
        return this.mongoStorage.createUser(user);
    }

    async updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined> {
        return this.mongoStorage.updateUser(id, data);
    }

    // ========================================
    // MALWARE OPERATIONS - USE MEMSTORAGE
    // ========================================
    async getAllMalware(filters?: MalwareFilters): Promise<MalwareFamily[]> {
        return this.memStorage.getAllMalware(filters);
    }

    async getMalwareById(id: string): Promise<MalwareFamilyWithRelations | undefined> {
        return this.memStorage.getMalwareById(id);
    }

    async getMalwareBySlug(slug: string): Promise<MalwareFamilyWithRelations | undefined> {
        return this.memStorage.getMalwareBySlug(slug);
    }

    async createMalware(malware: InsertMalwareFamily): Promise<MalwareFamily> {
        return this.memStorage.createMalware(malware);
    }

    async updateMalware(id: string, malware: Partial<InsertMalwareFamily>): Promise<MalwareFamily | undefined> {
        return this.memStorage.updateMalware(id, malware);
    }

    async deleteMalware(id: string): Promise<boolean> {
        return this.memStorage.deleteMalware(id);
    }

    // ========================================
    // IOC OPERATIONS - USE MEMSTORAGE
    // ========================================
    async getIOCsByMalwareId(malwareId: string): Promise<IOC[]> {
        return this.memStorage.getIOCsByMalwareId(malwareId);
    }

    async createIOC(ioc: InsertIOC): Promise<IOC> {
        return this.memStorage.createIOC(ioc);
    }

    async createManyIOCs(iocs: InsertIOC[]): Promise<IOC[]> {
        return this.memStorage.createManyIOCs(iocs);
    }

    // ========================================
    // MITRE OPERATIONS - USE MEMSTORAGE
    // ========================================
    async getMitreTechniquesByMalwareId(malwareId: string): Promise<MitreTechnique[]> {
        return this.memStorage.getMitreTechniquesByMalwareId(malwareId);
    }

    async createMitreTechnique(technique: InsertMitreTechnique): Promise<MitreTechnique> {
        return this.memStorage.createMitreTechnique(technique);
    }

    async createManyMitreTechniques(techniques: InsertMitreTechnique[]): Promise<MitreTechnique[]> {
        return this.memStorage.createManyMitreTechniques(techniques);
    }

    // ========================================
    // ARTIFACT OPERATIONS - USE MEMSTORAGE
    // ========================================
    async getArtifactsByMalwareId(malwareId: string): Promise<Artifact[]> {
        return this.memStorage.getArtifactsByMalwareId(malwareId);
    }

    async createArtifact(artifact: InsertArtifact): Promise<Artifact> {
        return this.memStorage.createArtifact(artifact);
    }

    async deleteArtifact(id: string): Promise<boolean> {
        return this.memStorage.deleteArtifact(id);
    }

    // ========================================
    // UPLOAD REPORT OPERATIONS - USE MEMSTORAGE
    // ========================================
    async createUploadReport(report: InsertUploadReport): Promise<UploadReport> {
        return this.memStorage.createUploadReport(report);
    }

    async getUploadReportById(id: string): Promise<UploadReport | undefined> {
        return this.memStorage.getUploadReportById(id);
    }

    async updateUploadReport(id: string, data: Partial<InsertUploadReport>): Promise<UploadReport | undefined> {
        return this.memStorage.updateUploadReport(id, data);
    }

    // ========================================
    // DECRYPTOR OPERATIONS - USE MEMSTORAGE
    // ========================================
    async getDecryptorsByMalwareId(malwareId: string): Promise<Decryptor[]> {
        return this.memStorage.getDecryptorsByMalwareId(malwareId);
    }

    async createDecryptor(decryptor: InsertDecryptor): Promise<Decryptor> {
        return this.memStorage.createDecryptor(decryptor);
    }

    async deleteDecryptor(id: string): Promise<boolean> {
        return this.memStorage.deleteDecryptor(id);
    }
}