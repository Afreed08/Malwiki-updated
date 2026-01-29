import { motion } from "framer-motion";
import { Link } from "wouter";
import { Shield, Book, Cpu, Radio, ChevronRight, Skull, AlertTriangle, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HeroBackground } from "@/components/cyber/CyberBackground";
import { HighlightCard } from "@/components/cyber/HighlightCard";
import { MalwareCard } from "@/components/cyber/MalwareCard";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import type { MalwareFamily } from "@shared/schema";

interface StatsData {
  malwareFamilies: number;
  iocsTracked: number;
  rawReports: number;
}

const HIGHLIGHT_FEATURES = [
  {
    title: "Malware Encyclopedia",
    description: "Comprehensive database of malware families with detailed technical analysis, IOCs, and behavioral patterns.",
    icon: Book,
    iconColor: "cyan" as const,
  },
  {
    title: "Automated Parsing Engine",
    description: "AI-powered report parsing that extracts hashes, domains, registry keys, and behavioral indicators automatically.",
    icon: Cpu,
    iconColor: "purple" as const,
  },
  {
    title: "Real-Time IOC Feed",
    description: "Live threat intelligence feed with the latest indicators of compromise from active malware campaigns.",
    icon: Radio,
    iconColor: "red" as const,
  },
];

export default function Home() {
  const { isAdmin } = useAuth();

  // Fetch statistics with auto-refresh every hour
  const { data: statsData, isLoading: isLoadingStats } = useQuery<StatsData>({
    queryKey: ["/api/stats"],
    refetchInterval: 60 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  // Fetch trending malware
  const { data: trendingMalware, isLoading } = useQuery<MalwareFamily[]>({
    queryKey: ["/api/malware", "trending"],
    refetchInterval: 60 * 60 * 1000,
  });

  // Use stats from API or fallback to defaults
  const stats = {
    malwareFamilies: statsData?.malwareFamilies ?? 0,
    iocsTracked: statsData?.iocsTracked ?? 0,
    rawReports: statsData?.rawReports ?? 0,
  };

  // Format numbers with K/M suffixes
  const formatStat = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M+`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K+`;
    }
    return `${num}+`;
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden">
        <HeroBackground />

        <div className="relative z-10 content-container text-center">
          {/* Main Title */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            {/* Logo Icon */}
            <motion.div
              className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-neon-cyan/10 border border-neon-cyan/30 mb-8"
              animate={{
                boxShadow: [
                  "0 0 20px rgba(0, 229, 255, 0.2)",
                  "0 0 40px rgba(0, 229, 255, 0.4)",
                  "0 0 20px rgba(0, 229, 255, 0.2)",
                ],
              }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <Shield className="w-12 h-12 text-neon-cyan" />
            </motion.div>

            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-display font-bold mb-4">
              <span className="text-foreground">Mal</span>
              <span className="gradient-text-cyan">Wiki</span>
            </h1>

            <p className="text-xl sm:text-2xl text-neon-cyan font-display mb-4">
              Global Malware Intelligence Archive
            </p>

            <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto mb-8 px-4">
              Explore, analyze, and track malware families with real-time threat data.
              Your ultimate cyber threat intelligence hub for SOC analysts and security researchers.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/malware">
                <Button
                  size="lg"
                  className="w-full sm:w-auto bg-neon-cyan text-black hover:bg-neon-cyan/90 glow-cyan font-semibold text-base px-8"
                  data-testid="button-explore-malware"
                >
                  <Skull className="w-5 h-5 mr-2" />
                  Explore Malware Profiles
                </Button>
              </Link>
              {isAdmin && (
                <Link href="/upload">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full sm:w-auto border-neon-purple/50 text-neon-purple hover:bg-neon-purple/10 hover:border-neon-purple font-semibold text-base px-8"
                    data-testid="button-upload-report"
                  >
                    Upload Analysis Report
                  </Button>
                </Link>
              )}
            </div>
          </motion.div>

          {/* Live Stats Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-12 md:mt-16 flex flex-col sm:flex-row items-center justify-center gap-8 sm:gap-16 text-center"
          >
            {isLoadingStats ? (
              <>
                <div className="relative">
                  <div className="h-10 w-20 bg-muted/20 rounded animate-pulse mb-2" />
                  <p className="text-sm text-muted-foreground">Malware Families</p>
                </div>
                <div className="relative">
                  <div className="h-10 w-20 bg-muted/20 rounded animate-pulse mb-2" />
                  <p className="text-sm text-muted-foreground">IOCs Tracked</p>
                </div>
                <div className="relative">
                  <div className="h-10 w-20 bg-muted/20 rounded animate-pulse mb-2" />
                  <p className="text-sm text-muted-foreground">Raw Reports</p>
                </div>
              </>
            ) : (
              <>
                <motion.div
                  className="relative"
                  key={`malware-${stats.malwareFamilies}`}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5 }}
                >
                  <motion.p
                    className="text-3xl sm:text-4xl font-display font-bold text-neon-cyan text-glow-cyan"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.6 }}
                  >
                    {formatStat(stats.malwareFamilies)}
                  </motion.p>
                  <p className="text-sm text-muted-foreground mt-1">Malware Families</p>
                  <motion.div
                    className="absolute -inset-2 bg-neon-cyan/5 rounded-lg -z-10"
                    animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                </motion.div>

                <motion.div
                  className="relative"
                  key={`iocs-${stats.iocsTracked}`}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                >
                  <motion.p
                    className="text-3xl sm:text-4xl font-display font-bold text-neon-cyan text-glow-cyan"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.7 }}
                  >
                    {formatStat(stats.iocsTracked)}
                  </motion.p>
                  <p className="text-sm text-muted-foreground mt-1">IOCs Tracked</p>
                  <motion.div
                    className="absolute -inset-2 bg-neon-cyan/5 rounded-lg -z-10"
                    animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
                  />
                </motion.div>

                <motion.div
                  className="relative"
                  key={`reports-${stats.rawReports}`}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  <motion.p
                    className="text-3xl sm:text-4xl font-display font-bold text-neon-cyan text-glow-cyan"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.8 }}
                  >
                    {formatStat(stats.rawReports)}
                  </motion.p>
                  <p className="text-sm text-muted-foreground mt-1">Raw Reports</p>
                  <motion.div
                    className="absolute -inset-2 bg-neon-cyan/5 rounded-lg -z-10"
                    animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity, delay: 1 }}
                  />
                </motion.div>
              </>
            )}
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-6 h-10 rounded-full border-2 border-neon-cyan/30 flex items-start justify-center p-1.5">
            <motion.div
              className="w-1.5 h-1.5 rounded-full bg-neon-cyan"
              animate={{ y: [0, 16, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </div>
        </motion.div>
      </section>

      {/* Highlight Features */}
      <section className="relative section-padding">
        <div className="absolute inset-0 cyber-grid opacity-20" />

        <div className="relative content-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <Badge variant="outline" className="text-neon-cyan border-neon-cyan/30 mb-4">
              Platform Features
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-foreground">
              Enterprise-Grade Threat Intelligence
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {HIGHLIGHT_FEATURES.map((feature, index) => (
              <HighlightCard
                key={feature.title}
                {...feature}
                delay={index * 0.1}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Trending Malware */}
      <section className="relative section-padding bg-gradient-to-b from-transparent via-muted/20 to-transparent overflow-hidden">
        <div className="relative content-container">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 gap-4"
          >
            <div>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-5 h-5 text-neon-red" />
                <Badge variant="outline" className="text-neon-red border-neon-red/30">
                  Active Threats
                </Badge>
              </div>
              <h2 className="text-3xl font-display font-bold text-foreground">
                Trending Malware
              </h2>
            </div>

            <Link href="/malware">
              <Button variant="ghost" className="text-neon-cyan hidden sm:flex" data-testid="link-view-all">
                View All
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </motion.div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="glass-card rounded-lg h-80 animate-pulse">
                  <div className="h-32 bg-muted/50 rounded-t-lg" />
                  <div className="p-6 space-y-4">
                    <div className="h-5 bg-muted/50 rounded w-2/3" />
                    <div className="h-4 bg-muted/50 rounded w-full" />
                    <div className="h-3 bg-muted/50 rounded w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : trendingMalware && trendingMalware.length > 0 ? (
            <div className="grid-standard auto-rows-fr">
              {trendingMalware.slice(0, 6).map((malware, index) => (
                <motion.div
                  key={malware.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                  className="h-full"
                >
                  <MalwareCard malware={malware} variant="default" />
                </motion.div>
              ))}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-card rounded-md p-12 text-center"
            >
              <AlertTriangle className="w-12 h-12 text-muted-foreground/50 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">No Malware Profiles Yet</h3>
              <p className="text-muted-foreground mb-6">
                {isAdmin ? "Start by uploading your first malware analysis report" : "Check back soon for malware profiles"}
              </p>
              {isAdmin && (
                <Link href="/upload">
                  <Button data-testid="button-upload-first">
                    Upload Report
                  </Button>
                </Link>
              )}
            </motion.div>
          )}

          {/* Mobile View All */}
          <div className="mt-8 text-center sm:hidden">
            <Link href="/malware">
              <Button variant="outline" className="w-full">
                View All Malware
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}