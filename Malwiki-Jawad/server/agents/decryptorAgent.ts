import { ChatGroq } from "@langchain/groq";
import { storage } from "./kvStorage"; // Changed from "../storage" to use KV storage
import * as cheerio from "cheerio";

/* ===========================
   COMPREHENSIVE DECRYPTOR MONITORING & RECOMMENDATION SYSTEM v4.0
   
   KEY IMPROVEMENTS:
   - Better URL parsing to extract ransomware family names from filenames
   - Stores detected family for each tool (familyFromUrl field)
   - Improved matching that checks tool.familyFromUrl first
   - Debug output shows detected families
   - More accurate matching prevents false positives
   - FIXED: Cross-source deduplication to prevent duplicate tools
=========================== */

const GROQ_API_KEY = process.env.GROQ_API_KEY || "";
const AI_ENABLED = GROQ_API_KEY.length > 0;

console.log("\n" + "=".repeat(60));
console.log("DECRYPTOR MONITORING & RECOMMENDATION ENGINE v4.0");
console.log("=".repeat(60));
console.log(`AI Engine: ${AI_ENABLED ? '✓ ENABLED' : '✗ DISABLED'}`);
console.log("=".repeat(60) + "\n");

let groqClient: ChatGroq | null = null;
if (AI_ENABLED) {
  try {
    groqClient = new ChatGroq({
      apiKey: GROQ_API_KEY,
      model: "llama-3.1-8b-instant",
      temperature: 0.1,
      maxTokens: 4096,
    });
    console.log("✓ AI recommendation engine initialized\n");
  } catch (err) {
    console.error("✗ AI initialization failed:", err);
  }
}

const DECRYPTOR_SOURCES = [
  {
    name: "No More Ransom",
    url: "https://www.nomoreransom.org/en/decryption-tools.html",
    priority: 1,
    type: "official"
  },
  {
    name: "Kaspersky No Ransom",
    url: "https://noransom.kaspersky.com/",
    priority: 1,
    type: "official"
  },
  {
    name: "Avast Ransomware Decryption Tools",
    url: "https://www.avast.com/en-in/ransomware-decryption-tools",
    priority: 2,
    type: "official"
  },
  {
    name: "Emsisoft Decryption Tools",
    url: "https://www.emsisoft.com/en/ransomware-decryption/",
    priority: 1,
    type: "official"
  },
  {
    name: "NoMoreRansom GitHub Repository",
    url: "https://github.com/jamestiotio/NoMoreRansom",
    priority: 3,
    type: "community"
  }
];

function normalize(name: string): string {
  const clean = name.toLowerCase().trim().replace(/[_\s-]/g, '');
  const aliases: Record<string, string> = {
    wannacrypt: "wannacry", wcry: "wannacry", wana: "wannacry", wcrypt: "wannacry",
    stopdjvu: "stop", djvu: "stop", puma: "stop",
    medusalocker: "medusa", cerber2: "cerber", cerber3: "cerber",
    gandcrab5: "gandcrab", revil: "sodinokibi", sodinokibi: "revil",
    lockbit2: "lockbit", lockbit3: "lockbit", notpetya: "petya",
    blackcat: "alphv", alphv: "blackcat",
  };
  return aliases[clean] || clean;
}

/* ===========================
   CORE IMPROVEMENT: Extract ransomware family name from URL
   Examples:
   - BDAnnabelleDecryptTool.exe → "annabelle"
   - /ransomware-decryption/gandcrab → "gandcrab"
   - /decrypt/wannacry → "wannacry"
=========================== */

