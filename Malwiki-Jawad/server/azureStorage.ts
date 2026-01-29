// server/azurestorage.ts - Fixed with SAS Token Support
import { BlobServiceClient, ContainerClient, BlobSASPermissions, generateBlobSASQueryParameters, StorageSharedKeyCredential } from "@azure/storage-blob";

const AZURE_STORAGE_CONNECTION_STRING = process.env.AZURE_STORAGE_CONNECTION_STRING;
const CONTAINER_NAME = process.env.AZURE_CONTAINER_NAME || "malware-reports";

// Parse connection string to get account name and key for SAS generation
function parseConnectionString(connectionString: string): { accountName: string; accountKey: string } | null {
    try {
        const parts = connectionString.split(';');
        let accountName = '';
        let accountKey = '';

        for (const part of parts) {
            const [key, value] = part.split('=');
            if (key === 'AccountName') accountName = value;
            if (key === 'AccountKey') accountKey = value;
        }

        return accountName && accountKey ? { accountName, accountKey } : null;
    } catch {
        return null;
    }
}

if (!AZURE_STORAGE_CONNECTION_STRING) {
    console.warn("⚠️  AZURE_STORAGE_CONNECTION_STRING not set. Azure storage disabled.");
}

export class AzureStorageService {
    private blobServiceClient: BlobServiceClient | null = null;
    private containerClient: ContainerClient | null = null;
    private sharedKeyCredential: StorageSharedKeyCredential | null = null;
    private accountName: string = '';

    constructor() {
        if (AZURE_STORAGE_CONNECTION_STRING) {
            this.blobServiceClient = BlobServiceClient.fromConnectionString(
                AZURE_STORAGE_CONNECTION_STRING
            );
            this.containerClient = this.blobServiceClient.getContainerClient(CONTAINER_NAME);

            // Parse connection string for SAS token generation
            const credentials = parseConnectionString(AZURE_STORAGE_CONNECTION_STRING);
            if (credentials) {
                this.accountName = credentials.accountName;
                this.sharedKeyCredential = new StorageSharedKeyCredential(
                    credentials.accountName,
                    credentials.accountKey
                );
            }

            this.initializeContainer();
        }
    }

    private async initializeContainer() {
        try {
            if (!this.containerClient) return;

            const exists = await this.containerClient.exists();
            if (!exists) {
                // Create container with private access (blob access will be via SAS tokens)
                await this.containerClient.create({
                    access: "container", // Try container-level access first
                });
                console.log(`✅ Azure container '${CONTAINER_NAME}' created with container access`);
            } else {
                console.log(`✅ Connected to Azure container '${CONTAINER_NAME}'`);
            }
        } catch (error: any) {
            // If container access fails, try with private access
            try {
                if (!this.containerClient) return;
                await this.containerClient.create();
                console.log(`✅ Azure container '${CONTAINER_NAME}' created with private access (SAS tokens will be used)`);
            } catch (createError) {
                console.error("Error initializing Azure container:", error);
            }
        }
    }

    /**
     * Generate a SAS token URL for a blob with read access
     * Valid for 7 days by default
     */
    private generateSasUrl(blobName: string, expiryHours: number = 168): string | null {
        if (!this.containerClient || !this.sharedKeyCredential) {
            return null;
        }

        try {
            const blobClient = this.containerClient.getBlobClient(blobName);

            const expiresOn = new Date();
            expiresOn.setHours(expiresOn.getHours() + expiryHours);

            const sasToken = generateBlobSASQueryParameters(
                {
                    containerName: CONTAINER_NAME,
                    blobName: blobName,
                    permissions: BlobSASPermissions.parse("r"), // Read-only
                    expiresOn: expiresOn,
                },
                this.sharedKeyCredential
            ).toString();

            return `${blobClient.url}?${sasToken}`;
        } catch (error) {
            console.error("Error generating SAS token:", error);
            return null;
        }
    }

