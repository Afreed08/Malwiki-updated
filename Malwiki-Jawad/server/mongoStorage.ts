import type {
    User, InsertUser,
    MalwareFamily, InsertMalwareFamily,
    IOC, InsertIOC,
    MitreTechnique, InsertMitreTechnique,
    Artifact, InsertArtifact,
    UploadReport, InsertUploadReport,
    MalwareFamilyWithRelations,
    MalwareFilters,
    ExecutionFlowHistory,
    InsertExecutionFlowHistory,
    BehavioralTrait, InsertBehavioralTrait,
} from "@shared/schema";
import { generateUniqueSlug } from "@shared/slug";
import connectDB from "./db";
import * as Models from "./models";
import type { IStorage } from "./storage";
import mongoose from "mongoose";

// Helper to convert MongoDB document to schema type
function convertMalwareDoc(doc: any): MalwareFamily {
    return {
        id: doc._id.toString(),
        name: doc.name,
        slug: doc.slug,
        aliases: doc.aliases || [],
        category: doc.category,
        description: doc.description,
        threatScore: doc.threatScore || 0,
        behaviorSeverity: doc.behaviorSeverity || 0,
        firstSeen: doc.firstSeen,
        lastSeen: doc.lastSeen,
        platforms: doc.platforms || [],
        capabilities: doc.capabilities || [],
        tags: doc.tags || [],
        overview: doc.overview,
        behaviorSummary: doc.behaviorSummary,
        networkActivity: doc.networkActivity,
        rawReport: doc.rawReport,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
    };
}

function convertIOCDoc(doc: any): IOC {
    return {
        id: doc._id.toString(),
        malwareId: doc.malwareId.toString(),
        type: doc.type,
        value: doc.value,
        description: doc.description,
    };
}

function convertMitreDoc(doc: any): MitreTechnique {
    return {
        id: doc._id.toString(),
        malwareId: doc.malwareId.toString(),
        techniqueId: doc.techniqueId,
        techniqueName: doc.techniqueName,
        tactic: doc.tactic,
        description: doc.description,
    };
}

function convertArtifactDoc(doc: any): Artifact {
    return {
        id: doc._id.toString(),
        malwareId: doc.malwareId.toString(),
        type: doc.type,
        name: doc.name,
        description: doc.description,
        url: doc.url,
        category: doc.category || "Forensics",
    };
}

function convertUploadReportDoc(doc: any): UploadReport {
    return {
        id: doc._id.toString(),
        filename: doc.filename,
        status: doc.status,
        parsedData: doc.parsedData,
        createdAt: doc.createdAt?.toISOString(),
    };
}

function convertUserDoc(doc: any): User {
    return {
        id: doc._id.toString(),
        username: doc.username,
        password: doc.password,
        role: doc.role,
    };
}

function convertHistoryDoc(doc: any): ExecutionFlowHistory {
    return {
        id: doc._id.toString(),
        nodeId: doc.nodeId,
        malwareId: doc.malwareId,
        changeType: doc.changeType,
        oldValue: doc.oldValue,
        newValue: doc.newValue,
        modifiedBy: doc.modifiedBy,
        modifiedAt: doc.modifiedAt,
    }
}

export class MongoStorage implements IStorage {
    private async ensureConnection() {
        await connectDB();
    }

    // User operations
    async getUser(id: string): Promise<User | undefined> {
        await this.ensureConnection();
        const user = await Models.User.findById(id);
        return user ? convertUserDoc(user) : undefined;
    }

    async getUserByUsername(username: string): Promise<User | undefined> {
        await this.ensureConnection();
        const user = await Models.User.findOne({ username });
        return user ? convertUserDoc(user) : undefined;
    }

    async createUser(insertUser: InsertUser): Promise<User> {
        await this.ensureConnection();
        const user = await Models.User.create(insertUser);
        return convertUserDoc(user);
    }

    async updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined> {
        await this.ensureConnection();
        const user = await Models.User.findByIdAndUpdate(id, data, { new: true });
        return user ? convertUserDoc(user) : undefined;
    }

    // Malware operations
    async getAllMalware(filters?: MalwareFilters): Promise<MalwareFamily[]> {
        await this.ensureConnection();
        let query: any = {};

        if (filters?.search) {
            const search = filters.search;
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { aliases: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
            ];
        }

        if (filters?.category) {
            query.category = { $regex: new RegExp(`^${filters.category}$`, 'i') };
        }

        const malware = await Models.MalwareFamily.find(query).sort({ updatedAt: -1 });
        return malware.map(convertMalwareDoc);
    }