function extractRansomwareFamilyFromURL(url: string): string | null {
  const urlLower = url.toLowerCase();
  
  // Extract from filename (most accurate)
  const filenameMatch = url.match(/\/([^/]+\.(exe|zip|rar|7z))$/i);
  if (filenameMatch) {
    const filename = filenameMatch[1].toLowerCase();
    
    // Remove vendor prefixes and tool suffixes
    let cleanName = filename
      .replace(/\.(exe|zip|rar|7z)$/i, '')
      .replace(/^(bd|avast|emsisoft|kaspersky|avg|eset|trendmicro)/i, '')
      .replace(/(decryptor|decrypt|tool|removal|unlocker|ransomware)$/i, '')
      .replace(/[-_]/g, '')
      .trim();
    
    if (cleanName.length >= 4) {
      return cleanName;
    }
  }
  
  // Extract from URL path patterns
  const patterns = [
    /\/ransomware-decryption\/([a-z0-9]+)/i,
    /\/(decrypt|decryptor|tool)\/([a-z0-9]+)/i,
    /\/([a-z0-9]+)[-_]decrypt/i
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      const extracted = match[match.length - 1].toLowerCase();
      if (extracted.length >= 4 && extracted !== 'decrypt' && extracted !== 'tool') {
        return extracted;
      }
    }
  }
  
  return null;
}

function extractToolName(tool: any): string {
  const url = tool.url || '';
  const text = tool.name || '';
  
  // Try filename
  const urlMatch = url.match(/\/([^/]+\.(exe|zip|rar|7z))$/i);
  if (urlMatch) {
    return urlMatch[1]
      .replace(/\.(exe|zip|rar|7z)$/i, '')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (l: string) => l.toUpperCase());
  }
  
  // Try path
  const pathMatch = url.match(/\/([a-z0-9-_]+)\/?$/i);
  if (pathMatch && pathMatch[1] !== 'download' && pathMatch[1].length > 3) {
    return pathMatch[1].replace(/[-_]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase()) + ' Decryptor';
  }
  
  // Use text if meaningful
  if (text && text.length > 3 && !['download', 'click here', 'get', 'here'].includes(text.toLowerCase())) {
    return text;
  }
  
  return 'Decryption Tool';
}

async function fetchWithTimeout(url: string, timeout = 10000): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    clearTimeout(timeoutId);
    
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

function isJunkLink(url: string, name: string): boolean {
  const lowerUrl = url.toLowerCase();
  const lowerName = name.toLowerCase();
  
  const junk = ['index.html', 'ransomware-qa', 'faq', 'about', 'contact', 'home', 'news', 
                'blog', 'privacy', 'terms', 'cookie', 'support', 'forum', 'community', 
                'donate', 'partner', 'prevention', 'crypto-sheriff', 'upload', 'submit', 'report'];
  
  if (junk.some(k => lowerUrl.includes(k) || lowerName.includes(k))) return true;
  
  const valid = ['download', 'decryptor', 'decrypt', '.exe', '.zip', 'tool'].some(k => lowerUrl.includes(k));
  return !valid;
}

/* ===========================
   IMPROVED SCRAPERS - Now store familyFromUrl
=========================== */

async function scrapeNoMoreRansom(): Promise<any[]> {
  console.log(`[SCRAPER] No More Ransom...`);
  try {
    const html = await fetchWithTimeout(DECRYPTOR_SOURCES[0].url);
    const $ = cheerio.load(html);
    const decryptors: any[] = [];
    const seen = new Set<string>();
    
    $('a').each((i, elem) => {
      const $elem = $(elem);
      const linkText = $elem.text().trim();
      const href = $elem.attr('href');
      
      if (!href || href.length < 5) return;
      const fullUrl = href.startsWith('http') ? href : `https://www.nomoreransom.org${href}`;
      if (isJunkLink(fullUrl, linkText) || seen.has(fullUrl)) return;
      seen.add(fullUrl);
      
      decryptors.push({
        name: extractToolName({ name: linkText, url: fullUrl }),
        rawName: linkText,
        description: $elem.parent().text().trim().substring(0, 300) || "Official decryption tool",
        url: fullUrl,
        source: "No More Ransom",
        verified: true,
        familyFromUrl: extractRansomwareFamilyFromURL(fullUrl),
        lastChecked: new Date().toISOString()
      });
    });
    
    console.log(`[SCRAPER] ✓ No More Ransom: ${decryptors.length} tools`);
    return decryptors;
  } catch (error) {
    console.error(`[SCRAPER] ✗ No More Ransom failed:`, error);
    return [];
  }
}