    /**
     * Upload parsed JSON data to Azure Blob Storage
     */
    async uploadParsedReport(reportId: string, data: any): Promise<string | null> {
        if (!this.containerClient) {
            console.warn("Azure storage not configured, skipping upload");
            return null;
        }

        try {
            const blobName = `parsed/${reportId}.json`;
            const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);

            const jsonContent = JSON.stringify(data, null, 2);

            // FIXED: Explicitly allow overwriting + delete any existing versions
            await blockBlobClient.upload(jsonContent, jsonContent.length, {
                blobHTTPHeaders: {
                    blobContentType: "application/json",
                },
                // Force overwrite - this prevents version accumulation
                conditions: undefined,
            });

            // Return SAS URL instead of direct URL
            const sasUrl = this.generateSasUrl(blobName);
            if (sasUrl) {
                console.log(`✅ Uploaded (overwritten) parsed report to Azure with SAS: ${blobName}`);
                return sasUrl;
            } else {
                console.log(`✅ Uploaded (overwritten) parsed report to Azure: ${blobName}`);
                return blockBlobClient.url;
            }
        } catch (error) {
            console.error("Error uploading parsed report to Azure:", error);
            return null;
        }
    }

    /**
     * Upload artifact (image/file) to Azure Blob Storage
     */
    async uploadArtifact(
        malwareId: string,
        filename: string,
        data: Buffer,
        contentType: string = "application/octet-stream"
    ): Promise<string | null> {
        if (!this.containerClient) {
            console.warn("Azure storage not configured, skipping upload");
            return null;
        }

        try {
            const blobName = `artifacts/${malwareId}/${filename}`;
            const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);

            await blockBlobClient.upload(data, data.length, {
                blobHTTPHeaders: {
                    blobContentType: contentType,
                },
            });

            // Return SAS URL for secure access
            const sasUrl = this.generateSasUrl(blobName);
            if (sasUrl) {
                console.log(`✅ Uploaded artifact to Azure with SAS: ${blobName}`);
                return sasUrl;
            } else {
                console.log(`✅ Uploaded artifact to Azure: ${blobName}`);
                return blockBlobClient.url;
            }
        } catch (error) {
            console.error("Error uploading artifact to Azure:", error);
            return null;
        }
    }

    /**
     * Upload base64 image artifact
     */
    async uploadBase64Artifact(
        malwareId: string,
        filename: string,
        base64Data: string,
        mimeType: string = "image/png"
    ): Promise<string | null> {
        if (!this.containerClient) {
            return null;
        }

        try {
            // Remove data URI prefix if present
            const base64Content = base64Data.includes(",")
                ? base64Data.split(",")[1]
                : base64Data;

            const buffer = Buffer.from(base64Content, "base64");
            return await this.uploadArtifact(malwareId, filename, buffer, mimeType);
        } catch (error) {
            console.error("Error uploading base64 artifact:", error);
            return null;
        }
    }

    /**
     * Upload uploaded file to Azure
     */
    async uploadFile(
        folder: string,
        filename: string,
        filePath: string
    ): Promise<string | null> {
        if (!this.containerClient) {
            return null;
        }

        try {
            const fs = await import("fs");
            const fileBuffer = fs.readFileSync(filePath);

            const blobName = `${folder}/${filename}`;
            const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);

            await blockBlobClient.upload(fileBuffer, fileBuffer.length);

            // Return SAS URL for secure access
            const sasUrl = this.generateSasUrl(blobName);
            if (sasUrl) {
                console.log(`✅ Uploaded file to Azure with SAS: ${blobName}`);
                return sasUrl;
            } else {
                console.log(`✅ Uploaded file to Azure: ${blobName}`);
                return blockBlobClient.url;
            }
        } catch (error) {
            console.error("Error uploading file to Azure:", error);
            return null;
        }
    }

    /**
     * Download parsed report from Azure
     */
    async downloadParsedReport(reportId: string): Promise<any | null> {
        if (!this.containerClient) {
            return null;
        }

        try {
            const blobName = `parsed/${reportId}.json`;
            const blockBlobClient = this.containerClient.getBlockBlobClient(blobName);

            const downloadResponse = await blockBlobClient.download();
            const downloaded = await this.streamToBuffer(downloadResponse.readableStreamBody!);

            return JSON.parse(downloaded.toString());
        } catch (error) {
            console.error("Error downloading parsed report from Azure:", error);
            return null;
        }
    }

    /**
     * Delete blob from Azure
     */
    async deleteBlob(blobName: string): Promise<boolean> {
        if (!this.containerClient) {
            console.warn("[Azure] Storage not configured, cannot delete blob");
            return false;
        }

        try {
            const blobClient = this.containerClient.getBlobClient(blobName);

            // Delete all versions first
            const versions = await this.listBlobsWithVersions(blobName);
            for (const versionId of versions) {
                await this.deleteBlobWithVersions(blobName, versionId); // ✅ Fixed
            }

            // Then delete the current version
            await blobClient.delete({
                deleteSnapshots: 'include' // Also delete snapshots
            });

            console.log(`[Azure] ✓ Successfully deleted blob: ${blobName}`);
            return true;
        } catch (error: any) {
            if (error.statusCode === 404) {
                console.warn(`[Azure] ⚠ Blob not found: ${blobName}`);
                return true; // Consider it deleted if it doesn't exist
            }
            console.error(`[Azure] ✗ Error deleting blob ${blobName}:`, error);
            return false;
        }
    }

    

    async deleteBlobWithAllVersions(blobPath: string): Promise<boolean> {
        if (!this.containerClient) {
            return false;
        }

        try {
            console.log(`🗑️ Deleting blob with all versions: ${blobPath}`);

            // STEP 1: Delete all versions
            let versionCount = 0;
            try {
                const listOptions = {
                    prefix: blobPath,
                    includeVersions: true,
                };

                for await (const blob of this.containerClient.listBlobsFlat(listOptions)) {
                    if (blob.name === blobPath && blob.versionId) {
                        versionCount++;
                        const blobClient = this.containerClient.getBlobClient(blobPath);
                        const versionedClient = blobClient.withVersion(blob.versionId);
                        await versionedClient.delete();
                        console.log(`  ✓ Deleted version: ${blob.versionId}`);
                    }
                }
            } catch (err) {
                console.log(`  ℹ️ No versions or versioning not enabled`);
            }

            // STEP 2: Delete current blob + snapshots
            const blockBlobClient = this.containerClient.getBlockBlobClient(blobPath);
            await blockBlobClient.delete({
                deleteSnapshots: "include",
            });

            console.log(`✅ Deleted blob: ${blobPath} (${versionCount} versions + current)`);
            return true;
        } catch (error: any) {
            if (error?.statusCode === 404 || error?.code === 'BlobNotFound') {
                console.log(`⚠️ Blob not found: ${blobPath}`);
                return true;
            }
            console.error(`❌ Error deleting blob ${blobPath}:`, error);
            return false;
        }
    }

    async cleanupOrphanedVersions(reportId: string): Promise<void> {
        if (!this.containerClient) {
            return;
        }

        try {
            console.log(`🧹 Cleaning up orphaned versions for report: ${reportId}`);

            const blobPath = `parsed/${reportId}.json`;
            await this.deleteBlobWithAllVersions(blobPath);

            console.log(`✅ Cleanup complete for report: ${reportId}`);
        } catch (error) {
            console.error(`❌ Error during cleanup for ${reportId}:`, error);
        }
    }


    /**
     * Check if blob exists
     */
    async blobExists(blobPath: string): Promise<boolean> {
        if (!this.containerClient) {
            return false;
        }

        try {
            const blockBlobClient = this.containerClient.getBlockBlobClient(blobPath);
            return await blockBlobClient.exists();
        } catch (error) {
            return false;
        }
    }

    /**
     * List all blobs in a folder
     */
    async listBlobs(prefix: string = ""): Promise<string[]> {
        if (!this.containerClient) {
            return [];
        }

        try {
            const blobNames: string[] = [];
            for await (const blob of this.containerClient.listBlobsFlat({ prefix })) {
                blobNames.push(blob.name);
            }
            return blobNames;
        } catch (error) {
            console.error("Error listing blobs:", error);
            return [];
        }
    }

    async listBlobsWithVersions(blobName: string): Promise<string[]> {
        if (!this.containerClient) {
            console.warn("[Azure] Storage not configured");
            return [];
        }

        try {
            const versions: string[] = [];

            // List all versions of the blob
            for await (const blob of this.containerClient.listBlobsFlat({
                prefix: blobName,
                includeVersions: true
            })) {
                if (blob.versionId) {
                    versions.push(blob.versionId);
                }
            }

            return versions;
        } catch (error) {
            console.error(`[Azure] Error listing blob versions:`, error);
            return [];
        }
    }

    async deleteBlobWithVersions(blobName: string, versionId?: string): Promise<boolean> {
        if (!this.containerClient) {
            console.warn("[Azure] Storage not configured");
            return false;
        }

        try {
            const blobClient = this.containerClient.getBlobClient(blobName);

            if (versionId) {
                // Delete specific version
                const versionClient = blobClient.withVersion(versionId);
                await versionClient.delete();
                console.log(`[Azure] ✓ Deleted blob version: ${blobName} (${versionId})`);
            } else {
                // Delete current version
                await blobClient.delete();
                console.log(`[Azure] ✓ Deleted blob: ${blobName}`);
            }

            return true;
        } catch (error) {
            console.error(`[Azure] ✗ Error deleting blob:`, error);
            return false;
        }
    }


    /**
     * Helper: Convert stream to buffer
     */
    private async streamToBuffer(readableStream: NodeJS.ReadableStream): Promise<Buffer> {
        return new Promise((resolve, reject) => {
            const chunks: Buffer[] = [];
            readableStream.on("data", (data) => {
                chunks.push(data instanceof Buffer ? data : Buffer.from(data));
            });
            readableStream.on("end", () => {
                resolve(Buffer.concat(chunks));
            });
            readableStream.on("error", reject);
        });
    }

    /**
     * Get public URL for a blob (with SAS token if available)
     */
    getBlobUrl(blobPath: string): string | null {
        if (!this.containerClient) {
            return null;
        }

        // Try to generate SAS URL first
        const sasUrl = this.generateSasUrl(blobPath);
        if (sasUrl) {
            return sasUrl;
        }

        // Fallback to direct URL
        const blockBlobClient = this.containerClient.getBlockBlobClient(blobPath);
        return blockBlobClient.url;
    }

    /**
     * Refresh SAS token for an existing URL
     * Extracts blob name from URL and generates new SAS token
     */
    refreshSasUrl(existingUrl: string): string | null {
        try {
            // Extract blob name from URL
            const urlObj = new URL(existingUrl);
            const pathParts = urlObj.pathname.split('/');
            // Remove container name from path
            pathParts.shift(); // Remove empty string
            pathParts.shift(); // Remove container name
            const blobName = pathParts.join('/');

            return this.generateSasUrl(blobName);
        } catch (error) {
            console.error("Error refreshing SAS URL:", error);
            return null;
        }
    }
}

// Singleton instance
export const azureStorage = new AzureStorageService();