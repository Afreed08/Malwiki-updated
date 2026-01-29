import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const IOC_TYPES = [
  "hash_sha256",
  "hash_md5",
  "hash_imphash",
  "domain",
  "ip",
  "url",
  "registry",
  "command",
  "file",
  "filename"
] as const;

export type IOCType = typeof IOC_TYPES[number];

export const userSchema = z.object({
  id: z.string(),
  username: z.string(),
  email: z.string().email().optional(),
  password: z.string(),
  role: z.enum(["user", "admin"]).default("user"),
  createdAt: z.date().optional(),
});

export const insertUserSchema = userSchema.omit({ id: true, createdAt: true });

export type User = z.infer<typeof userSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;

export const loginSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6),
});

export const signupSchema = z.object({
  username: z.string().min(3),
  email: z.string().email().optional(),
  password: z.string().min(6),
});

export type LoginData = z.infer<typeof loginSchema>;
export type SignupData = z.infer<typeof signupSchema>;

// Malware Family Schema
export const malwareFamilies = pgTable("malware_families", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(), // Human-readable URL slug
  aliases: text("aliases").array(),
  category: text("category").notNull(), // Ransomware, Wiper, Loader, RAT, APT, Trojan, etc.
  description: text("description"),
  threatScore: integer("threat_score").default(0), // 0-100
  behaviorSeverity: integer("behavior_severity").default(0), // 0-100
  firstSeen: text("first_seen"),
  lastSeen: text("last_seen"),
  platforms: text("platforms").array(), // Windows, Linux, macOS, Android, etc.
  capabilities: text("capabilities").array(),
  tags: text("tags").array(),
  overview: text("overview"),
  behaviorSummary: text("behavior_summary"),
  networkActivity: text("network_activity"),
  rawReport: text("raw_report"),
  executionFlow: jsonb("execution_flow"),
  attackProgression: text("attack_progression"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertMalwareFamilySchema = createInsertSchema(malwareFamilies);

export type InsertMalwareFamily = z.infer<typeof insertMalwareFamilySchema>;
export type MalwareFamily = typeof malwareFamilies.$inferSelect;

// IOC (Indicators of Compromise) Schema
export const iocs = pgTable("iocs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  malwareId: varchar("malware_id").notNull(),
  type: text("type").notNull().$type<IOCType>(), // Type-safe column
  value: text("value").notNull(),
  description: text("description"),
});

export const insertIOCSchema = createInsertSchema(iocs).omit({
  id: true,
});

export type InsertIOC = z.infer<typeof insertIOCSchema>;
export type IOC = typeof iocs.$inferSelect;

// MITRE ATT&CK Techniques
export const mitreTechniques = pgTable("mitre_techniques", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  malwareId: varchar("malware_id").notNull(),
  techniqueId: text("technique_id").notNull(), // T1059, T1486, etc.
  techniqueName: text("technique_name").notNull(),
  tactic: text("tactic").notNull(), // Initial Access, Execution, Persistence, etc.
  description: text("description"),
});

export const insertMitreTechniqueSchema = createInsertSchema(mitreTechniques).omit({
  id: true,
});

export type InsertMitreTechnique = z.infer<typeof insertMitreTechniqueSchema>;
export type MitreTechnique = typeof mitreTechniques.$inferSelect;

// Artifacts Schema
export const artifacts = pgTable("artifacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  malwareId: varchar("malware_id").notNull(),
  type: text("type").notNull(), // screenshot, sample, config, memory_dump
  name: text("name").notNull(),
  description: text("description"),
  url: text("url"),
  category: text("category").notNull().default("Forensics"), // Threat Intel, Static Analysis, Dynamic Analysis, Forensics
});

// Decryptors Schema (Tools and Keys to decrypt data)
export const decryptors = pgTable("decryptors", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  malwareId: varchar("malware_id").notNull(),
  name: text("name").notNull(),
  url: text("url"),
  description: text("description"),
  key: text("key"), // Specific decryption key if available
});

export const insertDecryptorSchema = createInsertSchema(decryptors).omit({
  id: true,
});

export type InsertDecryptor = z.infer<typeof insertDecryptorSchema>;
export type Decryptor = typeof decryptors.$inferSelect;

export const insertArtifactSchema = createInsertSchema(artifacts).omit({
  id: true,
});

export type InsertArtifact = z.infer<typeof insertArtifactSchema>;
export type Artifact = typeof artifacts.$inferSelect;

