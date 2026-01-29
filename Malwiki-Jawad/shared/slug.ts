/**
 * Generate a URL-friendly slug from a string
 * Examples:
 * - "LockBit 3.0" -> "lockbit-3-0"
 * - "Emotet (Banking Trojan)" -> "emotet-banking-trojan"
 * - "WannaCry/Wcry" -> "wannacry-wcry"
 */
export function generateSlug(name: string): string {
    return name
        .toLowerCase()
        .trim()
        // Replace spaces and common separators with hyphens
        .replace(/[\s_\/\-]+/g, '-')
        // Remove special characters (keep alphanumeric, dots, and hyphens)
        .replace(/[^a-z0-9.-]/g, '')
        // Remove leading/trailing hyphens
        .replace(/^-+|-+$/g, '')
        // Replace multiple consecutive hyphens with single hyphen
        .replace(/-+/g, '-');
}

/**
 * Generate a unique slug for a malware name
 * If the slug already exists in the database, append a counter
 */
export async function generateUniqueSlug(
    name: string,
    existingSlugs: Set<string>
): Promise<string> {
    let slug = generateSlug(name);

    if (!existingSlugs.has(slug)) {
        return slug;
    }

    // If slug exists, try appending numbers until we find a unique one
    let counter = 2;
    while (existingSlugs.has(`${slug}-${counter}`)) {
        counter++;
    }

    return `${slug}-${counter}`;
}