async function scrapeKasperskyNoRansom(): Promise<any[]> {
  console.log(`[SCRAPER] Kaspersky...`);
  try {
    const html = await fetchWithTimeout(DECRYPTOR_SOURCES[1].url);
    const $ = cheerio.load(html);
    const decryptors: any[] = [];
    const seen = new Set<string>();
    
    $('a').each((i, elem) => {
      const $elem = $(elem);
      const text = $elem.text().trim();
      const href = $elem.attr('href');
      
      if (!href) return;
      const fullUrl = href.startsWith('http') ? href : `https://noransom.kaspersky.com${href}`;
      if (isJunkLink(fullUrl, text) || seen.has(fullUrl)) return;
      seen.add(fullUrl);
      
      decryptors.push({
        name: extractToolName({ name: text, url: fullUrl }),
        rawName: text,
        description: $elem.parent().text().trim().substring(0, 300) || "Kaspersky decryption tool",
        url: fullUrl,
        source: "Kaspersky",
        verified: true,
        familyFromUrl: extractRansomwareFamilyFromURL(fullUrl),
        lastChecked: new Date().toISOString()
      });
    });
    
    console.log(`[SCRAPER] ✓ Kaspersky: ${decryptors.length} tools`);
    return decryptors;
  } catch (error) {
    console.error(`[SCRAPER] ✗ Kaspersky failed:`, error);
    return [];
  }
}

async function scrapeAvastDecryptors(): Promise<any[]> {
  console.log(`[SCRAPER] Avast...`);
  try {
    const html = await fetchWithTimeout(DECRYPTOR_SOURCES[2].url);
    const $ = cheerio.load(html);
    const decryptors: any[] = [];
    const seen = new Set<string>();
    
    $('a').each((i, elem) => {
      const $elem = $(elem);
      const text = $elem.text().trim();
      const href = $elem.attr('href');
      
      if (!href) return;
      const fullUrl = href.startsWith('http') ? href : `https://www.avast.com${href}`;
      if (isJunkLink(fullUrl, text) || seen.has(fullUrl)) return;
      seen.add(fullUrl);
      
      decryptors.push({
        name: extractToolName({ name: text, url: fullUrl }),
        rawName: text,
        description: $elem.parent().text().trim().substring(0, 300) || "Avast decryption tool",
        url: fullUrl,
        source: "Avast",
        verified: true,
        familyFromUrl: extractRansomwareFamilyFromURL(fullUrl),
        lastChecked: new Date().toISOString()
      });
    });
    
    console.log(`[SCRAPER] ✓ Avast: ${decryptors.length} tools`);
    return decryptors;
  } catch (error) {
    console.error(`[SCRAPER] ✗ Avast failed:`, error);
    return [];
  }
}

async function scrapeEmsisoftDecryptors(): Promise<any[]> {
  console.log(`[SCRAPER] Emsisoft...`);
  try {
    const html = await fetchWithTimeout(DECRYPTOR_SOURCES[3].url);
    const $ = cheerio.load(html);
    const decryptors: any[] = [];
    const seen = new Set<string>();
    
    $('a').each((i, elem) => {
      const $elem = $(elem);
      const text = $elem.text().trim();
      const href = $elem.attr('href');
      
      if (!href || seen.has(href)) return;
      seen.add(href);
      
      const fullUrl = href.startsWith('http') ? href : `https://www.emsisoft.com${href}`;
      if (isJunkLink(fullUrl, text)) return;
      
      const parentText = $elem.parent().text().trim();
      const description = parentText.length > text.length ? 
        parentText.replace(text, '').trim().substring(0, 300) : "Emsisoft decryption tool";
      
      decryptors.push({
        name: extractToolName({ name: text, url: fullUrl }),
        rawName: text,
        description,
        url: fullUrl,
        source: "Emsisoft",
        verified: true,
        familyFromUrl: extractRansomwareFamilyFromURL(fullUrl),
        lastChecked: new Date().toISOString()
      });
    });
    
    console.log(`[SCRAPER] ✓ Emsisoft: ${decryptors.length} tools`);
    return decryptors;
  } catch (error) {
    console.error(`[SCRAPER] ✗ Emsisoft failed:`, error);
    return [];
  }
}

