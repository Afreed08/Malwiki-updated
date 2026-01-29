import { Link } from "wouter";
import { Shield, Github, FileText, Upload, Lock, Code } from "lucide-react";

const footerLinks = [
  { href: "/docs", label: "Docs", icon: FileText, external: false },
  { href: "/api", label: "API", icon: Code, external: false },
  { href: "/upload", label: "Upload", icon: Upload, external: false },
  { href: "/privacy", label: "Privacy", icon: Lock, external: false },
];

export function Footer() {
  return (
    <footer className="relative border-t border-neon-cyan/10 bg-cyber-darker" data-testid="footer">
      {/* Subtle grid overlay */}
      <div className="absolute inset-0 cyber-grid opacity-30" />

      <div className="relative content-container py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          {/* Logo & Copyright */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Shield className="w-6 h-6 text-neon-cyan" />
              <div className="absolute inset-0 blur-md bg-neon-cyan/20" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-display font-semibold text-neon-cyan">
                MalWiki
              </span>
              <span className="text-xs text-muted-foreground">
                Global Malware Intelligence
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-wrap items-center justify-center gap-6" data-testid="footer-nav">
            {footerLinks.map((link) => {
              const Icon = link.icon;
              if (link.external) {
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-neon-cyan transition-colors"
                    data-testid={`link-footer-${link.label.toLowerCase()}`}
                  >
                    <Icon className="w-4 h-4" />
                    {link.label}
                  </a>
                );
              }
              return (
                <Link key={link.href} href={link.href}>
                  <span
                    className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-neon-cyan transition-colors cursor-pointer"
                    data-testid={`link-footer-${link.label.toLowerCase()}`}
                  >
                    <Icon className="w-4 h-4" />
                    {link.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Version & Status */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-neon-green animate-pulse" />
              <span className="text-xs text-muted-foreground">Online</span>
            </div>
            <span className="text-xs text-muted-foreground/50">v1.0.0</span>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 pt-4 border-t border-border/30">
          <p className="text-center text-xs text-muted-foreground/60">
            &copy; {new Date().getFullYear()} MalWiki. Threat Intelligence for the Modern SOC.
          </p>
        </div>
      </div>
    </footer>
  );
}
