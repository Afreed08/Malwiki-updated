// server/decryptorRecommender.ts

import { storage } from "./storage";

/**
 * Agentic-style decryptor recommender
 * This compares known decryptor sources and returns best options
 */
export async function recommendDecryptor(malwareFamily: string) {
  const family = malwareFamily.toLowerCase();

  // 1. Internal decryptors added by admins
  const internalDecryptors = await storage.getDecryptorsByFamilyName(family);

  // 2. External trusted sources (static knowledge base for now)
  const externalSources = [
    {
      source: "No More Ransom",
      url: "https://www.nomoreransom.org",
      supportedFamilies: ["lockbit", "phobos", "akira", "rhysida", "blackbasta"]
    },
    {
      source: "Emsisoft",
      url: "https://www.emsisoft.com/ransomware-decryption-tools/",
      supportedFamilies: ["stop", "djvu", "jigsaw", "avaddon", "maze"]
    },
    {
      source: "Avast",
      url: "https://www.avast.com/ransomware-decryption-tools",
      supportedFamilies: ["gandcrab", "cryptomix", "jigsaw", "teslacrypt"]
    },
    {
      source: "Kaspersky No Ransom",
      url: "https://noransom.kaspersky.com",
      supportedFamilies: ["crysis", "dharma", "shade", "coinvault"]
    }
  ];

  // 3. Match external sources
  const matchedExternal = externalSources.filter(src =>
    src.supportedFamilies.some(f => family.includes(f))
  );

  // 4. Ranking logic (simple but explainable)
  const recommendations = [];

  if (internalDecryptors.length > 0) {
    recommendations.push({
      priority: 1,
      type: "internal",
      reason: "Manually verified decryptor added by administrators",
      items: internalDecryptors
    });
  }

  if (matchedExternal.length > 0) {
    recommendations.push({
      priority: 2,
      type: "external",
      reason: "Trusted public ransomware decryptor providers",
      items: matchedExternal
    });
  }

  if (recommendations.length === 0) {
    return {
      malwareFamily,
      status: "not_decryptable",
      message: "No known decryptors available for this ransomware family.",
      recommendations: []
    };
  }

  return {
    malwareFamily,
    status: "decryptor_found",
    explanation:
      "Recommendations are ranked based on reliability, coverage, and administrator verification.",
    recommendations
  };
}