// Upload Reports Schema
export const uploadReports = pgTable("upload_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  filename: text("filename").notNull(),
  status: text("status").notNull().default("pending"), // pending, processing, completed, failed
  parsedData: jsonb("parsed_data"),
  createdAt: text("created_at"),
});

export const insertUploadReportSchema = createInsertSchema(uploadReports).omit({
  id: true,
});

export type InsertUploadReport = z.infer<typeof insertUploadReportSchema>;
export type UploadReport = typeof uploadReports.$inferSelect;

// Type for parsed report data
export interface ParsedReportData {
  familyName?: string;
  hashes?: string[];
  domains?: string[];
  ips?: string[];
  registryKeys?: string[];
  behaviorSummary?: string;
  commands?: string[];
}

// Type for malware with related data
export interface MalwareFamilyWithRelations extends MalwareFamily {
  iocs?: IOC[];
  mitreTechniques?: MitreTechnique[];
  artifacts?: Artifact[];
  behavioralTraits?: BehavioralTrait[];
  executionFlow: ExecutionNode[];
  decryptors?: Decryptor[];
}

// Execution Flow Types
export interface ExecutionNode {
  id: string; // stable (node-1, node-2...)
  phase: string; // MITRE tactic
  action: string; // What happens
  intent: string; // WHY it happens
  evidence: string[]; // Commands, APIs, etc
  mitreTechniques: string[]; // TXXXX
  source: "auto" | "admin";
  confidence: "high" | "medium" | "low";
  lastModifiedBy?: string;
  lastModifiedAt?: string;
  // Flow Drill-down Data (optional, admin-editable)
  drilldownData?: FlowDrilldownData;
}

// Flow Drill-down Data Types
export interface FlowDrilldownData {
  executiveSummary?: ExecutiveSummaryPoint[];
  evidenceItems?: EvidenceItem[];
  deepDive?: DeepDiveSection[];
  artifacts?: ArtifactItem[];
}

export interface ExecutiveSummaryPoint {
  action: string;
  implication: string;
}

export interface ArtifactItem {
  id: string;
  type: string; // screenshot, memory_dump, pcap, file_visual
  title: string;
  description: string;
  imageUrl?: string;
  category: string;
}

export interface EvidenceItem {
  id: string;
  type: "command" | "filename" | "service" | "registry";
  value: string;
  description: string;
  why: string;
  behavior: string;
  securityRelevance: string;
}

export interface DeepDiveSection {
  title: string;
  content: string;
  relatedTechniques?: string[];
}

// Execution Flow History Schema (Audit Log)
export const executionFlowHistory = pgTable("execution_flow_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nodeId: text("node_id").notNull(),
  malwareId: text("malware_id").notNull(),
  changeType: text("change_type").notNull(), // create, edit, disable, reorder
  oldValue: jsonb("old_value"),
  newValue: jsonb("new_value"),
  modifiedBy: text("modified_by").notNull(),
  modifiedAt: text("modified_at").notNull(),
});

export const insertExecutionFlowHistorySchema = createInsertSchema(executionFlowHistory).omit({
  id: true,
});

export type InsertExecutionFlowHistory = z.infer<typeof insertExecutionFlowHistorySchema>;
export type ExecutionFlowHistory = typeof executionFlowHistory.$inferSelect;

// Behavioral Traits Schema
export const behavioralTraits = pgTable("behavioral_traits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  malwareId: varchar("malware_id").notNull(),
  phase: text("phase").notNull(), // Initial Access, Execution, Persistence, etc.
  value: text("value").notNull(), // Atomic behavior (command, api call, etc)
  description: text("description").notNull(),
  evidence: text("evidence"), // Log source, Event ID, examples
  platform: text("platform"), // Windows, Linux, macOS
  preconditions: text("preconditions"),
  relatedIOCs: text("related_iocs").array(),
  mitreTechniqueId: text("mitre_technique_id"),
  mitreTechniqueName: text("mitre_technique_name"),
  detectionPriority: text("detection_priority").default("Medium"), // Low, Medium, High, Critical
});

export const insertBehavioralTraitSchema = createInsertSchema(behavioralTraits).omit({
  id: true,
});

export type InsertBehavioralTrait = z.infer<typeof insertBehavioralTraitSchema>;
export type BehavioralTrait = typeof behavioralTraits.$inferSelect;

// Filter types for malware search
export interface MalwareFilters {
  search?: string;
  category?: string;
  severity?: string;
  platform?: string;
  year?: string;
}