    async getMalwareById(id: string): Promise<MalwareFamilyWithRelations | undefined> {
        await this.ensureConnection();
        let malware;
        if (mongoose.Types.ObjectId.isValid(id)) {
            malware = await Models.MalwareFamily.findById(id);
        }
        if (!malware) return undefined;

        const malwareIdStr = malware._id.toString();
        const [iocs, mitreTechniques, artifacts, behavioralTraits] = await Promise.all([
            this.getIOCsByMalwareId(malwareIdStr),
            this.getMitreTechniquesByMalwareId(malwareIdStr),
            this.getArtifactsByMalwareId(malwareIdStr),
            this.getBehavioralTraitsByMalwareId(malwareIdStr),
        ]);

        return {
            ...convertMalwareDoc(malware),
            iocs,
            mitreTechniques,
            artifacts,
            behavioralTraits,
            executionFlow: [],
        };
    }

    async getMalwareBySlug(slug: string): Promise<MalwareFamilyWithRelations | undefined> {
        await this.ensureConnection();
        const malware = await Models.MalwareFamily.findOne({ slug });
        if (!malware) return undefined;

        const malwareIdStr = malware._id.toString();
        const [iocs, mitreTechniques, artifacts, behavioralTraits] = await Promise.all([
            this.getIOCsByMalwareId(malwareIdStr),
            this.getMitreTechniquesByMalwareId(malwareIdStr),
            this.getArtifactsByMalwareId(malwareIdStr),
            this.getBehavioralTraitsByMalwareId(malwareIdStr),
        ]);

        return {
            ...convertMalwareDoc(malware),
            iocs,
            mitreTechniques,
            artifacts,
            behavioralTraits,
            executionFlow: [],
        };
    }

    async createMalware(insertMalware: InsertMalwareFamily): Promise<MalwareFamily> {
        await this.ensureConnection();
        const { id, ...malwareData } = insertMalware;

        // Generate unique slug for the malware name
        const existingMalware = await Models.MalwareFamily.find({});
        const existingSlugs = new Set<string>(existingMalware.map(m => m.slug));
        const slug = await generateUniqueSlug(malwareData.name, existingSlugs);

        const malware = await Models.MalwareFamily.create({ ...malwareData, slug });
        return convertMalwareDoc(malware);
    }

    async updateMalware(id: string, data: Partial<InsertMalwareFamily>): Promise<MalwareFamily | undefined> {
        await this.ensureConnection();
        const { id: _, ...updateData } = data as any;
        const finalUpdateData = { ...updateData, updatedAt: new Date() };
        let malware;
        if (mongoose.Types.ObjectId.isValid(id)) {
            malware = await Models.MalwareFamily.findByIdAndUpdate(id, finalUpdateData, { new: true });
        }
        return malware ? convertMalwareDoc(malware) : undefined;
    }

    async deleteMalware(id: string): Promise<boolean> {
        await this.ensureConnection();
        let result;
        if (mongoose.Types.ObjectId.isValid(id)) {
            result = await Models.MalwareFamily.findByIdAndDelete(id);
        }
        if (result) {
            const idStr = id.toString();
            await Promise.all([
                Models.IOC.deleteMany({ malwareId: idStr }),
                Models.MitreTechnique.deleteMany({ malwareId: idStr }),
                Models.Artifact.deleteMany({ malwareId: idStr }),
                Models.ExecutionFlowHistory.deleteMany({ malwareId: idStr }),
            ]);
            return true;
        }
        return false;
    }

    // IOC operations
    async getIOCsByMalwareId(malwareId: string): Promise<IOC[]> {
        await this.ensureConnection();
        const iocs = await Models.IOC.find({ malwareId });
        return iocs.map(convertIOCDoc);
    }

    async createIOC(insertIOC: InsertIOC): Promise<IOC> {
        await this.ensureConnection();
        const ioc = await Models.IOC.create(insertIOC);
        return convertIOCDoc(ioc);
    }

    async createManyIOCs(iocs: InsertIOC[]): Promise<IOC[]> {
        await this.ensureConnection();
        const created = await Models.IOC.insertMany(iocs);
        return created.map(convertIOCDoc);
    }

    async deleteIOC(id: string): Promise<boolean> {
        await this.ensureConnection();
        const result = await Models.IOC.findByIdAndDelete(id);
        return !!result;
    }

    // MITRE operations
    async getMitreTechniquesByMalwareId(malwareId: string): Promise<MitreTechnique[]> {
        await this.ensureConnection();
        const techniques = await Models.MitreTechnique.find({ malwareId });
        return techniques.map(convertMitreDoc);
    }

