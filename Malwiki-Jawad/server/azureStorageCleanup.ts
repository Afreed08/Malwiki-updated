// server/azureStorageCleanup.ts - Deduplication and cleanup utilities

import { azureStorage } from "./azureStorage";

interface MalwareReport {
    blobName: string;
    reportId: string;
    familyName: string;
    createdAt: Date | null;
    updatedAt: Date | null;
}

/**
 * Find and remove duplicate malware reports
 * Keeps the most recently updated version
 */
async function deduplicateReports(): Promise<void> {
    console.log("\n🔍 Starting deduplication scan...\n");

    try {
        const parsedBlobs = await azureStorage.listBlobs("parsed/");
        console.log(`Found ${parsedBlobs.length} parsed reports in Azure`);

        // Group reports by family name
        const reportsByFamily = new Map<string, MalwareReport[]>();

        for (const blobName of parsedBlobs) {
            try {
                const reportId = blobName.replace("parsed/", "").replace(".json", "");
                const parsedData = await azureStorage.downloadParsedReport(reportId);

                if (parsedData && parsedData.parsed_data) {
                    const familyName = parsedData.parsed_data.family_name || "Unknown";
                    const updatedAt = parsedData.parsed_data.updated_at 
                        ? new Date(parsedData.parsed_data.updated_at)
                        : null;
                    const createdAt = parsedData.parsed_data.created_at
                        ? new Date(parsedData.parsed_data.created_at)
                        : null;

                    const report: MalwareReport = {
                        blobName,
                        reportId,
                        familyName,
                        createdAt,
                        updatedAt
                    };

                    if (!reportsByFamily.has(familyName)) {
                        reportsByFamily.set(familyName, []);
                    }
                    reportsByFamily.get(familyName)!.push(report);
                }
            } catch (error) {
                console.error(`❌ Error processing ${blobName}:`, error);
            }
        }

        // Find and remove duplicates
        let duplicatesFound = 0;
        let duplicatesRemoved = 0;

        for (const [familyName, reports] of Array.from(reportsByFamily.entries())) {
            if (reports.length > 1) {
                console.log(`\n⚠️  Found ${reports.length} reports for "${familyName}":`);
                
                reports.forEach((report: MalwareReport, index: number) => {
                    console.log(`  ${index + 1}. ${report.reportId}`);
                    console.log(`     Created: ${report.createdAt?.toISOString() || 'Unknown'}`);
                    console.log(`     Updated: ${report.updatedAt?.toISOString() || 'Unknown'}`);
                });

                // Sort by updated date (most recent first), then by created date
                reports.sort((a: MalwareReport, b: MalwareReport) => {
                    const dateA = a.updatedAt || a.createdAt || new Date(0);
                    const dateB = b.updatedAt || b.createdAt || new Date(0);
                    return dateB.getTime() - dateA.getTime();
                });

                const keepReport = reports[0];
                const deleteReports = reports.slice(1);

                console.log(`\n  ✓ Keeping: ${keepReport.reportId} (most recent)`);
                console.log(`  🗑️  Deleting ${deleteReports.length} duplicate parsed report(s)...`);

                for (const report of deleteReports) {
                    try {
                        // ✅ ONLY delete parsed report, NOT artifacts
                        await azureStorage.deleteBlobWithAllVersions(report.blobName);
                        
                        console.log(`    ✓ Deleted parsed report: ${report.reportId}`);
                        duplicatesRemoved++;
                    } catch (error) {
                        console.error(`    ❌ Failed to delete ${report.reportId}:`, error);
                    }
                }

                duplicatesFound += deleteReports.length;
            }
        }

        console.log("\n" + "=".repeat(60));
        console.log(`✅ Deduplication complete!`);
        console.log(`   Families scanned: ${reportsByFamily.size}`);
        console.log(`   Duplicates found: ${duplicatesFound}`);
        console.log(`   Duplicates removed: ${duplicatesRemoved}`);
        console.log("=".repeat(60) + "\n");

    } catch (error) {
        console.error("❌ Deduplication failed:", error);
        throw error;
    }
}

