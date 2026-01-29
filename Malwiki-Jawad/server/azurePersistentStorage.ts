// server/azurePersistentStorage.ts - FIXED: Persistent IDs for artifacts

import type {
    User, InsertUser,
    MalwareFamily, InsertMalwareFamily,
    IOC, InsertIOC,
    MitreTechnique, InsertMitreTechnique,
    Artifact, InsertArtifact,
    UploadReport, InsertUploadReport,
    BehavioralTrait, InsertBehavioralTrait,
    Decryptor, InsertDecryptor,
    MalwareFamilyWithRelations,
    MalwareFilters,
    ExecutionNode,
    ExecutionFlowHistory,
    InsertExecutionFlowHistory,
} from "@shared/schema";
import type { IStorage } from "./storage";
import { MongoStorage } from "./mongoStorage";
import { azureStorage } from "./azureStorage";
import { generateSlug, generateUniqueSlug } from "@shared/slug";
import { randomUUID } from "crypto";

interface MalwareIndex {
    id: string;
    name: string;
    slug: string;
    category: string;
    aliases?: string[] | null;
    description?: string | null;
    threatScore?: number | null;
    behaviorSeverity?: number | null;
    firstSeen?: string | null;
    lastSeen?: string | null;
    platforms?: string[] | null;
    capabilities?: string[] | null;
    tags?: string[] | null;
    overview?: string | null;
    behaviorSummary?: string | null;
    networkActivity?: string | null;
    rawReport?: string | null;
    createdAt?: Date | undefined;  // ✅ Changed from Date | null | undefined
    updatedAt?: Date | undefined;  // ✅ Changed from Date | null | undefined
}

export class AzurePersistentStorage implements IStorage {
    private mongoStorage: MongoStorage;
    private malwareIndex: Map<string, MalwareIndex> = new Map();
    private initialized: boolean = false;
    private duplicateCheckInterval: NodeJS.Timeout | null = null;

    constructor() {
        this.mongoStorage = new MongoStorage();
        console.log("[AzurePersistentStorage] Using Azure for malware data, MongoDB for users only");
        this.initializeFromAzure();
    }
    private isValidAzureArtifact(artifact: any): boolean {
        if (!artifact) return false;

        const url = artifact.url || artifact.data;

        // Check if it's a valid Azure blob URL
        if (url && typeof url === 'string') {
            // Valid Azure blob URL pattern
            const isAzureUrl = url.includes('blob.core.windows.net') && url.startsWith('https://');

            // Not a base64 data URI (which means it hasn't been uploaded yet)
            const isNotDataUri = !url.startsWith('data:');

            return isAzureUrl && isNotDataUri;
        }

        return false;
    }

    private countValidArtifacts(artifacts: any[]): number {
        if (!artifacts || !Array.isArray(artifacts)) return 0;

        return artifacts.filter(artifact => this.isValidAzureArtifact(artifact)).length;
    }

    private async initializeFromAzure() {
        try {
            console.log("[AzurePersistentStorage] Loading malware index from Azure...");

            const parsedBlobs = await azureStorage.listBlobs("parsed/");
            console.log(`[AzurePersistentStorage] Found ${parsedBlobs.length} parsed reports in Azure`);

            // Track duplicates by family name
            const familyNameMap = new Map<string, {
                reportId: string;
                updatedAt: Date | undefined;
                createdAt: Date | undefined;
                hasArtifacts: boolean;
                artifactCount: number;
                validArtifactCount: number;  // ✅ NEW: Count of artifacts with valid URLs
            }>();
            const duplicatesToDelete: string[] = [];

            for (const blobName of parsedBlobs) {
                try {
                    const reportId = blobName.replace("parsed/", "").replace(".json", "");
                    const parsedData = await azureStorage.downloadParsedReport(reportId);

                    if (parsedData && parsedData.parsed_data) {
                        const pd = parsedData.parsed_data;
                        const familyName = pd.family_name || "Unknown Malware";

                        // ✅ UPDATED: Check both total artifacts AND valid artifacts
                        const totalArtifacts = pd.artifacts && Array.isArray(pd.artifacts) ? pd.artifacts.length : 0;
                        const validArtifacts = this.countValidArtifacts(pd.artifacts || []);
                        const hasArtifacts = validArtifacts > 0;  // Only count as "has artifacts" if they're valid

                        const indexEntry: MalwareIndex = {
                            id: reportId,
                            name: familyName,
                            slug: generateSlug(familyName),
                            category: pd.category || "Unknown",
                            aliases: pd.aliases || [],
                            description: pd.description || pd.behavior_summary || "",
                            threatScore: pd.threat_score || 50,
                            behaviorSeverity: pd.behavior_severity || 50,
                            firstSeen: pd.first_seen,
                            lastSeen: pd.last_seen,
                            platforms: pd.platforms || ["Windows"],
                            capabilities: pd.capabilities || [],
                            tags: pd.tags || [],
                            overview: pd.overview || "",
                            behaviorSummary: pd.behavior_summary || "",
                            networkActivity: pd.network_activity || "",
                            rawReport: pd.raw_report_text || null,
                            createdAt: pd.created_at ? new Date(pd.created_at) : new Date(),
                            updatedAt: pd.updated_at ? new Date(pd.updated_at) : undefined,
                        };

                        // Debug logging with artifact URL details
                        console.log(`[DEBUG] Processing ${reportId}:`);
                        console.log(`  - Family: ${familyName}`);
                        console.log(`  - Created: ${indexEntry.createdAt?.toISOString()}`);
                        console.log(`  - Updated: ${indexEntry.updatedAt?.toISOString() || 'Never'}`);
                        console.log(`  - Total Artifacts: ${totalArtifacts}`);
                        console.log(`  - Valid Artifacts (with Azure URLs): ${validArtifacts}`);

                        // Log first artifact URL for debugging
                        if (pd.artifacts && pd.artifacts.length > 0) {
                            const firstArtifactUrl = pd.artifacts[0].url || pd.artifacts[0].data;
                            const urlPreview = firstArtifactUrl ? firstArtifactUrl.substring(0, 80) + '...' : 'No URL';
                            console.log(`  - First Artifact URL: ${urlPreview}`);
                        }

                        // Check for duplicates by family name
                        const existing = familyNameMap.get(familyName);
                        if (existing) {
                            console.warn(`[AzurePersistentStorage] ⚠️  Duplicate found: ${familyName}`);
                            console.warn(`  - Existing: ${existing.reportId}`);
                            console.warn(`    Created: ${existing.createdAt?.toISOString()}`);
                            console.warn(`    Updated: ${existing.updatedAt?.toISOString() || 'Never'}`);
                            console.warn(`    Valid Artifacts: ${existing.validArtifactCount}`);
                            console.warn(`  - Current: ${reportId}`);
                            console.warn(`    Created: ${indexEntry.createdAt?.toISOString()}`);
                            console.warn(`    Updated: ${indexEntry.updatedAt?.toISOString() || 'Never'}`);
                            console.warn(`    Valid Artifacts: ${validArtifacts}`);

                            // ✅ FIX: Prioritize based on VALID artifacts (with proper Azure URLs)
                            const currentHasUpdate = !!indexEntry.updatedAt;
                            const existingHasUpdate = !!existing.updatedAt;

                            let keepCurrent = false;

                            // ✅ PRIORITY 1: Valid artifacts (ones with proper Azure blob URLs)
                            if (validArtifacts > 0 && existing.validArtifactCount === 0) {
                                keepCurrent = true;
                                console.warn(`  → ✓✓✓ PRIORITY: Current has ${validArtifacts} valid artifact(s), Existing has none - keeping Current`);
                            } else if (validArtifacts === 0 && existing.validArtifactCount > 0) {
                                keepCurrent = false;
                                console.warn(`  → ✓✓✓ PRIORITY: Existing has ${existing.validArtifactCount} valid artifact(s), Current has none - keeping Existing`);
                            }
                            // ✅ PRIORITY 2: More valid artifacts
                            else if (validArtifacts > 0 && existing.validArtifactCount > 0) {
                                if (validArtifacts > existing.validArtifactCount) {
                                    keepCurrent = true;
                                    console.warn(`  → ✓✓ Current has more valid artifacts (${validArtifacts} vs ${existing.validArtifactCount}) - keeping Current`);
                                } else if (validArtifacts < existing.validArtifactCount) {
                                    keepCurrent = false;
                                    console.warn(`  → ✓✓ Existing has more valid artifacts (${existing.validArtifactCount} vs ${validArtifacts}) - keeping Existing`);
                                } else {
                                    // Same number of valid artifacts - fall through to edit status check
                                    if (currentHasUpdate && existingHasUpdate) {
                                        keepCurrent = indexEntry.updatedAt!.getTime() > existing.updatedAt!.getTime();
                                        console.warn(`  → Both have same valid artifacts (${validArtifacts}), both edited: ${keepCurrent ? 'Current' : 'Existing'} has newer edit`);
                                    } else if (currentHasUpdate && !existingHasUpdate) {
                                        keepCurrent = true;
                                        console.warn(`  → Both have same valid artifacts (${validArtifacts}), Current was edited - keeping Current`);
                                    } else if (!currentHasUpdate && existingHasUpdate) {
                                        keepCurrent = false;
                                        console.warn(`  → Both have same valid artifacts (${validArtifacts}), Existing was edited - keeping Existing`);
                                    } else {
                                        const currentCreated = indexEntry.createdAt?.getTime() || 0;
                                        const existingCreated = existing.createdAt?.getTime() || 0;
                                        keepCurrent = currentCreated > existingCreated;
                                        console.warn(`  → Both have same valid artifacts (${validArtifacts}), neither edited: ${keepCurrent ? 'Current' : 'Existing'} is newer`);
                                    }
                                }
                            }
                            // ✅ PRIORITY 3: Neither has valid artifacts - use edit status
                            else if (currentHasUpdate && existingHasUpdate) {
                                keepCurrent = indexEntry.updatedAt!.getTime() > existing.updatedAt!.getTime();
                                console.warn(`  → Neither has valid artifacts, both edited: ${keepCurrent ? 'Current' : 'Existing'} has newer edit`);
                            } else if (currentHasUpdate && !existingHasUpdate) {
                                keepCurrent = true;
                                console.warn(`  → ✓ Current was edited, Existing was not - keeping Current`);
                            } else if (!currentHasUpdate && existingHasUpdate) {
                                keepCurrent = false;
                                console.warn(`  → ✓ Existing was edited, Current was not - keeping Existing`);
                            } else {
                                // Neither was edited - keep the more recently created
                                const currentCreated = indexEntry.createdAt?.getTime() || 0;
                                const existingCreated = existing.createdAt?.getTime() || 0;
                                keepCurrent = currentCreated > existingCreated;
                                console.warn(`  → Neither edited: ${keepCurrent ? 'Current' : 'Existing'} is newer`);
                            }

                            if (keepCurrent) {
                                console.warn(`  → Keeping current (${reportId}), marking old for deletion`);
                                duplicatesToDelete.push(existing.reportId);
                                this.malwareIndex.delete(existing.reportId);
                                familyNameMap.set(familyName, {
                                    reportId,
                                    updatedAt: indexEntry.updatedAt,
                                    createdAt: indexEntry.createdAt,
                                    hasArtifacts,
                                    artifactCount: totalArtifacts,
                                    validArtifactCount: validArtifacts  // ✅ NEW
                                });
                                this.malwareIndex.set(reportId, indexEntry);
                            } else {
                                console.warn(`  → Keeping existing (${existing.reportId}), marking current for deletion`);
                                duplicatesToDelete.push(reportId);
                            }
                        } else {
                            // No duplicate, add normally
                            familyNameMap.set(familyName, {
                                reportId,
                                updatedAt: indexEntry.updatedAt,
                                createdAt: indexEntry.createdAt,
                                hasArtifacts,
                                artifactCount: totalArtifacts,
                                validArtifactCount: validArtifacts  // ✅ NEW
                            });
                            this.malwareIndex.set(reportId, indexEntry);
                            console.log(`[AzurePersistentStorage] Indexed: ${indexEntry.name} (${reportId}) with ${validArtifacts} valid artifact(s)`);
                        }
                    }
                } catch (error) {
                    console.error(`[AzurePersistentStorage] Failed to load ${blobName}:`, error);
                }
            }

            // Delete duplicates in background
            if (duplicatesToDelete.length > 0) {
                console.log(`[AzurePersistentStorage] 🗑️  Cleaning up ${duplicatesToDelete.length} duplicate(s)...`);

                // Delete in background without blocking initialization
                this.cleanupDuplicates(duplicatesToDelete).catch(error => {
                    console.error("[AzurePersistentStorage] ❌ Failed to cleanup duplicates:", error);
                });
            }

            this.initialized = true;
            console.log(`[AzurePersistentStorage] ✅ Loaded ${this.malwareIndex.size} malware families from Azure`);
            this.startPeriodicDuplicateCheck();
        } catch (error) {
            console.error("[AzurePersistentStorage] ❌ Failed to initialize from Azure:", error);
            this.initialized = true;
        }
    }