async function scrapeGitHubNoMoreRansom(): Promise<any[]> {
  console.log(`[SCRAPER] GitHub...`);
  try {
    const html = await fetchWithTimeout(DECRYPTOR_SOURCES[4].url);
    const $ = cheerio.load(html);
    const decryptors: any[] = [];
    const seen = new Set<string>();
    
    $('a').each((i, elem) => {
      const $elem = $(elem);
      const title = $elem.text().trim();
      const link = $elem.attr('href');
      
      if (!link || seen.has(link)) return;
      const fullUrl = link.startsWith('http') ? link : `https://github.com${link}`;
      if (isJunkLink(fullUrl, title)) return;
      seen.add(fullUrl);
      
      decryptors.push({
        name: extractToolName({ name: title, url: fullUrl }),
        rawName: title,
        description: "Community-sourced decryption tool",
        url: fullUrl,
        source: "GitHub Community",
        verified: false,
        familyFromUrl: extractRansomwareFamilyFromURL(fullUrl),
        lastChecked: new Date().toISOString()
      });
    });
    
    console.log(`[SCRAPER] ✓ GitHub: ${decryptors.length} tools`);
    return decryptors.slice(0, 15);
  } catch (error) {
    console.error(`[SCRAPER] ✗ GitHub failed:`, error);
    return [];
  }
}

async function scrapeAllSources(): Promise<any[]> {
  console.log("\n" + "━".repeat(60));
  console.log("SCRAPING ALL SOURCES");
  console.log("━".repeat(60));
  
  const results = await Promise.allSettled([
    scrapeNoMoreRansom(),
    scrapeKasperskyNoRansom(),
    scrapeAvastDecryptors(),
    scrapeEmsisoftDecryptors(),
    scrapeGitHubNoMoreRansom()
  ]);
  
  const allDecryptors: any[] = [];
  results.forEach((result) => {
    if (result.status === 'fulfilled') allDecryptors.push(...result.value);
  });
  
  // Deduplicate across sources - this is the key fix
  const uniqueDecryptors: any[] = [];
  const seenKeys = new Set<string>();
  
  for (const tool of allDecryptors) {
    // Create unique key based on normalized URL (removing protocol and www)
    const urlKey = tool.url.toLowerCase()
      .replace(/^https?:\/\/(www\.)?/, '')
      .replace(/\/+$/, ''); // Remove trailing slashes
    
    // Also create a family-based key for tools targeting the same ransomware
    const familyKey = tool.familyFromUrl 
      ? `${normalize(tool.familyFromUrl)}-${normalize(tool.source)}`
      : null;
    
    // Check if we've seen this exact URL or this family+source combination
    if (!seenKeys.has(urlKey)) {
      // Only add family key if it exists and URL key wasn't matched
      if (familyKey && seenKeys.has(familyKey)) {
        // Skip this tool - we already have a tool for this family from this source
        continue;
      }
      
      seenKeys.add(urlKey);
      if (familyKey) seenKeys.add(familyKey);
      uniqueDecryptors.push(tool);
    }
  }
  
  console.log("━".repeat(60));
  console.log(`✓ TOTAL: ${allDecryptors.length} tools (${uniqueDecryptors.length} unique)`);
  console.log("━".repeat(60) + "\n");
  
  return uniqueDecryptors;
}

/* ===========================
   IMPROVED MATCHING - Prioritizes familyFromUrl
=========================== */

