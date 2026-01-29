import type { ExecutiveSummaryPoint, EvidenceItem, DeepDiveSection, FlowDrilldownData, ArtifactItem } from "@shared/schema";
import { getAuthHeaders } from "./auth";

const API_BASE = "/api";

// Get drill-down data for a node
export async function fetchDrilldownData(malwareId: string, nodeId: string): Promise<FlowDrilldownData> {
    const response = await fetch(`${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown`);
    if (!response.ok) {
        throw new Error("Failed to fetch drill-down data");
    }
    return response.json();
}

// Update entire drill-down data
export async function updateDrilldownData(
    malwareId: string,
    nodeId: string,
    data: FlowDrilldownData
): Promise<FlowDrilldownData> {
    const response = await fetch(`${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(data),
    });
    if (!response.ok) {
        throw new Error("Failed to update drill-down data");
    }
    return response.json();
}

// Executive Summary operations
export async function createSummaryPoint(
    malwareId: string,
    nodeId: string,
    point: ExecutiveSummaryPoint
): Promise<ExecutiveSummaryPoint> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/summary`,
        {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(point),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to create summary point");
    }
    return response.json();
}

export async function updateSummaryPoint(
    malwareId: string,
    nodeId: string,
    index: number,
    point: ExecutiveSummaryPoint
): Promise<ExecutiveSummaryPoint> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/summary/${index}`,
        {
            method: "PATCH",
            headers: getAuthHeaders(),
            body: JSON.stringify(point),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to update summary point");
    }
    return response.json();
}

export async function deleteSummaryPoint(
    malwareId: string,
    nodeId: string,
    index: number
): Promise<void> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/summary/${index}`,
        {
            method: "DELETE",
            headers: getAuthHeaders(),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to delete summary point");
    }
}

// Evidence Item operations
export async function createEvidenceItem(
    malwareId: string,
    nodeId: string,
    evidence: Omit<EvidenceItem, "id">
): Promise<EvidenceItem> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/evidence`,
        {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(evidence),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to create evidence item");
    }
    return response.json();
}

export async function updateEvidenceItem(
    malwareId: string,
    nodeId: string,
    evidenceId: string,
    evidence: EvidenceItem
): Promise<EvidenceItem> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/evidence/${evidenceId}`,
        {
            method: "PATCH",
            headers: getAuthHeaders(),
            body: JSON.stringify(evidence),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to update evidence item");
    }
    return response.json();
}

export async function deleteEvidenceItem(
    malwareId: string,
    nodeId: string,
    evidenceId: string
): Promise<void> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/evidence/${evidenceId}`,
        {
            method: "DELETE",
            headers: getAuthHeaders(),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to delete evidence item");
    }
}

// Deep Dive Section operations
export async function createDeepDiveSection(
    malwareId: string,
    nodeId: string,
    section: DeepDiveSection
): Promise<DeepDiveSection> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/deepdive`,
        {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(section),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to create deep dive section");
    }
    return response.json();
}

export async function updateDeepDiveSection(
    malwareId: string,
    nodeId: string,
    index: number,
    section: DeepDiveSection
): Promise<DeepDiveSection> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/deepdive/${index}`,
        {
            method: "PATCH",
            headers: getAuthHeaders(),
            body: JSON.stringify(section),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to update deep dive section");
    }
    return response.json();
}

export async function deleteDeepDiveSection(
    malwareId: string,
    nodeId: string,
    index: number
): Promise<void> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/deepdive/${index}`,
        {
            method: "DELETE",
            headers: getAuthHeaders(),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to delete deep dive section");
    }
}

// Artifact Item operations
export async function createArtifactItem(
    malwareId: string,
    nodeId: string,
    artifact: {
        type: string;
        title: string;
        description: string;
        category: string;
        imageData?: string; // base64
    }
): Promise<ArtifactItem> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/artifacts`,
        {
            method: "POST",
            headers: getAuthHeaders(),
            body: JSON.stringify(artifact),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to create artifact");
    }
    return response.json();
}

export async function updateArtifactItem(
    malwareId: string,
    nodeId: string,
    artifactId: string,
    artifact: {
        type?: string;
        title?: string;
        description?: string;
        category?: string;
        imageData?: string;
    }
): Promise<ArtifactItem> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/artifacts/${artifactId}`,
        {
            method: "PATCH",
            headers: getAuthHeaders(),
            body: JSON.stringify(artifact),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to update artifact");
    }
    return response.json();
}

export async function deleteArtifactItem(
    malwareId: string,
    nodeId: string,
    artifactId: string
): Promise<void> {
    const response = await fetch(
        `${API_BASE}/malware/${malwareId}/execution-flow/${nodeId}/drilldown/artifacts/${artifactId}`,
        {
            method: "DELETE",
            headers: getAuthHeaders(),
        }
    );
    if (!response.ok) {
        throw new Error("Failed to delete artifact");
    }
}