    async createMitreTechnique(insertTechnique: InsertMitreTechnique): Promise<MitreTechnique> {
        await this.ensureConnection();
        const technique = await Models.MitreTechnique.create(insertTechnique);
        return convertMitreDoc(technique);
    }

    async createManyMitreTechniques(techniques: InsertMitreTechnique[]): Promise<MitreTechnique[]> {
        await this.ensureConnection();
        const created = await Models.MitreTechnique.insertMany(techniques);
        return created.map(convertMitreDoc);
    }

    // Artifact operations
    async getArtifactsByMalwareId(malwareId: string): Promise<Artifact[]> {
        await this.ensureConnection();
        const artifacts = await Models.Artifact.find({ malwareId });
        return artifacts.map(convertArtifactDoc);
    }

    async createArtifact(insertArtifact: InsertArtifact): Promise<Artifact> {
        await this.ensureConnection();
        const artifact = await Models.Artifact.create(insertArtifact);
        return convertArtifactDoc(artifact);
    }

    async deleteArtifact(id: string): Promise<boolean> {
        await this.ensureConnection();
        const result = await Models.Artifact.findByIdAndDelete(id);
        return !!result;
    }

    // Upload report operations
    async createUploadReport(insertReport: InsertUploadReport): Promise<UploadReport> {
        await this.ensureConnection();
        const report = await Models.UploadReport.create(insertReport);
        return convertUploadReportDoc(report);
    }

    async getUploadReportById(id: string): Promise<UploadReport | undefined> {
        await this.ensureConnection();
        const report = await Models.UploadReport.findById(id);
        return report ? convertUploadReportDoc(report) : undefined;
    }

    async updateUploadReport(id: string, data: Partial<InsertUploadReport>): Promise<UploadReport | undefined> {
        await this.ensureConnection();
        const report = await Models.UploadReport.findByIdAndUpdate(id, data, { new: true });
        return report ? convertUploadReportDoc(report) : undefined;
    }

    // Behavioral Trait operations
    async getBehavioralTraitsByMalwareId(malwareId: string): Promise<BehavioralTrait[]> {
        return [];
    }

    async createBehavioralTrait(insertTrait: InsertBehavioralTrait): Promise<BehavioralTrait> {
        throw new Error("MongoStorage: createBehavioralTrait not implemented");
    }

    async deleteBehavioralTrait(id: string): Promise<boolean> {
        return false;
    }

    async createManyBehavioralTraits(traits: InsertBehavioralTrait[]): Promise<BehavioralTrait[]> {
        return [];
    }

    // Execution Flow operations
    async updateExecutionFlow(malwareId: string, flow: any[]): Promise<any[]> {
        return flow;
    }

    async getExecutionFlowHistory(malwareId: string): Promise<ExecutionFlowHistory[]> {
        await this.ensureConnection();
        const history = await Models.ExecutionFlowHistory.find({ malwareId }).sort({ modifiedAt: -1 });
        return history.map(convertHistoryDoc);
    }

    async addExecutionFlowHistory(entry: InsertExecutionFlowHistory): Promise<ExecutionFlowHistory> {
        await this.ensureConnection();
        const history = await Models.ExecutionFlowHistory.create(entry);
        return convertHistoryDoc(history);
    }

    // Updated methods for IStorage compatibility
    async updateIOC(id: string, ioc: Partial<InsertIOC>): Promise<IOC | undefined> {
        await this.ensureConnection();
        const updated = await Models.IOC.findByIdAndUpdate(id, ioc, { new: true });
        return updated ? convertIOCDoc(updated) : undefined;
    }

    async updateMitreTechnique(id: string, data: Partial<InsertMitreTechnique>): Promise<MitreTechnique | undefined> {
        await this.ensureConnection();
        const updated = await Models.MitreTechnique.findByIdAndUpdate(id, data, { new: true });
        return updated ? convertMitreDoc(updated) : undefined;
    }

    async getArtifactById(id: string): Promise<Artifact | undefined> {
        await this.ensureConnection();
        const artifact = await Models.Artifact.findById(id);
        return artifact ? convertArtifactDoc(artifact) : undefined;
    }

    async updateArtifact(id: string, data: Partial<InsertArtifact>): Promise<Artifact | undefined> {
        await this.ensureConnection();
        const updated = await Models.Artifact.findByIdAndUpdate(id, data, { new: true });
        return updated ? convertArtifactDoc(updated) : undefined;
    }
}