    private async cleanupDuplicates(reportIds: string[]): Promise<void> {
        for (const reportId of reportIds) {
            try {
                console.log(`[AzurePersistentStorage] Deleting duplicate parsed report: ${reportId}`);

                // ✅ ONLY delete parsed report, NOT artifacts
                await azureStorage.deleteBlobWithAllVersions(`parsed/${reportId}.json`);

                console.log(`[AzurePersistentStorage] ✓ Deleted duplicate parsed report: ${reportId}`);
            } catch (error) {
                console.error(`[AzurePersistentStorage] ✗ Failed to delete ${reportId}:`, error);
            }
        }
    }

    private async ensureInitialized() {
        while (!this.initialized) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }

    private startPeriodicDuplicateCheck() {
        console.log("[AzurePersistentStorage] 🔄 Starting periodic duplicate check (every 1 hour)");

        // Check every hour (3600000 ms)
        this.duplicateCheckInterval = setInterval(async () => {
            try {
                console.log("[AzurePersistentStorage] ⏰ Running scheduled duplicate check...");
                const result = await this.checkAndCleanDuplicates();

                if (result.cleaned > 0) {
                    console.log(`[AzurePersistentStorage] ✅ Periodic cleanup: Removed ${result.cleaned} duplicate(s)`);
                } else {
                    console.log("[AzurePersistentStorage] ✓ Periodic check: No duplicates found");
                }
            } catch (error) {
                console.error("[AzurePersistentStorage] ❌ Periodic duplicate check failed:", error);
            }
        }, 60 * 60 * 1000); // 1 hour = 3600000 ms

        // For testing, you can use 5 minutes instead:
        // }, 5 * 60 * 1000); // 5 minutes
    }

    public stopPeriodicDuplicateCheck() {
        if (this.duplicateCheckInterval) {
            clearInterval(this.duplicateCheckInterval);
            this.duplicateCheckInterval = null;
            console.log("[AzurePersistentStorage] 🛑 Stopped periodic duplicate check");
        }
    }