function smartFallback(family: string, allDecryptors: any[]): any[] {
  console.log(`[MATCHER] Searching for "${family}"...`);
  
  const normalized = normalize(family);
  const familyLower = family.toLowerCase();
  const matches: any[] = [];
  
  for (const tool of allDecryptors) {
    const toolNameLower = tool.name.toLowerCase();
    const toolUrl = tool.url.toLowerCase();
    const rawNameLower = (tool.rawName || '').toLowerCase();
    const familyFromUrl = tool.familyFromUrl || '';
    
    let score = 0;
    let matchType = '';
    
    // PRIORITY 1: Extracted family from URL matches exactly
    if (familyFromUrl && normalize(familyFromUrl) === normalized) {
      score = 100;
      matchType = 'exact';
    }
    // PRIORITY 2: Family name in tool name/URL/rawName
    else if (toolNameLower.includes(familyLower) || toolUrl.includes(familyLower) || rawNameLower.includes(familyLower)) {
      score = 95;
      matchType = 'exact';
    }
    // PRIORITY 3: Numbered variants (e.g., cerber2 for cerber)
    else if (familyLower.length >= 4) {
      const variantRegex = new RegExp(`${familyLower}[0-9]`, 'i');
      if (variantRegex.test(toolNameLower) || variantRegex.test(toolUrl) || (familyFromUrl && variantRegex.test(familyFromUrl))) {
        score = 75;
        matchType = 'variant';
      }
    }
    
    if (score > 0) {
      matches.push({
        ...tool,
        matchType,
        effectiveness: score >= 90 ? 'high' : 'medium',
        score
      });
    }
  }
  
  if (matches.length > 0) {
    matches.sort((a, b) => b.score - a.score);
    const final = matches.slice(0, 5);
    console.log(`[MATCHER] ✓ Found ${final.length} matches:`);
    
    final.forEach((m, i) => {
      console.log(`  ${i + 1}. ${m.name} (${m.matchType}, score: ${m.score})`);
      if (m.familyFromUrl) console.log(`     Detected: "${m.familyFromUrl}"`);
    });
    
    return final;
  }
  
  console.log(`[MATCHER] ✗ No matches found`);
  return [];
}

/* ===========================
   AI FILTERING
=========================== */

async function filterDecryptorsWithAI(family: string, allDecryptors: any[]): Promise<any> {
  const fallbackTools = smartFallback(family, allDecryptors);
  
  if (!groqClient || fallbackTools.length === 0) {
    return { 
      matches: fallbackTools,
      analysis: {
        ransomwareFamily: family,
        decryptorAvailable: fallbackTools.length > 0,
        confidence: fallbackTools.some(t => t.matchType === 'exact') ? 'high' : fallbackTools.length > 0 ? 'medium' : 'none'
      }
    };
  }
  
  console.log(`[AI] Validating ${fallbackTools.length} matches...`);
  
  try {
    const prompt = `Validate these decryption tools for "${family}" ransomware:

${JSON.stringify(fallbackTools.slice(0, 5), null, 2)}

Return JSON with validated tools (add 80+ word descriptions):
{
  "ransomwareFamily": "${family}",
  "matchedTools": [...]
}`;

    const response = await groqClient.invoke(prompt);
    const jsonMatch = String(response.content).match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      const analysis = JSON.parse(jsonMatch[0]);
      console.log(`[AI] ✓ Validated ${analysis.matchedTools?.length || 0} tools`);
      
      // Remove matchedTools from analysis to avoid duplication
      const { matchedTools, ...analysisWithoutTools } = analysis;
      
      return {
        matches: matchedTools || fallbackTools,
        analysis: { ...analysisWithoutTools, confidence: 'high' }
      };
    }
  } catch (error) {
    console.log(`[AI] Failed, using fallback`);
  }
  
  return {
    matches: fallbackTools,
    analysis: {
      ransomwareFamily: family,
      decryptorAvailable: fallbackTools.length > 0,
      confidence: fallbackTools.some(t => t.matchType === 'exact') ? 'high' : 'medium'
    }
  };
}

/* ===========================
   BUILD REPORT
=========================== */

