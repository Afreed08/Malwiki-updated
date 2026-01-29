import { motion, AnimatePresence } from "framer-motion";
import { FileText, Table as TableIcon, ChevronRight, Hash, Quote } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { DocumentSection, StructuredTable } from "@shared/schema";
import { cn } from "@/lib/utils";

interface DocumentAnalysisProps {
    sections: DocumentSection[];
    tables: StructuredTable[];
}

export function DocumentAnalysisView({ sections, tables }: DocumentAnalysisProps) {
    const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

    const toggleSection = (id: string) => {
        const next = new Set(expandedSections);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setExpandedSections(next);
    };

    if (sections.length === 0 && tables.length === 0) {
        return (
            <div className="glass-card rounded-md p-12 text-center border-dashed border-white/10">
                <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">No Document Analysis Available</h3>
                <p className="text-muted-foreground max-w-sm mx-auto">
                    The parser did not find any structured sections or tables in the uploaded report.
                </p>
            </div>
        );
    }

    // Sort sections by order
    const sortedSections = [...sections].sort((a, b) => (a.order || 0) - (b.order || 0));

    return (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            {/* Sections Table of Contents & Content */}
            <div className="xl:col-span-8 space-y-4">
                <div className="flex items-center gap-2 mb-4 px-2">
                    <FileText className="w-5 h-5 text-neon-cyan" />
                    <h2 className="text-xl font-display font-bold text-foreground">Structured Document Content</h2>
                </div>

                <div className="space-y-3">
                    {sortedSections.map((section) => (
                        <Card
                            key={section.id}
                            className={cn(
                                "glass-card border-l-2 transition-all overflow-hidden",
                                expandedSections.has(section.id) ? "ring-1 ring-neon-cyan/20" : "hover:border-l-neon-cyan/50",
                                section.level === 1 ? "border-l-neon-cyan" : section.level === 2 ? "border-l-neon-purple ml-4" : "border-l-white/20 ml-8"
                            )}
                        >
                            <button
                                onClick={() => toggleSection(section.id)}
                                className="w-full flex items-center justify-between p-4 text-left group"
                            >
                                <div className="flex items-center gap-3">
                                    <div className={cn(
                                        "transition-transform",
                                        expandedSections.has(section.id) ? "rotate-90" : ""
                                    )}>
                                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <span className="text-xs text-muted-foreground font-mono mr-2">
                                            {section.level === 1 ? <Hash className="w-3 h-3 inline" /> : null}
                                        </span>
                                        <span className={cn(
                                            "font-semibold",
                                            section.level === 1 ? "text-foreground text-base" : "text-foreground/90 text-sm"
                                        )}>
                                            {section.title}
                                        </span>
                                    </div>
                                </div>
                                {section.sectionType && (
                                    <Badge variant="outline" className="text-[10px] uppercase opacity-50 group-hover:opacity-100">
                                        {section.sectionType}
                                    </Badge>
                                )}
                            </button>

                            <AnimatePresence>
                                {expandedSections.has(section.id) && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        <div className="p-4 pt-0 border-t border-white/5 bg-white/5">
                                            <div className="prose prose-invert prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-wrap py-2">
                                                {section.content}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </Card>
                    ))}
                </div>
            </div>

            {/* Tables Sidebar */}
            <div className="xl:col-span-4 space-y-6">
                <div className="flex items-center gap-2 mb-4 px-2">
                    <TableIcon className="w-5 h-5 text-neon-purple" />
                    <h2 className="text-xl font-display font-bold text-foreground">Extracted Tables</h2>
                </div>

                <ScrollArea className="h-[calc(100vh-300px)] lg:h-[800px] pr-4">
                    <div className="space-y-6">
                        {tables.length > 0 ? (
                            tables.map((table) => (
                                <Card key={table.id} className="glass-card p-4 border-neon-purple/20 overflow-hidden">
                                    <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/5">
                                        <h3 className="font-semibold text-sm text-neon-purple truncate pr-2">
                                            {table.title || "Untitled Table"}
                                        </h3>
                                        <div className="flex-shrink-0">
                                            <TableIcon className="w-4 h-4 text-muted-foreground/50" />
                                        </div>
                                    </div>

                                    {table.context && (
                                        <div className="flex gap-2 items-start text-[11px] text-muted-foreground mb-4 italic">
                                            <Quote className="w-3 h-3 mt-0.5 flex-shrink-0 text-neon-purple/50" />
                                            <p className="line-clamp-2">{table.context}</p>
                                        </div>
                                    )}

                                    <div className="overflow-x-auto -mx-1">
                                        <table className="w-full text-left text-[11px] border-collapse">
                                            <thead>
                                                <tr className="bg-white/5">
                                                    {table.headers.map((header, i) => (
                                                        <th key={i} className="p-2 font-display text-neon-cyan uppercase tracking-tighter border border-white/10">
                                                            {header}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {table.rows.map((row, i) => (
                                                    <tr key={i} className="hover:bg-white/5 transition-colors">
                                                        {row.map((cell, j) => (
                                                            <td key={j} className="p-2 border border-white/10 text-muted-foreground">
                                                                {cell}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {table.tableType && (
                                        <div className="mt-3 flex justify-end">
                                            <Badge variant="outline" className="text-[9px] border-neon-purple/30 text-neon-purple/70">
                                                {table.tableType}
                                            </Badge>
                                        </div>
                                    )}
                                </Card>
                            ))
                        ) : (
                            <div className="text-center py-12 opacity-50">
                                <TableIcon className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                                <p className="text-xs italic">No tables extracted</p>
                            </div>
                        )}
                    </div>
                </ScrollArea>
            </div>
        </div>
    );
}
