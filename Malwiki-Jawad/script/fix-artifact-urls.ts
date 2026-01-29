// scripts/fix-artifact-urls.ts - Migration script to fix existing artifacts

import { azureStorage } from '../server/azureStorage';
import { storage } from '../server/storage';

interface ArtifactToFix {
    malwareId: string;
    malwareName: string;
    artifactId: string;
    artifactName: string;
    currentUrl: string;
}

async function findArtifactsWithBase64() {
    console.log('🔍 Scanning all malware for base64 artifact URLs...\n');

    const allMalware = await storage.getAllMalware();
    const artifactsToFix: ArtifactToFix[] = [];

    for (const malware of allMalware) {
        const fullMalware = await storage.getMalwareById(malware.id);
        if (!fullMalware || !fullMalware.artifacts) continue;

        for (const artifact of fullMalware.artifacts) {
            if (!artifact.url) continue;

            // Check if URL is base64 data instead of Azure URL
            const isBase64 = artifact.url.startsWith('data:') ||
                artifact.url.startsWith('iVBOR') || // PNG base64
                artifact.url.startsWith('/9j/') ||  // JPEG base64
                (!artifact.url.startsWith('http') && artifact.url.length > 100);

            if (isBase64) {
                artifactsToFix.push({
                    malwareId: fullMalware.id,
                    malwareName: fullMalware.name,
                    artifactId: artifact.id,
                    artifactName: artifact.name,
                    currentUrl: artifact.url.substring(0, 100) + '...'
                });
            }
        }
    }

    return artifactsToFix;
}

async function fixArtifact(artifactInfo: ArtifactToFix): Promise<boolean> {
    console.log(`\n📝 Fixing: ${artifactInfo.malwareName} - ${artifactInfo.artifactName}`);

    try {
        // 1. Get the malware data from Azure
        const parsedData = await azureStorage.downloadParsedReport(artifactInfo.malwareId);
        if (!parsedData || !parsedData.parsed_data) {
            console.error('  ❌ Could not load malware data');
            return false;
        }

        // 2. Find the artifact in the parsed data
        const artifacts = parsedData.parsed_data.artifacts || [];
        const artifactIndex = artifacts.findIndex((a: any) => a.id === artifactInfo.artifactId);

        if (artifactIndex === -1) {
            console.error('  ❌ Artifact not found in parsed data');
            return false;
        }

        const artifact = artifacts[artifactIndex];

        // 3. Check if data is base64 or if there's already an Azure file
        let azureUrl: string | null = null;

        // First, check if file already exists in Azure
        const possibleFilename = artifact.filename || artifact.name || `artifact-${Date.now()}.png`;
        const blobPath = `artifacts/${artifactInfo.malwareId}/${possibleFilename}`;

        const fileExists = await azureStorage.blobExists(blobPath);

        if (fileExists) {
            // File exists, just get the URL with fresh SAS token
            azureUrl = azureStorage.getBlobUrl(blobPath);
            console.log('  ✓ Found existing file in Azure');
        } else {
            // File doesn't exist, need to upload from base64
            let base64Data = artifact.url || artifact.data;
            let mimeType = artifact.mime_type || artifact.mimeType || 'image/png';

            // Handle data URI format
            if (base64Data.startsWith('data:')) {
                const matches = base64Data.match(/^data:([^;]+);base64,(.+)$/);
                if (matches) {
                    mimeType = matches[1];
                    base64Data = matches[2];
                }
            }

            // Clean base64 data
            base64Data = base64Data.replace(/[\r\n\s]/g, '');

            console.log(`  📤 Uploading to Azure (${(base64Data.length / 1024).toFixed(2)} KB)`);

            // Upload to Azure
            azureUrl = await azureStorage.uploadBase64Artifact(
                artifactInfo.malwareId,
                possibleFilename,
                base64Data,
                mimeType
            );
        }

        if (!azureUrl) {
            console.error('  ❌ Failed to get/upload Azure URL');
            return false;
        }

        // 4. Update the artifact URL in parsed data
        artifacts[artifactIndex].url = azureUrl;

        // Remove the data field if it exists (we don't need it anymore)
        if (artifacts[artifactIndex].data) {
            delete artifacts[artifactIndex].data;
        }

        // 5. Save back to Azure
        await azureStorage.uploadParsedReport(artifactInfo.malwareId, parsedData);

        console.log('  ✅ Successfully fixed artifact URL');
        console.log(`  📎 New URL: ${azureUrl.substring(0, 80)}...`);

        return true;
    } catch (error) {
        console.error('  ❌ Error fixing artifact:', error);
        return false;
    }
}

async function main() {
    console.log('╔══════════════════════════════════════════════════════════╗');
    console.log('║         Artifact URL Migration Script                   ║');
    console.log('║   Fixes base64 URLs → Azure Blob URLs with SAS tokens   ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    // 1. Find all artifacts that need fixing
    const artifactsToFix = await findArtifactsWithBase64();

    if (artifactsToFix.length === 0) {
        console.log('✅ No artifacts need fixing! All URLs are already correct.\n');
        return;
    }

    console.log(`\n📊 Found ${artifactsToFix.length} artifact(s) with base64 URLs:\n`);

    for (const artifact of artifactsToFix) {
        console.log(`  • ${artifact.malwareName}`);
        console.log(`    └─ ${artifact.artifactName}`);
    }

    console.log('\n🔧 Starting migration...\n');

    // 2. Fix each artifact
    let successCount = 0;
    let failCount = 0;

    for (const artifact of artifactsToFix) {
        const success = await fixArtifact(artifact);
        if (success) {
            successCount++;
        } else {
            failCount++;
        }
    }

    // 3. Summary
    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║                   Migration Complete                    ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');
    console.log(`✅ Successfully fixed: ${successCount} artifact(s)`);
    console.log(`❌ Failed: ${failCount} artifact(s)`);
    console.log(`📊 Total processed: ${artifactsToFix.length} artifact(s)\n`);

    if (successCount > 0) {
        console.log('🎉 Artifacts now have proper Azure URLs with SAS tokens!');
        console.log('💡 Refresh your browser to see the changes.\n');
    }
}

// Run the migration
main().catch(console.error);

// Export for use in other scripts
export { findArtifactsWithBase64, fixArtifact };