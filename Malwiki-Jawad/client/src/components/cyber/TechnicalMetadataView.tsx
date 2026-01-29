import { motion } from "framer-motion";
import { Cpu, Binary, Layers, Terminal, Box, Link as LinkIcon, FileText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { TechnicalMetadata, Hyperlink } from "@shared/schema";
import { cn } from "@/lib/utils";

interface TechnicalMetadataProps {
    metadata?: TechnicalMetadata;
    hyperlinks?: Hyperlink[];
}

export function TechnicalMetadataView({ metadata, hyperlinks }: TechnicalMetadataProps) {
    if (!metadata && (!hyperlinks || hyperlinks.length === 0)) {
        return (
            <div className="glass-card rounded-md p-8 text-center border-dashed border-white/10">
                <Binary className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-muted-foreground">No technical metadata available.</p>
            </div>
        );
    }

    const formatSize = (bytes?: number | null) => {
        if (!bytes) return "Unknown";
        const units = ['B', 'KB', 'MB', 'GB'];
        let size = bytes;
        let unitIndex = 0;
        while (size >= 1024 && unitIndex < units.length - 1) {
            size /= 1024;
            unitIndex++;
        }
        return `${size.toFixed(2)} ${units[unitIndex]}`;
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Core Binary Info */}
                <Card className="glass-card p-6 border-neon-cyan/20">
                    <div className="flex items-center gap-2 mb-4 text-neon-cyan">
                        <Cpu className="w-5 h-5" />
                        <h3 className="font-display font-semibold uppercase tracking-wider text-sm">Binary Architecture</h3>
                    </div>
                    <div className="space-y-3">
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Architecture</span>
                            <span className="text-foreground font-mono">{metadata?.architecture || "Unknown"}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Subsystem</span>
                            <span className="text-foreground font-mono">{metadata?.subsystem || "Unknown"}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Compiler</span>
                            <span className="text-foreground">{metadata?.compiler || "Unknown"}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                            <span className="text-muted-foreground">Entry Point</span>
                            <span className="text-neon-purple font-mono">{metadata?.entryPoint || "N/A"}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm pt-2 border-t border-white/5">
                            <span className="text-muted-foreground">File Size</span>
                            <span className="text-foreground">{formatSize(metadata?.fileSize)}</span>
                        </div>
                    </div>
                </Card>

                {/* Protection & Packer */}
                <Card className="glass-card p-6 border-neon-purple/20">
                    <div className="flex items-center gap-2 mb-4 text-neon-purple">
                        <Box className="w-5 h-5" />
                        <h3 className="font-display font-semibold uppercase tracking-wider text-sm">Protection Methods</h3>
                    </div>
                    <div className="space-y-4">
                        <div>
                            <span className="text-xs text-muted-foreground block mb-2 uppercase tracking-tighter">Packer / Obfuscator</span>
                            <div className="flex flex-wrap gap-2">
                                {metadata?.packer ? (
                                    <Badge variant="outline" className="bg-neon-purple/10 border-neon-purple/30 text-neon-purple">
                                        {metadata.packer}
                                    </Badge>
                                ) : (
                                    <span className="text-sm text-muted-foreground italic">None detected</span>
                                )}
                            </div>
                        </div>
                        {metadata?.compilationTimestamp && (
                            <div>
                                <span className="text-xs text-muted-foreground block mb-1 uppercase tracking-tighter">Compilation Timestamp</span>
                                <span className="text-sm font-mono text-foreground">{metadata.compilationTimestamp}</span>
                            </div>
                        )}
                    </div>
                </Card>

                {/* PE Sections */}
                <Card className="glass-card p-6 border-neon-blue/20">
                    <div className="flex items-center gap-2 mb-4 text-neon-blue">
                        <Layers className="w-5 h-5" />
                        <h3 className="font-display font-semibold uppercase tracking-wider text-sm">PE Sections</h3>
                    </div>
                    <div className="space-y-2 max-h-[120px] overflow-y-auto pr-2 custom-scrollbar">
                        {metadata?.sections && metadata.sections.length > 0 ? (
                            metadata.sections.map((section: any, idx) => (
                                <div key={idx} className="flex justify-between items-center text-[11px] font-mono p-1 bg-white/5 rounded">
                                    <span className="text-neon-blue">{section.name || section.Name || "Unnamed"}</span>
                                    <div className="flex gap-2">
                                        <span className="text-muted-foreground">{formatSize(section.size || section.Size)}</span>
                                        <span className={cn(
                                            "px-1 rounded text-[10px]",
                                            (section.characteristics?.includes('X') || section.entropy > 7) ? "bg-neon-red/20 text-neon-red" : "text-muted-foreground"
                                        )}>
                                            {section.entropy?.toFixed(2) || "N/A"}
                                        </span>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <p className="text-xs text-muted-foreground italic">No section mapping available</p>
                        )}
                    </div>
                </Card>
            </div>

            {/* Hyperlinks */}
            {hyperlinks && hyperlinks.length > 0 && (
                <Card className="glass-card p-6 border-white/10">
                    <div className="flex items-center gap-2 mb-6">
                        <LinkIcon className="w-5 h-5 text-neon-cyan" />
                        <h3 className="text-lg font-semibold text-foreground">External References & Links</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {hyperlinks.map((link) => (
                            <motion.a
                                key={link.id}
                                href={link.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                whileHover={{ scale: 1.02 }}
                                className="p-3 rounded-md bg-white/5 border border-white/10 hover:border-neon-cyan/50 hover:bg-neon-cyan/5 transition-all group"
                            >
                                <div className="flex items-start gap-3">
                                    <div className="mt-1 flex-shrink-0">
                                        <FileText className="w-4 h-4 text-muted-foreground group-hover:text-neon-cyan" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-foreground truncate group-hover:text-neon-cyan transition-colors">
                                            {link.text || link.url}
                                        </p>
                                        {link.category && (
                                            <Badge variant="outline" className="mt-1 text-[10px] h-4 py-0 uppercase tracking-tighter opacity-70">
                                                {link.category}
                                            </Badge>
                                        )}
                                        {link.context && (
                                            <p className="text-[11px] text-muted-foreground mt-2 italic line-clamp-2">
                                                "{link.context}"
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </motion.a>
                        ))}
                    </div>
                </Card>
            )}
        </div>
    );
}
