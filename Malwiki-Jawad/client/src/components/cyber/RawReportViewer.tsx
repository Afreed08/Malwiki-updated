import { useMemo, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface RawReportViewerProps {
    content: string;
    className?: string;
}

type ReportLine =
    | { type: 'empty'; content: string }
    | { type: 'title'; content: string }
    | { type: 'subheading'; content: string }
    | { type: 'header'; content: string }
    | { type: 'list-item'; content: string }
    | { type: 'text'; content: string }
    | { type: 'key-value'; key: string; value: string };

export function RawReportViewer({ content, className }: RawReportViewerProps) {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const formattedLines = useMemo<ReportLine[]>(() => {
        if (!content) return [];

        let inReferences = false;

        return content.split('\n').map((line, index) => {
            const trimmedLine = line.trim();
            if (!trimmedLine) {
                inReferences = false;
                return { type: 'empty', content: '' };
            }

            if (/^[A-Z\s\-_]+$/.test(trimmedLine)) {
                if (trimmedLine.length > 20) {
                    inReferences = trimmedLine.toUpperCase().includes('REFERENCE');
                    return { type: 'title', content: trimmedLine };
                } else if (trimmedLine.length > 5) {
                    inReferences = trimmedLine.toUpperCase().includes('REFERENCE');
                    return { type: 'subheading', content: trimmedLine };
                } else {
                    inReferences = trimmedLine.toUpperCase().includes('REFERENCE');
                    return { type: 'header', content: trimmedLine };
                }
            }
            if (trimmedLine.endsWith(':') && !trimmedLine.includes(' ')) {
                inReferences = trimmedLine.toUpperCase().includes('REFERENCE');
                return { type: 'header', content: trimmedLine };
            }

            if (inReferences && /^https?:\/\/[^\s]+$/.test(trimmedLine)) {
                return { type: 'list-item', content: '- ' + trimmedLine };
            }

            const keyValMatch = line.match(/^([A-Za-z0-9\s._-]+):\s+(.+)$/);
            if (keyValMatch) {
                inReferences = false;
                return {
                    type: 'key-value',
                    key: keyValMatch[1],
                    value: keyValMatch[2]
                };
            }

            if (trimmedLine.startsWith('- ') || trimmedLine.startsWith('* ')) {
                inReferences = false;
                return { type: 'list-item', content: trimmedLine };
            }

            inReferences = false;

            return { type: 'text', content: line };
        });
    }, [content]);

    const highlightValue = (text: string, sizeClass = "text-sm") => {
        if (!text) return null;
        const parts = text.split(/(\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b|0x[a-fA-F0-9]+|[a-fA-F0-9]{32,64}|https?:\/\/[^\s]+)/g);

        return parts.map((part, i) => {
            let highlightedPart: string | JSX.Element = part;
            let className = sizeClass;

            if (/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(part)) { // IP
                className += " text-neon-cyan font-mono break-words";
            } else if (/^[a-fA-F0-9]{32,64}$/.test(part) || /^0x[a-fA-F0-9]+$/.test(part)) { // Hash
                className += " text-neon-purple font-mono break-words";
            } else if (/^https?:\/\/[^\s]+$/.test(part)) { // URL
                className += " text-blue-400 underline decoration-blue-400/30 underline-offset-2 break-words";
            } else {
                // For regular text, ensure wrapping without breaking words unnecessarily
                highlightedPart = <span key={i} className={`${className} break-words`}>{part}</span>;
                return highlightedPart;
            }

            if (className !== sizeClass) {
                highlightedPart = <span key={i} className={className}>{part}</span>;
            } else if (typeof highlightedPart === 'string') {
                highlightedPart = <span key={i} className={`${className} break-words`}>{highlightedPart}</span>;
            }

            return highlightedPart;
        });
    };

    return (
        <div className={cn(
            "font-mono text-sm leading-relaxed max-w-full break-words p-6 rounded-lg bg-gradient-to-br from-gray-900 via-gray-800 to-black shadow-2xl border border-gray-700/50 overflow-hidden",
            isMounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4",
            "transition-all duration-700 ease-out",
            className
        )}>
            {formattedLines.map((item, idx) => {
                const delay = idx * 50;
                return (
                    <div
                        key={idx}
                        className={cn(
                            "transition-all duration-500 ease-out",
                            isMounted ? "opacity-100 translate-x-0" : "opacity-0 -translate-x-4"
                        )}
                        style={{ animationDelay: `${delay}ms` }}
                    >
                        {(() => {
                            switch (item.type) {
                                case 'title':
                                    return (
                                        <h1 className="text-neon-cyan font-bold text-3xl mt-10 mb-6 border-b-2 border-neon-cyan/40 pb-3 inline-block shadow-lg shadow-neon-cyan/20 animate-pulse">
                                            {item.content}
                                        </h1>
                                    );
                                case 'header':
                                    return (
                                        <h2 className="text-neon-cyan font-bold text-xl mt-8 mb-3 border-b border-neon-cyan/30 pb-2 inline-block shadow-md shadow-neon-cyan/10 hover:shadow-lg hover:shadow-neon-cyan/20 transition-shadow duration-300">
                                            {item.content}
                                        </h2>
                                    );
                                case 'subheading':
                                    return (
                                        <h3 className="text-neon-purple font-semibold text-lg mt-6 mb-2 italic bg-gradient-to-r from-neon-purple/20 to-transparent p-2 rounded-md">
                                            {item.content}
                                        </h3>
                                    );
                                case 'key-value':
                                    return (
                                        <div className="py-2 ml-6 max-w-full bg-gray-800/30 p-3 rounded-md border-l-4 border-neon-cyan/50 hover:bg-gray-800/50 transition-colors duration-300">
                                            <span className="text-muted-foreground font-semibold min-w-fit text-sm text-neon-cyan">{item.key}:</span>{" "}
                                            <span className="text-foreground break-words">{highlightValue(item.value, "text-sm")}</span>
                                        </div>
                                    );
                                case 'list-item':
                                    return (
                                        <div className="group ml-10 py-1 text-base flex items-start cursor-pointer hover:bg-gray-800/20 p-2 rounded-md transition-all duration-300">
                                            <span className="mr-4 text-neon-purple font-bold flex-shrink-0 transition-all duration-200 ease-in-out group-hover:scale-125 group-hover:text-neon-purple/80 group-hover:rotate-12">▪</span>
                                            <span className="break-words flex-grow text-sm">{item.content.replace(/^[-*]\s+/, '')}</span>
                                        </div>
                                    );
                                case 'empty':
                                    return <div className="h-4" />;
                                default:
                                    // item.type is 'text' here
                                    return (
                                        <div className="text-foreground whitespace-pre-wrap pl-6 py-1 max-w-full break-words bg-gray-900/20 p-2 rounded-md border-l-2 border-gray-600/50 hover:border-gray-500/70 transition-colors duration-300">
                                            {highlightValue(item.content, "text-sm")}
                                        </div>
                                    );
                            }
                        })()}
                    </div>
                );
            })}
        </div>
    );
}