function buildRecommendationReport(family: string, aiResult: any, allDecryptors: any[]): any {
  const tools = aiResult.matches;
  const analysis = aiResult.analysis;
  
  let md = `# 🔐 ${family.toUpperCase()} Decryptor Recommendation\n\n`;
  
  // Add current timestamp in readable format
  const now = new Date();
  const readableTime = now.toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
  
  md += `**Report Generated:** ${readableTime}\n`;
  md += `**Data Sources:** 5 security platforms\n`;
  md += `**Tools Analyzed:** ${allDecryptors.length} decryptors\n`;
  md += `**Recommendations:** ${tools.length} ${tools.length === 1 ? 'tool' : 'tools'}\n\n`;
  
  // Add monitoring status indicator
  md += `> 📊 **Auto-Update Status:** Database refreshes every 24 hours\n`;
  md += `> 🔄 **Last Update:** View monitoring section for details\n\n`;
  
  md += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  
  const hasExact = tools.some((t: any) => t.matchType === 'exact');
  const hasVariant = tools.some((t: any) => t.matchType === 'variant');
  
  md += `## 🎯 SEARCH RESULTS\n\n`;
  if (hasExact) md += `**✅ DECRYPTOR FOUND** - Specific tool available for ${family}\n`;
  else if (hasVariant) md += `**⚠️ VARIANT FOUND** - Tool available for ${family} variant\n`;
  else md += `**❌ NO DECRYPTOR** - No decryption tool found for ${family}\n`;
  md += `**Match Confidence:** ${(analysis?.confidence || 'none').toUpperCase()}\n\n`;
  
  if (tools.length > 0) {
    md += `## 🛠️ RECOMMENDED DECRYPTION TOOLS\n\n`;
    tools.forEach((tool: any, i: number) => {
      const icon = tool.matchType === 'exact' ? '🎯' : '🔄';
      md += `### ${icon} ${i + 1}. ${tool.name}\n\n`;
      md += `- **Provider:** ${tool.source}\n`;
      md += `- **Download Link:** ${tool.url}\n`;
      md += `- **Verification:** ${tool.verified ? '✅ Official Source' : '⚠️ Community Source'}\n`;
      md += `- **Match Type:** ${tool.matchType}\n`;
      md += `- **Effectiveness:** ${tool.effectiveness}\n`;
      if (tool.lastChecked) {
        const checkDate = new Date(tool.lastChecked);
        md += `- **Last Verified:** ${checkDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}\n`;
      }
      md += `\n`;
      if (tool.description && tool.description.length > 20) {
        md += `**Description:**\n${tool.description}\n\n`;
      }
      md += `---\n\n`;
    });
  } else {
    md += `## ❌ NO DECRYPTION TOOLS FOUND\n\n`;
    md += `Unfortunately, no specific decryption tool was found for **${family}** ransomware in our database.\n\n`;
    md += `This could mean:\n`;
    md += `- No free decryption tool is currently available\n`;
    md += `- The ransomware family name may be spelled differently\n`;
    md += `- The decryption key is only available through law enforcement\n\n`;
  }
  
  md += `## 📋 SECURITY BEST PRACTICES\n\n`;
  md += `**Before attempting decryption:**\n\n`;
  md += `1. **Create Backups** - Make copies of encrypted files before decryption attempts\n`;
  md += `2. **Remove Malware First** - Ensure the infection is completely cleaned\n`;
  md += `3. **Verify Tool Authenticity** - Only download from official sources listed above\n`;
  md += `4. **Test on Sample Files** - Try decryption on a few files first\n`;
  md += `5. **Never Pay Ransom** - Payment does not guarantee file recovery\n\n`;
  
  if (!hasExact) {
    md += `## 🔗 ADDITIONAL RESOURCES\n\n`;
    md += `- **ID Ransomware** - Identify your ransomware: https://id-ransomware.malwarehunterteam.com/\n`;
    md += `- **No More Ransom Project** - Global decryption database: https://www.nomoreransom.org/\n`;
    md += `- **Report to Authorities** - Contact local cybercrime units for assistance\n\n`;
  }
  
  md += `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n`;
  md += `*Report generated on ${readableTime}*\n\n`;
  md += `⚠️ **Disclaimer:** This is an automated analysis. Always verify decryption tools with official security vendors before use.\n`;
  
  return {
    family,
    decryptorAvailable: tools.length > 0,
    confidence: analysis?.confidence || (hasExact ? 'high' : hasVariant ? 'medium' : 'none'),
    toolsFound: tools.length,
    totalScraped: allDecryptors.length,
    recommendation: md,
    tools,
    analysis,
    timestamp: new Date().toISOString(),
    found: tools.length > 0
  };
}