/**
 * List all reports and their IDs
 */
async function listAllReports(): Promise<void> {
    console.log("\n📋 Listing all malware reports...\n");

    try {
        const parsedBlobs = await azureStorage.listBlobs("parsed/");
        console.log(`Total reports: ${parsedBlobs.length}\n`);

        const reports: Array<{
            id: string;
            name: string;
            category: string;
            updated: string;
        }> = [];

        for (const blobName of parsedBlobs) {
            try {
                const reportId = blobName.replace("parsed/", "").replace(".json", "");
                const parsedData = await azureStorage.downloadParsedReport(reportId);

                if (parsedData && parsedData.parsed_data) {
                    reports.push({
                        id: reportId,
                        name: parsedData.parsed_data.family_name || "Unknown",
                        category: parsedData.parsed_data.category || "Unknown",
                        updated: parsedData.parsed_data.updated_at || parsedData.parsed_data.created_at || "Unknown"
                    });
                }
            } catch (error) {
                console.error(`Error reading ${blobName}:`, error);
            }
        }

        // Sort by name
        reports.sort((a, b) => a.name.localeCompare(b.name));

        // Print table
        console.log("┌─────────────────────────────────────┬──────────────────────┬────────────────┐");
        console.log("│ Report ID                           │ Malware Family       │ Category       │");
        console.log("├─────────────────────────────────────┼──────────────────────┼────────────────┤");
        
        reports.forEach(report => {
            const id = report.id.padEnd(35);
            const name = report.name.substring(0, 20).padEnd(20);
            const category = report.category.substring(0, 14).padEnd(14);
            console.log(`│ ${id} │ ${name} │ ${category} │`);
        });
        
        console.log("└─────────────────────────────────────┴──────────────────────┴────────────────┘\n");

    } catch (error) {
        console.error("❌ Failed to list reports:", error);
        throw error;
    }
}

/**
 * Delete a specific report by ID
 */
async function deleteReportById(reportId: string): Promise<void> {
    console.log(`\n🗑️  Deleting report: ${reportId}...\n`);

    try {
        // Delete parsed report
        const parsedBlobPath = `parsed/${reportId}.json`;
        await azureStorage.deleteBlobWithAllVersions(parsedBlobPath);
        console.log(`✓ Deleted parsed report`);

        // Delete associated artifacts
        const artifactBlobs = await azureStorage.listBlobs(`artifacts/${reportId}/`);
        console.log(`✓ Found ${artifactBlobs.length} artifact(s)`);

        for (const artifactBlob of artifactBlobs) {
            await azureStorage.deleteBlob(artifactBlob);
            console.log(`  ✓ Deleted: ${artifactBlob}`);
        }

        console.log(`\n✅ Successfully deleted report: ${reportId}\n`);
    } catch (error) {
        console.error(`❌ Failed to delete report:`, error);
        throw error;
    }
}

// CLI Interface
if (import.meta.url === `file://${process.argv[1]}`) {
    const command = process.argv[2];
    const arg = process.argv[3];

    (async () => {
        try {
            switch (command) {
                case 'dedupe':
                    await deduplicateReports();
                    break;
                
                case 'list':
                    await listAllReports();
                    break;
                
                case 'delete':
                    if (!arg) {
                        console.error("❌ Error: Report ID required");
                        console.log("Usage: npm run azure-cleanup delete <report-id>");
                        process.exit(1);
                    }
                    await deleteReportById(arg);
                    break;
                
                default:
                    console.log("Azure Storage Cleanup Utility\n");
                    console.log("Usage:");
                    console.log("  npm run azure-cleanup dedupe           - Remove duplicate reports");
                    console.log("  npm run azure-cleanup list             - List all reports");
                    console.log("  npm run azure-cleanup delete <id>      - Delete specific report");
                    process.exit(1);
            }
            
            process.exit(0);
        } catch (error) {
            console.error("\n❌ Command failed:", error);
            process.exit(1);
        }
    })();
}

export { deduplicateReports, listAllReports, deleteReportById };