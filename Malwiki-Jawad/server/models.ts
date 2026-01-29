import mongoose from 'mongoose';

const { Schema, model, models } = mongoose;

const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String },
    password: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    createdAt: { type: Date, default: Date.now },
});

export const User = mongoose.model("User", UserSchema);


// --- Malware Families ---
const malwareFamilySchema = new Schema({
    _id: { type: Schema.Types.Mixed }, // Allow custom string IDs or ObjectIds
    name: { type: String, required: true, index: true },
    customId: { type: String, unique: true, sparse: true, index: true },
    aliases: [String],
    category: { type: String, required: true, index: true },
    description: String,
    threatScore: { type: Number, default: 0, index: true },
    behaviorSeverity: { type: Number, default: 0 },
    firstSeen: String,
    lastSeen: String,
    platforms: [String],
    capabilities: [String],
    tags: [String],
    overview: String,
    behaviorSummary: String,
    networkActivity: String,
    rawReport: String,
    rawReportName: String,
}, { timestamps: true });

export const MalwareFamily = models.MalwareFamily || model('MalwareFamily', malwareFamilySchema);

// --- IOCs (Indicators of Compromise) ---
const iocSchema = new Schema({
    malwareId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    value: { type: String, required: true },
    description: String,
}, { timestamps: true });

iocSchema.index({ type: 1, value: 1 });

export const IOC = models.IOC || model('IOC', iocSchema);

// --- MITRE ATT&CK Techniques ---
const mitreTechniqueSchema = new Schema({
    malwareId: { type: String, required: true, index: true },
    techniqueId: { type: String, required: true },
    techniqueName: { type: String, required: true },
    tactic: { type: String, required: true },
    description: String,
}, { timestamps: true });

export const MitreTechnique = models.MitreTechnique || model('MitreTechnique', mitreTechniqueSchema);

// --- Artifacts ---
const artifactSchema = new Schema({
    malwareId: { type: String, required: true, index: true },
    type: { type: String, required: true },
    name: { type: String, required: true },
    description: String,
    url: String,
    category: { type: String, default: 'Forensics' },
}, { timestamps: true });

export const Artifact = models.Artifact || model('Artifact', artifactSchema);

// --- Upload Reports ---
const uploadReportSchema = new Schema({
    filename: { type: String, required: true },
    status: {
        type: String,
        required: true,
        default: 'pending',
        enum: ['pending', 'processing', 'completed', 'failed']
    },
    parsedData: { type: Schema.Types.Mixed },
}, { timestamps: true });

export const UploadReport = models.UploadReport || model('UploadReport', uploadReportSchema);

// --- Execution Flow History ---
const executionFlowHistorySchema = new Schema({
    nodeId: { type: String, required: true },
    malwareId: { type: String, required: true, index: true },
    changeType: { type: String, required: true, enum: ["create", "edit", "disable", "reorder", "delete"] },
    oldValue: { type: Schema.Types.Mixed }, // JSON
    newValue: { type: Schema.Types.Mixed }, // JSON
    modifiedBy: { type: String, required: true },
    modifiedAt: { type: String, required: true },
}, { timestamps: true });

export const ExecutionFlowHistory = models.ExecutionFlowHistory || model('ExecutionFlowHistory', executionFlowHistorySchema);

// 🔥 --- DECRYPTORS (NEW ADDITION FOR BOSS DECRYPTOR THINGY) ---
const decryptorSchema = new Schema({
    malwareId: { type: String, required: true, index: true },
    name: { type: String, required: true },        // ✅ FIXED: Changed from 'source'
    url: { type: String, required: true },          // ✅ FIXED: Changed from 'link'
    description: { type: String },                  // ✅ FIXED: Changed from 'details'
    key: { type: String },                          // Optional: encryption key if available
    addedBy: { type: String },                      // Username who added (from auth)
}, { timestamps: true });

decryptorSchema.index({ malwareId: 1, name: 1 });  // Fast lookup by malware + name

export const Decryptor = models.Decryptor || model('Decryptor', decryptorSchema);