export async function recommendDecryptor(family: string) {
  // Auto-trigger monitoring check if 24 hours have passed
  await checkAndTriggerMonitoring();
  
  const normalized = normalize(family);
  console.log("\n" + "=".repeat(60));
  console.log(`🔍 ANALYZING: ${family}`);
  console.log("=".repeat(60));
  
  try {
    const allDecryptors = await scrapeAllSources();
    const aiResult = await filterDecryptorsWithAI(normalized, allDecryptors);
    const report = buildRecommendationReport(family, aiResult, allDecryptors);
    
    // Get monitoring status to include in response
    const monitoringStatus = await getMonitoringStatus();
    
    console.log("\n=".repeat(60));
    console.log(`✓ COMPLETE - ${report.toolsFound} tools (${report.confidence})`);
    if (monitoringStatus) {
      const lastCheck = new Date(monitoringStatus.lastCheck);
      const hoursSince = ((Date.now() - lastCheck.getTime()) / (1000 * 60 * 60)).toFixed(1);
      console.log(`📊 Database last updated ${hoursSince}h ago (Check #${monitoringStatus.checkCount})`);
      if (monitoringStatus.newDecryptors.length > 0) {
        console.log(`🆕 ${monitoringStatus.newDecryptors.length} new decryptors found in last update`);
      }
    }
    console.log("=".repeat(60) + "\n");
    
    // Format monitoring data for user-friendly display
    const formattedMonitoring = monitoringStatus ? {
      lastCheck: new Date(monitoringStatus.lastCheck).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }),
      lastCheckTimestamp: monitoringStatus.lastCheck,
      nextCheck: new Date(monitoringStatus.nextCheck).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }),
      nextCheckTimestamp: monitoringStatus.nextCheck,
      checkCount: monitoringStatus.checkCount,
      newDecryptorsCount: monitoringStatus.newDecryptors.length,
      totalDecryptors: monitoringStatus.decryptorCount,
      timeSinceLastCheck: formatTimeSince(monitoringStatus.lastCheck),
      timeUntilNextCheck: formatTimeUntil(monitoringStatus.nextCheck),
      status: Date.now() >= new Date(monitoringStatus.nextCheck).getTime() ? 'Update Overdue' : 'On Schedule'
    } : null;
    
    return {
      ...report,
      monitoring: formattedMonitoring
    };
  } catch (error) {
    console.error("\n✗ ERROR:", error);
    return {
      family: normalized,
      decryptorAvailable: false,
      confidence: "error",
      toolsFound: 0,
      recommendation: `# ⚠️ Error\n\nFailed to analyze ${family}.\n\nError: ${error}`,
      timestamp: new Date().toISOString(),
      found: false,
      monitoring: null
    };
  }
}

// Helper function to format time since last check
function formatTimeSince(timestamp: string): string {
  const now = Date.now();
  const then = new Date(timestamp).getTime();
  const diffMs = now - then;
  
  const minutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (days > 0) {
    return `${days} day${days !== 1 ? 's' : ''} ago`;
  } else if (hours > 0) {
    const remainingMinutes = minutes % 60;
    if (remainingMinutes > 0) {
      return `${hours}h ${remainingMinutes}m ago`;
    }
    return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
  } else if (minutes > 0) {
    return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
  } else {
    return 'Just now';
  }
}

// Helper function to format time until next check
function formatTimeUntil(timestamp: string): string {
  const now = Date.now();
  const then = new Date(timestamp).getTime();
  const diffMs = then - now;
  
  if (diffMs <= 0) {
    return 'Overdue';
  }
  
  const minutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (days > 0) {
    const remainingHours = hours % 24;
    if (remainingHours > 0) {
      return `${days}d ${remainingHours}h`;
    }
    return `${days} day${days !== 1 ? 's' : ''}`;
  } else if (hours > 0) {
    const remainingMinutes = minutes % 60;
    if (remainingMinutes > 0) {
      return `${hours}h ${remainingMinutes}m`;
    }
    return `${hours} hour${hours !== 1 ? 's' : ''}`;
  } else if (minutes > 0) {
    return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
  } else {
    return 'Less than 1 minute';
  }
}