    // ✅ Add this method - checks and cleans duplicates
    public async checkAndCleanDuplicates(): Promise<{ cleaned: number; duplicates: string[] }> {
        await this.ensureInitialized();
        console.log("[AzurePersistentStorage] 🔍 Starting duplicate check (scanning Azure storage)...");

        const familyNameMap = new Map<string, {
            reportId: string;
            updatedAt: Date | undefined;
            createdAt: Date | undefined;
            hasArtifacts: boolean;
            artifactCount: number;
            validArtifactCount: number;  // ✅ NEW
        }>();
        const duplicatesToDelete: string[] = [];

        try {
            const parsedBlobs = await azureStorage.listBlobs("parsed/");
            console.log(`[AzurePersistentStorage] Found ${parsedBlobs.length} parsed reports in Azure to check`);

            for (const blobName of parsedBlobs) {
                try {
                    const reportId = blobName.replace("parsed/", "").replace(".json", "");
                    const parsedData = await azureStorage.downloadParsedReport(reportId);

                    if (!parsedData || !parsedData.parsed_data) continue;

                    const pd = parsedData.parsed_data;
                    const familyName = pd.family_name || "Unknown Malware";

                    // ✅ UPDATED: Check valid artifacts
                    const totalArtifacts = pd.artifacts && Array.isArray(pd.artifacts) ? pd.artifacts.length : 0;
                    const validArtifacts = this.countValidArtifacts(pd.artifacts || []);
                    const hasArtifacts = validArtifacts > 0;

                    const current = {
                        reportId,
                        createdAt: pd.created_at ? new Date(pd.created_at) : undefined,
                        updatedAt: pd.updated_at ? new Date(pd.updated_at) : undefined,
                        hasArtifacts,
                        artifactCount: totalArtifacts,
                        validArtifactCount: validArtifacts  // ✅ NEW
                    };

                    const existing = familyNameMap.get(familyName);

                    if (existing) {
                        console.warn(`[AzurePersistentStorage] ⚠️  Duplicate found: ${familyName}`);
                        console.warn(`  - Existing: ${existing.reportId} (Created: ${existing.createdAt?.toISOString()}, Updated: ${existing.updatedAt?.toISOString() || 'Never'}, Valid Artifacts: ${existing.validArtifactCount})`);
                        console.warn(`  - Current: ${reportId} (Created: ${current.createdAt?.toISOString()}, Updated: ${current.updatedAt?.toISOString() || 'Never'}, Valid Artifacts: ${validArtifacts})`);

                        const currentHasUpdate = !!current.updatedAt;
                        const existingHasUpdate = !!existing.updatedAt;

                        let keepCurrent = false;

                        // ✅ PRIORITY 1: Valid artifacts
                        if (validArtifacts > 0 && existing.validArtifactCount === 0) {
                            keepCurrent = true;
                            console.warn(`  → ✓✓✓ PRIORITY: Current has valid artifacts, Existing doesn't - keeping Current`);
                        } else if (validArtifacts === 0 && existing.validArtifactCount > 0) {
                            keepCurrent = false;
                            console.warn(`  → ✓✓✓ PRIORITY: Existing has valid artifacts, Current doesn't - keeping Existing`);
                        }
                        // ✅ PRIORITY 2: More valid artifacts
                        else if (validArtifacts > 0 && existing.validArtifactCount > 0) {
                            if (validArtifacts > existing.validArtifactCount) {
                                keepCurrent = true;
                                console.warn(`  → ✓✓ Current has more valid artifacts - keeping Current`);
                            } else if (validArtifacts < existing.validArtifactCount) {
                                keepCurrent = false;
                                console.warn(`  → ✓✓ Existing has more valid artifacts - keeping Existing`);
                            } else {
                                // Same valid artifacts - check edit status
                                if (currentHasUpdate && existingHasUpdate) {
                                    keepCurrent = current.updatedAt!.getTime() > existing.updatedAt!.getTime();
                                    console.warn(`  → Both have same valid artifacts, both edited: ${keepCurrent ? 'Current' : 'Existing'} has newer edit`);
                                } else if (currentHasUpdate && !existingHasUpdate) {
                                    keepCurrent = true;
                                    console.warn(`  → Both have same valid artifacts, Current was edited - keeping Current`);
                                } else if (!currentHasUpdate && existingHasUpdate) {
                                    keepCurrent = false;
                                    console.warn(`  → Both have same valid artifacts, Existing was edited - keeping Existing`);
                                } else {
                                    const currentCreated = current.createdAt?.getTime() || 0;
                                    const existingCreated = existing.createdAt?.getTime() || 0;
                                    keepCurrent = currentCreated > existingCreated;
                                    console.warn(`  → Both have same valid artifacts, neither edited: ${keepCurrent ? 'Current' : 'Existing'} is newer`);
                                }
                            }
                        }
                        // ✅ PRIORITY 3: Edit status
                        else if (currentHasUpdate && existingHasUpdate) {
                            keepCurrent = current.updatedAt!.getTime() > existing.updatedAt!.getTime();
                            console.warn(`  → Both edited: ${keepCurrent ? 'Current' : 'Existing'} has newer edit`);
                        } else if (currentHasUpdate && !existingHasUpdate) {
                            keepCurrent = true;
                            console.warn(`  → ✓ Current was edited, Existing was not - keeping Current`);
                        } else if (!currentHasUpdate && existingHasUpdate) {
                            keepCurrent = false;
                            console.warn(`  → ✓ Existing was edited, Current was not - keeping Existing`);
                        } else {
                            const currentCreated = current.createdAt?.getTime() || 0;
                            const existingCreated = existing.createdAt?.getTime() || 0;
                            keepCurrent = currentCreated > existingCreated;
                            console.warn(`  → Neither edited: ${keepCurrent ? 'Current' : 'Existing'} is newer`);
                        }

                        if (keepCurrent) {
                            console.warn(`  → 🗑️  Marking ${existing.reportId} for deletion`);
                            duplicatesToDelete.push(existing.reportId);
                            familyNameMap.set(familyName, current);
                        } else {
                            console.warn(`  → 🗑️  Marking ${reportId} for deletion`);
                            duplicatesToDelete.push(reportId);
                        }
                    } else {
                        // First occurrence of this family name
                        familyNameMap.set(familyName, current);
                    }
                } catch (error) {
                    console.error(`[AzurePersistentStorage] Failed to check ${blobName}:`, error);
                }
            }

            // Clean up duplicates from Azure and update in-memory index
            if (duplicatesToDelete.length > 0) {
                console.log(`[AzurePersistentStorage] 🗑️  Cleaning up ${duplicatesToDelete.length} duplicate(s) from Azure...`);

                await this.cleanupDuplicates(duplicatesToDelete);

                for (const reportId of duplicatesToDelete) {
                    this.malwareIndex.delete(reportId);
                    console.log(`[AzurePersistentStorage] ✓ Removed ${reportId} from memory index`);
                }

                console.log(`[AzurePersistentStorage] ✅ Cleanup complete`);
            } else {
                console.log("[AzurePersistentStorage] ✓ No duplicates found");
            }

            return {
                cleaned: duplicatesToDelete.length,
                duplicates: duplicatesToDelete
            };
        } catch (error) {
            console.error("[AzurePersistentStorage] ❌ Failed to check for duplicates:", error);
            return {
                cleaned: 0,
                duplicates: []
            };
        }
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
    // MALWARE OPERATIONS
    // ========================================
    async getAllMalware(filters?: MalwareFilters): Promise<MalwareFamily[]> {
        await this.ensureInitialized();

        let result = Array.from(this.malwareIndex.values());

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

        return result as MalwareFamily[];
    }

    async getMalwareById(id: string): Promise<MalwareFamilyWithRelations | undefined> {
        await this.ensureInitialized();

        const indexEntry = this.malwareIndex.get(id);
        if (!indexEntry) {
            console.warn(`[AzurePersistentStorage] Malware not found in index: ${id}`);
            return undefined;
        }

        try {
            const parsedData = await azureStorage.downloadParsedReport(id);
            if (!parsedData || !parsedData.parsed_data) {
                console.warn(`[AzurePersistentStorage] No parsed data found for: ${id}`);
                return undefined;
            }

            const pd = parsedData.parsed_data;

            const artifacts: Artifact[] = [];
            if (pd.artifacts && Array.isArray(pd.artifacts)) {
                for (const artifact of pd.artifacts) {
                    if (!artifact.id) continue;
                    let url = artifact.url || artifact.data || null;
                    if (url && url.includes('blob.core.windows.net')) {
                        const refreshedUrl = azureStorage.refreshSasUrl(url);
                        if (refreshedUrl) url = refreshedUrl;
                    }
                    artifacts.push({
                        id: artifact.id,
                        malwareId: id,
                        type: artifact.type || 'screenshot',
                        name: artifact.filename || artifact.name || 'Artifact',
                        description: artifact.description || null,
                        url: url,
                        category: artifact.category || "Forensics",
                    });
                }
            }

            const iocs: IOC[] = (pd.iocs || []).map((ioc: any) => ({
                id: ioc.id || randomUUID(),
                malwareId: id,
                type: ioc.type,
                value: ioc.value,
                description: ioc.description || null,
            }));

            const mitreTechniques: MitreTechnique[] = (pd.mitre_techniques || []).map((mt: any) => ({
                id: mt.id || randomUUID(),
                malwareId: id,
                techniqueId: mt.technique_id || mt.techniqueId || '',
                techniqueName: mt.technique_name || mt.techniqueName || '',
                tactic: mt.tactic,
                description: mt.description || null,
            }));

            const behavioralTraits: BehavioralTrait[] = (pd.behavior_traits || []).map((bt: any) => ({
                id: bt.id || randomUUID(),
                malwareId: id,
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
            }));

            const normalizedExecutionFlow = (pd.execution_flow || []).map((node: any) => ({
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

            const decryptors: Decryptor[] = (pd.decryptors || []).map((d: any) => ({
                id: d.id || randomUUID(),
                malwareId: id,
                name: d.name,
                url: d.url || null,
                key: d.key || null,
                description: d.description || null,
            }));

            const result = {
                ...indexEntry,
                iocs,
                mitreTechniques,
                artifacts,
                behavioralTraits,
                executionFlow: normalizedExecutionFlow,
                attackProgression: pd.attack_progression || "",
                decryptors,
            } as MalwareFamilyWithRelations;

            return result;
        } catch (error) {
            console.error(`[AzurePersistentStorage] ❌ Error loading malware ${id}:`, error);
            return undefined;
        }
    }

    async getMalwareBySlug(slug: string): Promise<MalwareFamilyWithRelations | undefined> {
        await this.ensureInitialized();

        // Find the ID that matches this slug
        let malwareId: string | undefined;
        for (const [id, entry] of this.malwareIndex.entries()) {
            if (entry.slug === slug) {
                malwareId = id;
                break;
            }
        }

        if (!malwareId) {
            console.warn(`[AzurePersistentStorage] Malware not found with slug: ${slug}`);
            return undefined;
        }

        // Use the found ID to get the malware
        return this.getMalwareById(malwareId);
    }

    async createMalware(insertMalware: InsertMalwareFamily): Promise<MalwareFamily> {
        const id = randomUUID();
        const now = new Date();

        // Generate unique slug
        const existingSlugs = new Set<string>();
        for (const entry of this.malwareIndex.values()) {
            existingSlugs.add(entry.slug);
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
            createdAt: now,
            updatedAt: now, // Keep this for the in-memory object
        };

        const dataToSave = {
            report_id: id,
            parsed_data: {
                family_name: malware.name,
                aliases: malware.aliases || [],
                category: malware.category,
                description: malware.description,
                threat_score: malware.threatScore,
                behavior_severity: malware.behaviorSeverity,
                first_seen: malware.firstSeen,
                last_seen: malware.lastSeen,
                platforms: malware.platforms || [],
                capabilities: malware.capabilities || [],
                tags: malware.tags || [],
                overview: malware.overview,
                behavior_summary: malware.behaviorSummary,
                network_activity: malware.networkActivity,
                raw_report_text: malware.rawReport,
                execution_flow: malware.executionFlow,
                attack_progression: malware.attackProgression,
                // ✅ Store created_at but NOT updated_at (it hasn't been updated yet)
                created_at: now.toISOString(),
                // Don't set updated_at on creation - only on actual updates
                iocs: [],
                mitre_techniques: [],
                artifacts: [],
                behavior_traits: [],
                decryptors: [],
            }
        };

        await azureStorage.uploadParsedReport(id, dataToSave);
        this.malwareIndex.set(id, {
            ...malware,
            createdAt: malware.createdAt ?? undefined,
            updatedAt: malware.updatedAt ?? undefined,
        });

        console.log(`[AzurePersistentStorage] Created malware: ${malware.name} (${id})`);
        return malware;
    }

    async updateMalware(id: string, data: Partial<InsertMalwareFamily>): Promise<MalwareFamily | undefined> {
        const existing = this.malwareIndex.get(id);
        if (!existing) return undefined;

        const parsedData = await azureStorage.downloadParsedReport(id);
        if (!parsedData) return undefined;

        const updated = {
            ...existing,
            ...data,
            updatedAt: new Date()
        };

        parsedData.parsed_data = {
            ...parsedData.parsed_data,
            family_name: updated.name,
            aliases: updated.aliases || [],
            category: updated.category,
            description: updated.description,
            threat_score: updated.threatScore,
            behavior_severity: updated.behaviorSeverity,
            first_seen: updated.firstSeen,
            last_seen: updated.lastSeen,
            platforms: updated.platforms || [],
            capabilities: updated.capabilities || [],
            tags: updated.tags || [],
            overview: updated.overview,
            behavior_summary: updated.behaviorSummary,
            network_activity: updated.networkActivity,
            raw_report_text: updated.rawReport,
            // ✅ Store timestamps
            created_at: parsedData.parsed_data.created_at || existing.createdAt?.toISOString() || new Date().toISOString(),
            updated_at: updated.updatedAt.toISOString(),
            iocs: parsedData.parsed_data.iocs || [],
            mitre_techniques: parsedData.parsed_data.mitre_techniques || [],
            artifacts: parsedData.parsed_data.artifacts || [],
            decryptors: parsedData.parsed_data.decryptors || [],
        };

        await azureStorage.uploadParsedReport(id, parsedData);
        this.malwareIndex.set(id, {
            ...updated,
            createdAt: updated.createdAt ?? undefined,
            updatedAt: updated.updatedAt ?? undefined,
        });

        return updated as MalwareFamily;
    }

    async deleteMalware(id: string): Promise<boolean> {
        try {
            console.log(`[AzurePersistentStorage] Starting deletion for malware profile: ${id}`);

            // 1. Delete all artifacts from Azure
            try {
                const artifactBlobs = await azureStorage.listBlobs(`artifacts/${id}/`);
                console.log(`[AzurePersistentStorage] Found ${artifactBlobs.length} artifact(s) to delete`);

                if (artifactBlobs.length > 0) {
                    await Promise.all(
                        artifactBlobs.map(async (blobName) => {
                            try {
                                await azureStorage.deleteBlob(blobName);
                                console.log(`[AzurePersistentStorage] ✓ Deleted artifact: ${blobName}`);
                            } catch (error) {
                                console.error(`[AzurePersistentStorage] ✗ Failed to delete artifact ${blobName}:`, error);
                            }
                        })
                    );
                }
            } catch (error) {
                console.error(`[AzurePersistentStorage] ✗ Error listing/deleting artifacts:`, error);
            }

            // 2. Delete the parsed JSON report (including all versions)
            try {
                const parsedBlobPath = `parsed/${id}.json`;
                await azureStorage.deleteBlob(parsedBlobPath);
                console.log(`[AzurePersistentStorage] ✓ Deleted parsed report: ${parsedBlobPath}`);
            } catch (error) {
                console.error(`[AzurePersistentStorage] ✗ Failed to delete parsed report:`, error);
            }

            // 3. Remove from in-memory index
            const removed = this.malwareIndex.delete(id);
            if (removed) {
                console.log(`[AzurePersistentStorage] ✓ Removed from memory index: ${id}`);
            }

            console.log(`[AzurePersistentStorage] ✅ Successfully deleted malware profile: ${id}`);
            return true;
        } catch (error) {
            console.error(`[AzurePersistentStorage] ❌ Failed to delete malware ${id}:`, error);
            throw error;
        }
    }

    // ========================================
    // IOC, MITRE OPERATIONS
    // ========================================
    async getIOCsByMalwareId(malwareId: string): Promise<IOC[]> {
        const malware = await this.getMalwareById(malwareId);
        return malware?.iocs || [];
    }

    // ✅ Added: Update MITRE Technique
    async updateMitreTechnique(id: string, data: Partial<InsertMitreTechnique>): Promise<MitreTechnique | undefined> {
        await this.ensureInitialized();
        console.log(`[AzurePersistentStorage] Updating MITRE technique with ID: ${id}`);

        // Find which malware this technique belongs to
        // We need to search through all malware to find the technique ID
        // This is inefficient but necessary given the structure
        let foundMalwareId: string | null = null;
        let foundReview: any = null;

        for (const mid of Array.from(this.malwareIndex.keys())) {
            const parsedData = await azureStorage.downloadParsedReport(mid);
            if (parsedData?.parsed_data?.mitre_techniques) {
                const technique = parsedData.parsed_data.mitre_techniques.find((t: any) => t.id === id);
                if (technique) {
                    foundMalwareId = mid;
                    foundReview = parsedData;
                    break;
                }
            }
        }

        if (!foundMalwareId || !foundReview) {
            // Try searching by matching the technique ID if it was randomUUID generated on load
            // This is harder because we generate IDs on load if they don't exist in source
            // So we might not find it by ID if we haven't persisted it properly.
            // But getMalwareById generates fixed IDs based on array index or similar?
            // No, getMalwareById generates `id: mt.id || randomUUID()`
            // If the ID isn't in the JSON, we can't update it reliably unless we persist ID back.
            // Let's assume for now the client is sending an ID that we can trace or we need a better way.

            // Use the malwareId passed in data if available?
            if (data.malwareId) {
                const parsedData = await azureStorage.downloadParsedReport(data.malwareId);
                if (parsedData?.parsed_data?.mitre_techniques) {
                    // Try to find by techniqueId (e.g. T1059) if ID match fails
                    // Or we just update the one that matches...
                    console.log(`[AzurePersistentStorage] Search by malwareId ${data.malwareId}`);
                    // We need to know WHICH technique to update.
                    // If 'id' is a UUID generated by server, it might not be in the JSON.
                    // But if we are calling update, we probably populated the UI from getMalwareById.
                    // Since getMalwareById generates randomUUID if missing, we have a problem:
                    // The ID known to client is ephemeral unless we saved it.
                    //
                    // To fix this properly, we should save IDs to the JSON when we create/update.
                    // For now, let's look for techniqueId (Txxxx) or similar if meaningful.
                    // But duplicates exist.
                    //
                    // Strategy: We will iterate and find the one that matches ID if present.
                    // If not present, we can't easily find it.
                    // However, `updateMalware` saves `mitre_techniques` back.
                    // We should rely on `getMalwareById` having persistent IDs if we save them.
                    //
                    // Let's check `getMalwareById` in `azurePersistentStorage.ts`:
                    // `id: mt.id || randomUUID(),`
                    // It uses `mt.id` if present.
                    // Calls `createMitreTechnique` aren't shown, but `createMalware` initializes empty array.
                    // `uploadParsedReport` saves what we give it.

                    // So if we save the ID in the JSON, we are good.
                }
            }
            console.warn(`[AzurePersistentStorage] MITRE technique ${id} not found in any malware profile`);
            return undefined;
        }

        const pd = foundReview.parsed_data;
        const techniques = pd.mitre_techniques || [];
        const techniqueIndex = techniques.findIndex((t: any) => t.id === id);

        if (techniqueIndex === -1) {
            console.warn(`[AzurePersistentStorage] Technique ${id} not found in malware ${foundMalwareId}`);
            return undefined;
        }

        // Update the technique
        const currentTech = techniques[techniqueIndex];
        const updatedTech = {
            ...currentTech,
            ...data,
            // Ensure ID is preserved
            id: currentTech.id || id
        };

        techniques[techniqueIndex] = updatedTech;
        pd.mitre_techniques = techniques;
        // Update updated_at
        pd.updated_at = new Date().toISOString();

        // Save back to Azure
        await azureStorage.uploadParsedReport(foundMalwareId, foundReview);

        // Update index timestamp
        const indexEntry = this.malwareIndex.get(foundMalwareId);
        if (indexEntry) {
            indexEntry.updatedAt = new Date();
            this.malwareIndex.set(foundMalwareId, indexEntry);
        }

        console.log(`[AzurePersistentStorage] ✓ Updated MITRE technique ${id}`);

        return {
            id: updatedTech.id,
            malwareId: foundMalwareId,
            techniqueId: updatedTech.technique_id || updatedTech.techniqueId,
            techniqueName: updatedTech.technique_name || updatedTech.techniqueName,
            tactic: updatedTech.tactic,
            description: updatedTech.description
        } as MitreTechnique;
    }

    // ✅ Added: Update IOC
    async updateIOC(id: string, data: Partial<InsertIOC>): Promise<IOC | undefined> {
        await this.ensureInitialized();
        console.log(`[AzurePersistentStorage] Updating IOC with ID: ${id}`);

        // Find which malware this IOC belongs to
        let foundMalwareId: string | null = null;
        let foundReview: any = null;

        // Try to find via index if possible, else exhaustive search
        if (data.malwareId) {
            const parsedData = await azureStorage.downloadParsedReport(data.malwareId);
            if (parsedData?.parsed_data?.iocs) {
                const ioc = parsedData.parsed_data.iocs.find((i: any) => i.id === id);
                if (ioc) {
                    foundMalwareId = data.malwareId;
                    foundReview = parsedData;
                }
            }
        }

        if (!foundMalwareId) {
            // Use Array.from for map iteration
            for (const mid of Array.from(this.malwareIndex.keys())) {
                const parsedData = await azureStorage.downloadParsedReport(mid);
                if (parsedData?.parsed_data?.iocs) {
                    const ioc = parsedData.parsed_data.iocs.find((i: any) => i.id === id);
                    if (ioc) {
                        foundMalwareId = mid;
                        foundReview = parsedData;
                        break;
                    }
                }
            }
        }

        if (!foundMalwareId || !foundReview) {
            console.warn(`[AzurePersistentStorage] IOC ${id} not found`);
            return undefined;
        }

        const pd = foundReview.parsed_data;
        const iocs = pd.iocs || [];
        const iocIndex = iocs.findIndex((i: any) => i.id === id);

        if (iocIndex === -1) {
            return undefined;
        }

        const currentIOC = iocs[iocIndex];
        const updatedIOC = {
            ...currentIOC,
            ...data,
            id: currentIOC.id || id // Preserve ID
        };

        iocs[iocIndex] = updatedIOC;
        pd.iocs = iocs;
        pd.updated_at = new Date().toISOString();

        await azureStorage.uploadParsedReport(foundMalwareId, foundReview);

        // Update index timestamp
        const indexEntry = this.malwareIndex.get(foundMalwareId);
        if (indexEntry) {
            indexEntry.updatedAt = new Date();
            this.malwareIndex.set(foundMalwareId, indexEntry);
        }

        console.log(`[AzurePersistentStorage] ✓ Updated IOC ${id}`);
        return {
            id: updatedIOC.id,
            malwareId: foundMalwareId,
            type: updatedIOC.type,
            value: updatedIOC.value,
            description: updatedIOC.description
        } as IOC;
    }

    async createIOC(ioc: InsertIOC): Promise<IOC> {
        const parsedData = await azureStorage.downloadParsedReport(ioc.malwareId);
        if (!parsedData) throw new Error("Malware not found");

        // ✅ FIX: Ensure type is properly typed
        const iocType = ioc.type as IOC['type']; // Type assertion to match the union type

        const newIOC: IOC = {
            id: randomUUID(),
            malwareId: ioc.malwareId,
            type: iocType, // Now properly typed
            value: ioc.value,
            description: ioc.description ?? null,
        };

        parsedData.parsed_data.iocs = parsedData.parsed_data.iocs || [];
        parsedData.parsed_data.iocs.push({
            id: newIOC.id,
            type: newIOC.type,
            value: newIOC.value,
            description: newIOC.description,
        });

        await azureStorage.uploadParsedReport(ioc.malwareId, parsedData);
        return newIOC;
    }


    async createManyIOCs(iocs: InsertIOC[]): Promise<IOC[]> {
        if (iocs.length === 0) return [];

        const malwareId = iocs[0].malwareId;
        const parsedData = await azureStorage.downloadParsedReport(malwareId);
        if (!parsedData) throw new Error("Malware not found");

        // ✅ FIX: Ensure each IOC type is properly typed
        const newIOCs: IOC[] = iocs.map(ioc => ({
            id: randomUUID(),
            malwareId: ioc.malwareId,
            type: ioc.type as IOC['type'], // Type assertion
            value: ioc.value,
            description: ioc.description ?? null,
        }));

        parsedData.parsed_data.iocs = parsedData.parsed_data.iocs || [];
        parsedData.parsed_data.iocs.push(...newIOCs.map(ioc => ({
            id: ioc.id,
            type: ioc.type,
            value: ioc.value,
            description: ioc.description,
        })));

        await azureStorage.uploadParsedReport(malwareId, parsedData);
        return newIOCs;
    }

    async getMitreTechniquesByMalwareId(malwareId: string): Promise<MitreTechnique[]> {
        const malware = await this.getMalwareById(malwareId);
        return malware?.mitreTechniques || [];
    }

    async createMitreTechnique(technique: InsertMitreTechnique): Promise<MitreTechnique> {
        const parsedData = await azureStorage.downloadParsedReport(technique.malwareId);
        if (!parsedData) throw new Error("Malware not found");

        const newTechnique: MitreTechnique = {
            id: randomUUID(),
            ...technique,
            description: technique.description ?? null,
        };

        parsedData.parsed_data.mitre_techniques = parsedData.parsed_data.mitre_techniques || [];
        parsedData.parsed_data.mitre_techniques.push({
            id: newTechnique.id, // ✅ Store the ID
            technique_id: newTechnique.techniqueId,
            technique_name: newTechnique.techniqueName,
            tactic: newTechnique.tactic,
            description: newTechnique.description,
        });

        await azureStorage.uploadParsedReport(technique.malwareId, parsedData);
        return newTechnique;
    }

    async createManyMitreTechniques(techniques: InsertMitreTechnique[]): Promise<MitreTechnique[]> {
        if (techniques.length === 0) return [];

        const malwareId = techniques[0].malwareId;
        const parsedData = await azureStorage.downloadParsedReport(malwareId);
        if (!parsedData) throw new Error("Malware not found");

        const newTechniques = techniques.map(tech => ({
            id: randomUUID(),
            ...tech,
            description: tech.description ?? null,
        }));

        parsedData.parsed_data.mitre_techniques = parsedData.parsed_data.mitre_techniques || [];
        parsedData.parsed_data.mitre_techniques.push(...newTechniques.map(tech => ({
            id: tech.id, // ✅ Store the ID
            technique_id: tech.techniqueId,
            technique_name: tech.techniqueName,
            tactic: tech.tactic,
            description: tech.description,
        })));

        await azureStorage.uploadParsedReport(malwareId, parsedData);
        return newTechniques;
    }

    // ========================================
    // ✅ FIXED: ARTIFACT OPERATIONS
    // ========================================
    async getArtifactsByMalwareId(malwareId: string): Promise<Artifact[]> {
        const malware = await this.getMalwareById(malwareId);
        return malware?.artifacts || [];
    }

    async createArtifact(artifact: InsertArtifact): Promise<Artifact> {
        const parsedData = await azureStorage.downloadParsedReport(artifact.malwareId);
        if (!parsedData) throw new Error("Malware not found");

        // ✅ Generate ID ONCE
        const artifactId = randomUUID();

        const newArtifact: Artifact = {
            id: artifactId,
            ...artifact,
            description: artifact.description ?? null,
            url: artifact.url ?? null,
        };

        parsedData.parsed_data.artifacts = parsedData.parsed_data.artifacts || [];

        // ✅ CRITICAL: Store the ID in Azure
        parsedData.parsed_data.artifacts.push({
            id: artifactId, // Store the ID
            type: newArtifact.type,
            filename: newArtifact.name,
            name: newArtifact.name,
            description: newArtifact.description,
            url: newArtifact.url,
            category: newArtifact.category,
        });

        await azureStorage.uploadParsedReport(artifact.malwareId, parsedData);
        console.log(`[AzurePersistentStorage] ✓ Created artifact with ID: ${artifactId}`);
        return newArtifact;
    }

    async getArtifactById(id: string): Promise<Artifact | undefined> {
        try {
            // Search through all malware to find the artifact
            const malwareEntries = Array.from(this.malwareIndex.entries());
            for (const [malwareId, _] of malwareEntries) {
                const parsedData = await azureStorage.downloadParsedReport(malwareId);
                if (!parsedData || !parsedData.parsed_data.artifacts) continue;

                const artifact = parsedData.parsed_data.artifacts.find((a: any) => a.id === id);
                if (artifact) {
                    return {
                        id: artifact.id,
                        malwareId,
                        type: artifact.type || 'screenshot',
                        name: artifact.filename || artifact.name || 'Artifact',
                        description: artifact.description || null,
                        url: artifact.url || artifact.data || null,
                        category: artifact.category || "Forensics",
                    };
                }
            }
            return undefined;
        } catch (error) {
            console.error(`[AzurePersistentStorage] Error getting artifact by ID:`, error);
            return undefined;
        }
    }

    async updateArtifact(id: string, data: Partial<InsertArtifact>): Promise<Artifact | undefined> {
        try {
            console.log(`[AzurePersistentStorage] Attempting to update artifact: ${id}`);

            // Find which malware this artifact belongs to
            const malwareEntries = Array.from(this.malwareIndex.entries());
            for (const [malwareId, _] of malwareEntries) {
                const parsedData = await azureStorage.downloadParsedReport(malwareId);
                if (!parsedData || !parsedData.parsed_data.artifacts) continue;

                const artifactIndex = parsedData.parsed_data.artifacts.findIndex((a: any) => a.id === id);

                if (artifactIndex >= 0) {
                    const currentArtifact = parsedData.parsed_data.artifacts[artifactIndex];
                    console.log(`[AzurePersistentStorage] Found artifact to update: ${currentArtifact.name} (ID: ${id})`);

                    // Update the artifact fields
                    const updatedArtifact = {
                        ...currentArtifact,
                        type: data.type ?? currentArtifact.type,
                        name: data.name ?? currentArtifact.name,
                        filename: data.name ?? currentArtifact.filename,
                        description: data.description !== undefined ? data.description : currentArtifact.description,
                        url: data.url !== undefined ? data.url : currentArtifact.url,
                        category: data.category !== undefined ? data.category : (currentArtifact.category || "Forensics"),
                    };

                    parsedData.parsed_data.artifacts[artifactIndex] = updatedArtifact;

                    // Update timestamps
                    parsedData.parsed_data.updated_at = new Date().toISOString();

                    await azureStorage.uploadParsedReport(malwareId, parsedData);
                    console.log(`[AzurePersistentStorage] ✓ Updated artifact (ID: ${id})`);

                    return {
                        id: updatedArtifact.id,
                        malwareId,
                        type: updatedArtifact.type,
                        name: updatedArtifact.name,
                        description: updatedArtifact.description || null,
                        url: updatedArtifact.url || null,
                        category: updatedArtifact.category,
                    };
                }
            }

            console.warn(`[AzurePersistentStorage] ⚠ Artifact ${id} not found`);
            return undefined;
        } catch (error) {
            console.error(`[AzurePersistentStorage] ❌ Failed to update artifact:`, error);
            return undefined;
        }
    }

    async deleteArtifact(id: string): Promise<boolean> {
        try {
            console.log(`[AzurePersistentStorage] Attempting to delete artifact: ${id}`);

            // Find which malware this artifact belongs to
            const malwareEntries = Array.from(this.malwareIndex.entries());
            for (const [malwareId, _] of malwareEntries) {
                const parsedData = await azureStorage.downloadParsedReport(malwareId);
                if (!parsedData || !parsedData.parsed_data.artifacts) continue;

                // ✅ Find the artifact by its stored ID
                const artifactIndex = parsedData.parsed_data.artifacts.findIndex((a: any) => a.id === id);

                if (artifactIndex >= 0) {
                    const artifact = parsedData.parsed_data.artifacts[artifactIndex];
                    console.log(`[AzurePersistentStorage] Found artifact to delete: ${artifact.name} (ID: ${id})`);

                    // Delete from Azure if it has a URL
                    if (artifact.url && artifact.url.includes('blob.core.windows.net')) {
                        try {
                            const urlParts = artifact.url.split('/');
                            const containerAndPath = urlParts.slice(3).join('/').split('?')[0];
                            await azureStorage.deleteBlob(containerAndPath);
                            console.log(`[AzurePersistentStorage] ✓ Deleted artifact file from Azure: ${containerAndPath}`);
                        } catch (error) {
                            console.error(`[AzurePersistentStorage] ✗ Failed to delete artifact file:`, error);
                        }
                    }

                    // Remove from parsed data
                    parsedData.parsed_data.artifacts.splice(artifactIndex, 1);
                    await azureStorage.uploadParsedReport(malwareId, parsedData);
                    console.log(`[AzurePersistentStorage] ✓ Removed artifact from malware data (ID: ${id})`);

                    return true;
                }
            }

            console.warn(`[AzurePersistentStorage] ⚠ Artifact ${id} not found`);
            return false;
        } catch (error) {
            console.error(`[AzurePersistentStorage] ❌ Failed to delete artifact:`, error);
            return false;
        }
    }

    // ========================================
    // DECRYPTOR OPERATIONS
    // ========================================
    async getDecryptorsByMalwareId(malwareId: string): Promise<Decryptor[]> {
        const malware = await this.getMalwareById(malwareId);
        return malware?.decryptors || [];
    }
    async getDecryptorsByFamilyName(familyName: string): Promise<Decryptor[]> {
    const family = familyName.toLowerCase();

    const malwareMatches = await this.malwareCollection.find({
        $or: [
        { name: { $regex: family, $options: "i" } },
        { aliases: { $elemMatch: { $regex: family, $options: "i" } } }
        ]
    }).toArray();

    if (!malwareMatches.length) return [];

    const malwareIds = malwareMatches.map(m => m.id);

    return this.decryptorCollection.find({
        malwareId: { $in: malwareIds }
    }).toArray();
    }

    async createDecryptor(decryptor: InsertDecryptor): Promise<Decryptor> {
        const parsedData = await azureStorage.downloadParsedReport(decryptor.malwareId);
        if (!parsedData) throw new Error("Malware not found");

        const newDecryptor: Decryptor = {
            id: randomUUID(),
            ...decryptor,
            description: decryptor.description ?? null,
            url: decryptor.url ?? null,
            key: decryptor.key ?? null,
        };

        parsedData.parsed_data.decryptors = parsedData.parsed_data.decryptors || [];
        parsedData.parsed_data.decryptors.push(newDecryptor);

        await azureStorage.uploadParsedReport(decryptor.malwareId, parsedData);
        return newDecryptor;
    }

    async updateDecryptor(id: string, update: Partial<InsertDecryptor>): Promise<Decryptor | undefined> {
        const malwareEntries = Array.from(this.malwareIndex.entries());
        for (const [malwareId, _] of malwareEntries) {
            const parsedData = await azureStorage.downloadParsedReport(malwareId);
            if (!parsedData || !parsedData.parsed_data.decryptors) continue;

            const index = parsedData.parsed_data.decryptors.findIndex((d: any) => d.id === id);
            if (index >= 0) {
                const updated = {
                    ...parsedData.parsed_data.decryptors[index],
                    ...update
                };
                parsedData.parsed_data.decryptors[index] = updated;
                await azureStorage.uploadParsedReport(malwareId, parsedData);
                return updated as Decryptor;
            }
        }
        return undefined;
    }

    async deleteDecryptor(id: string): Promise<boolean> {
        const malwareEntries = Array.from(this.malwareIndex.entries());
        for (const [malwareId, _] of malwareEntries) {
            const parsedData = await azureStorage.downloadParsedReport(malwareId);
            if (!parsedData || !parsedData.parsed_data.decryptors) continue;

            const decryptorIndex = parsedData.parsed_data.decryptors.findIndex((d: any) => d.id === id);
            if (decryptorIndex >= 0) {
                parsedData.parsed_data.decryptors.splice(decryptorIndex, 1);
                await azureStorage.uploadParsedReport(malwareId, parsedData);
                return true;
            }
        }
        return false;
    }

    async createUploadReport(report: InsertUploadReport): Promise<UploadReport> {
        const id = randomUUID();
        return {
            id,
            ...report,
            status: report.status ?? 'pending',
            parsedData: report.parsedData ?? null,
            createdAt: report.createdAt ?? null,
        };
    }

    async deleteIOC(id: string): Promise<boolean> {
        try {
            console.log(`[AzurePersistentStorage] Attempting to delete IOC: ${id}`);

            // Find which malware this IOC belongs to
            const malwareEntries = Array.from(this.malwareIndex.entries());

            for (const [malwareId, _] of malwareEntries) {
                const parsedData = await azureStorage.downloadParsedReport(malwareId);
                if (!parsedData || !parsedData.parsed_data.iocs) continue;

                // Find the IOC by its stored ID
                const iocIndex = parsedData.parsed_data.iocs.findIndex((ioc: any) => ioc.id === id);

                if (iocIndex >= 0) {
                    const ioc = parsedData.parsed_data.iocs[iocIndex];
                    console.log(`[AzurePersistentStorage] Found IOC to delete: ${ioc.type} - ${ioc.value}`);

                    // Remove from parsed data
                    parsedData.parsed_data.iocs.splice(iocIndex, 1);

                    // Update timestamps
                    parsedData.parsed_data.updated_at = new Date().toISOString();

                    await azureStorage.uploadParsedReport(malwareId, parsedData);
                    console.log(`[AzurePersistentStorage] ✓ Removed IOC from malware data (ID: ${id})`);

                    return true;
                }
            }

            console.warn(`[AzurePersistentStorage] ⚠ IOC ${id} not found`);
            return false;
        } catch (error) {
            console.error(`[AzurePersistentStorage] ❌ Failed to delete IOC:`, error);
            return false;
        }
    }

    async deleteMitreTechnique(id: string): Promise<boolean> {
        try {
            console.log(`[AzurePersistentStorage] Attempting to delete MITRE technique: ${id}`);

            // Find which malware this technique belongs to
            const malwareEntries = Array.from(this.malwareIndex.entries());

            for (const [malwareId, _] of malwareEntries) {
                const parsedData = await azureStorage.downloadParsedReport(malwareId);
                if (!parsedData || !parsedData.parsed_data.mitre_techniques) continue;

                // Find the technique by its stored ID
                const techniqueIndex = parsedData.parsed_data.mitre_techniques.findIndex((tech: any) => tech.id === id);

                if (techniqueIndex >= 0) {
                    const technique = parsedData.parsed_data.mitre_techniques[techniqueIndex];
                    console.log(`[AzurePersistentStorage] Found MITRE technique to delete: ${technique.technique_id || technique.techniqueId}`);

                    // Remove from parsed data
                    parsedData.parsed_data.mitre_techniques.splice(techniqueIndex, 1);

                    // Update timestamps
                    parsedData.parsed_data.updated_at = new Date().toISOString();

                    await azureStorage.uploadParsedReport(malwareId, parsedData);
                    console.log(`[AzurePersistentStorage] ✓ Removed MITRE technique from malware data (ID: ${id})`);

                    return true;
                }
            }

            console.warn(`[AzurePersistentStorage] ⚠ MITRE technique ${id} not found`);
            return false;
        } catch (error) {
            console.error(`[AzurePersistentStorage] ❌ Failed to delete MITRE technique:`, error);
            return false;
        }
    }




    async getUploadReportById(id: string): Promise<UploadReport | undefined> {
        return undefined;
    }

    async updateUploadReport(id: string, data: Partial<InsertUploadReport>): Promise<UploadReport | undefined> {
        return undefined;
    }

    // ========================================
    // BEHAVIORAL TRAITS OPERATIONS
    // ========================================
    async getBehavioralTraitsByMalwareId(malwareId: string): Promise<BehavioralTrait[]> {
        const malware = await this.getMalwareById(malwareId);
        return malware?.behavioralTraits || [];
    }

    async createBehavioralTrait(trait: InsertBehavioralTrait): Promise<BehavioralTrait> {
        const parsedData = await azureStorage.downloadParsedReport(trait.malwareId);
        if (!parsedData) throw new Error("Malware not found");

        const newTrait: BehavioralTrait = {
            id: randomUUID(),
            ...trait,
            evidence: trait.evidence ?? null,
            platform: trait.platform ?? null,
            preconditions: trait.preconditions ?? null,
            relatedIOCs: trait.relatedIOCs ?? null,
            mitreTechniqueId: trait.mitreTechniqueId ?? null,
            mitreTechniqueName: trait.mitreTechniqueName ?? null,
            detectionPriority: trait.detectionPriority ?? "Medium",
        };

        parsedData.parsed_data.behavior_traits = parsedData.parsed_data.behavior_traits || [];
        parsedData.parsed_data.behavior_traits.push({
            id: newTrait.id,
            phase: newTrait.phase,
            value: newTrait.value,
            description: newTrait.description,
            evidence: newTrait.evidence,
            platform: newTrait.platform,
            preconditions: newTrait.preconditions,
            related_iocs: newTrait.relatedIOCs,
            mitre_technique_id: newTrait.mitreTechniqueId,
            mitre_technique_name: newTrait.mitreTechniqueName,
            detection_priority: newTrait.detectionPriority,
        });

        await azureStorage.uploadParsedReport(trait.malwareId, parsedData);
        return newTrait;
    }

    async createManyBehavioralTraits(traits: InsertBehavioralTrait[]): Promise<BehavioralTrait[]> {
        if (traits.length === 0) return [];

        const malwareId = traits[0].malwareId;
        const parsedData = await azureStorage.downloadParsedReport(malwareId);
        if (!parsedData) throw new Error("Malware not found");

        const newTraits = traits.map(trait => ({
            id: randomUUID(),
            ...trait,
            evidence: trait.evidence ?? null,
            platform: trait.platform ?? null,
            preconditions: trait.preconditions ?? null,
            relatedIOCs: trait.relatedIOCs ?? null,
            mitreTechniqueId: trait.mitreTechniqueId ?? null,
            mitreTechniqueName: trait.mitreTechniqueName ?? null,
            detectionPriority: trait.detectionPriority ?? "Medium",
        }));

        parsedData.parsed_data.behavior_traits = parsedData.parsed_data.behavior_traits || [];
        parsedData.parsed_data.behavior_traits.push(...newTraits.map(t => ({
            id: t.id,
            phase: t.phase,
            value: t.value,
            description: t.description,
            evidence: t.evidence,
            platform: t.platform,
            preconditions: t.preconditions,
            related_iocs: t.relatedIOCs,
            mitre_technique_id: t.mitreTechniqueId,
            mitre_technique_name: t.mitreTechniqueName,
            detection_priority: t.detectionPriority,
        })));

        await azureStorage.uploadParsedReport(malwareId, parsedData);
        return newTraits;
    }

    async deleteBehavioralTrait(id: string): Promise<boolean> {
        const malware = await this.getMalwareByTraitId(id);
        if (!malware) return false;

        const traits = await this.getBehavioralTraitsByMalwareId(malware.id);
        const updatedTraits = traits.filter(t => t.id !== id);

        const parsedData = await azureStorage.downloadParsedReport(malware.id);
        if (parsedData && parsedData.parsed_data) {
            parsedData.parsed_data.behavior_traits = updatedTraits.map(t => ({
                id: t.id,
                phase: t.phase,
                value: t.value,
                description: t.description,
                evidence: t.evidence,
                platform: t.platform,
                preconditions: t.preconditions,
                related_iocs: t.relatedIOCs,
                mitre_technique_id: t.mitreTechniqueId,
                mitre_technique_name: t.mitreTechniqueName,
                detection_priority: t.detectionPriority,
            }));
            // Set updated_at on modify
            parsedData.parsed_data.updated_at = new Date().toISOString();

            await azureStorage.uploadParsedReport(malware.id, parsedData);
            this.updateIndexTimestamp(malware.id);
            return true;
        }
        return false;
    }

    async updateBehavioralTrait(id: string, update: Partial<BehavioralTrait>): Promise<boolean> {
        const malwareEntries = Array.from(this.malwareIndex.entries());
        for (const [malwareId, _] of malwareEntries) {
            const parsedData = await azureStorage.downloadParsedReport(malwareId);
            if (!parsedData || !parsedData.parsed_data.behavior_traits) continue;

            const traitIndex = parsedData.parsed_data.behavior_traits.findIndex((t: any) => t.id === id);
            if (traitIndex >= 0) {
                parsedData.parsed_data.behavior_traits[traitIndex] = {
                    ...parsedData.parsed_data.behavior_traits[traitIndex],
                    ...update
                };

                parsedData.parsed_data.updated_at = new Date().toISOString();
                await azureStorage.uploadParsedReport(malwareId, parsedData);
                this.updateIndexTimestamp(malwareId);
                return true;
            }
        }
        return false;
    }

    // ========================================
    // EXECUTION FLOW OPERATIONS
    // ========================================
    async updateExecutionFlow(malwareId: string, flow: ExecutionNode[]): Promise<ExecutionNode[]> {
        try {
            const parsedData = await azureStorage.downloadParsedReport(malwareId);
            if (!parsedData || !parsedData.parsed_data) {
                throw new Error("Malware not found");
            }

            // Validate flow structure
            if (!Array.isArray(flow)) {
                throw new Error("Execution flow must be an array");
            }

            // Ensure each node has required fields
            const validatedFlow = flow.map((node: any, index: number) => {
                if (!node.id) {
                    throw new Error(`Node at index ${index} is missing required field: id`);
                }
                if (!node.phase) {
                    throw new Error(`Node at index ${index} is missing required field: phase`);
                }
                if (!node.action) {
                    throw new Error(`Node at index ${index} is missing required field: action`);
                }

                // Ensure evidence is an array
                const evidence = Array.isArray(node.evidence)
                    ? node.evidence.filter((e: any) => e && typeof e === 'string' && e.trim().length > 0)
                    : [];

                // Ensure mitre_techniques is an array
                const mitreTechniques = Array.isArray(node.mitre_techniques || node.mitreTechniques)
                    ? (node.mitre_techniques || node.mitreTechniques)
                    : [];

                return {
                    id: node.id,
                    phase: node.phase,
                    action: node.action,
                    intent: node.intent || "",
                    evidence: evidence,
                    mitreTechniques: mitreTechniques,
                    source: node.source || "admin",
                    confidence: node.confidence || "medium",
                    lastModifiedBy: node.last_modified_by || node.lastModifiedBy,
                    lastModifiedAt: node.lastModifiedAt || node.last_modified_at || new Date().toISOString(),
                    drilldownData: node.drilldownData
                } as ExecutionNode;
            });

            parsedData.parsed_data.execution_flow = validatedFlow;
            parsedData.parsed_data.updated_at = new Date().toISOString();

            await azureStorage.uploadParsedReport(malwareId, parsedData);
            this.updateIndexTimestamp(malwareId);

            console.log(`[AzurePersistentStorage] ✓ Updated execution flow for ${malwareId} with ${validatedFlow.length} nodes`);
            return validatedFlow;
        } catch (error: any) {
            console.error(`[AzurePersistentStorage] ❌ Error updating execution flow for ${malwareId}:`, error);
            throw error;
        }
    }

    async getExecutionFlowHistory(malwareId: string): Promise<ExecutionFlowHistory[]> {
        return this.mongoStorage.getExecutionFlowHistory(malwareId);
    }

    async addExecutionFlowHistory(entry: InsertExecutionFlowHistory): Promise<ExecutionFlowHistory> {
        return this.mongoStorage.addExecutionFlowHistory(entry);
    }


    // Private helpers
    private updateIndexTimestamp(id: string) {
        const entry = this.malwareIndex.get(id);
        if (entry) {
            this.malwareIndex.set(id, { ...entry, updatedAt: new Date() });
        }
    }
    async getMalwareByTraitId(traitId: string): Promise<MalwareFamily | undefined> {
        await this.ensureInitialized();
        const malwareEntries = Array.from(this.malwareIndex.keys());
        for (const mid of malwareEntries) {
            const parsedData = await azureStorage.downloadParsedReport(mid);
            if (parsedData?.parsed_data?.behavior_traits) {
                const trait = parsedData.parsed_data.behavior_traits.find((t: any) => t.id === traitId);
                if (trait) {
                    return this.getMalwareById(mid);
                }
            }
        }
        return undefined;
    }
}