/* ===========================
   MONITORING
=========================== */

interface MonitoringState {
  lastCheck: string;
  decryptorCount: number;
  newDecryptors: any[];
  sources: string[];
  nextCheck: string;
  checkCount: number;
}

let monitoringInterval: NodeJS.Timeout | null = null;

/* ===========================
   AUTO-CHECK MECHANISM
   Automatically triggers monitoring if 24 hours have passed
   Works in serverless environments without setInterval
=========================== */

async function checkAndTriggerMonitoring() {
  try {
    const state = await getMonitoringStatus();
    
    if (!state) {
      // First time - perform initial check
      console.log("📊 First monitoring check - initializing...");
      await performMonitoringCheck();
      return;
    }
    
    const lastCheckTime = new Date(state.lastCheck).getTime();
    const now = Date.now();
    const hoursSinceLastCheck = (now - lastCheckTime) / (1000 * 60 * 60);
    
    if (hoursSinceLastCheck >= 24) {
      console.log(`📊 24+ hours since last check (${hoursSinceLastCheck.toFixed(1)}h) - running update...`);
      await performMonitoringCheck();
    } else {
      const hoursRemaining = (24 - hoursSinceLastCheck).toFixed(1);
      console.log(`📊 Monitoring OK - next check in ${hoursRemaining} hours`);
    }
  } catch (error) {
    console.error("Auto-check failed:", error);
  }
}

export async function start24HourMonitoring() {
  console.log("\n🔄 STARTING 24-HOUR MONITORING\n");
  await performMonitoringCheck();
  const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
  monitoringInterval = setInterval(performMonitoringCheck, TWENTY_FOUR_HOURS);
}

export function stop24HourMonitoring() {
  if (monitoringInterval) {
    clearInterval(monitoringInterval);
    monitoringInterval = null;
  }
}

async function performMonitoringCheck() {
  try {
    const allDecryptors = await scrapeAllSources();
    const newDecryptors: any[] = [];
    
    // Load previous decryptors from storage instead of memory
    let previousDecryptors: any[] = [];
    try {
      const prevData = await storage.get('previous_decryptors', true);
      if (prevData?.value) {
        previousDecryptors = JSON.parse(prevData.value);
      }
    } catch (e) {
      console.log("No previous decryptors found, this is the first check");
    }
    
    // Detect new decryptors
    if (previousDecryptors.length > 0) {
      for (const tool of allDecryptors) {
        if (!previousDecryptors.some(prev => prev.url === tool.url)) {
          newDecryptors.push(tool);
        }
      }
    }
    
    // Save current decryptors for next comparison
    await storage.set('previous_decryptors', JSON.stringify(allDecryptors), true);
    
    let checkCount = 1;
    try {
      const prevState = await storage.get('monitoring_state', true);
      if (prevState?.value) checkCount = (JSON.parse(prevState.value).checkCount || 0) + 1;
    } catch (e) {}
    
    const state: MonitoringState = {
      lastCheck: new Date().toISOString(),
      decryptorCount: allDecryptors.length,
      newDecryptors: newDecryptors.slice(0, 10),
      sources: DECRYPTOR_SOURCES.map(s => s.name),
      nextCheck: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      checkCount
    };
    
    await storage.set('monitoring_state', JSON.stringify(state), true);
    console.log(`\n📊 Check #${checkCount}: ${allDecryptors.length} tools, ${newDecryptors.length} new\n`);
    return state;
  } catch (error) {
    console.error("Monitoring check failed:", error);
    return null;
  }
}

export async function getMonitoringStatus(): Promise<MonitoringState | null> {
  try {
    const result = await storage.get('monitoring_state', true);
    return result?.value ? JSON.parse(result.value) : null;
  } catch (error) {
    return null;
  }
}

export async function forceMonitoringCheck() {
  return await performMonitoringCheck();
}

export { scrapeAllSources, filterDecryptorsWithAI };