import slugify from "slugify";

export interface TocHeading {
  depth: 2 | 3;
  text: string;
  id: string;
}

/**
 * Extracts H2 and H3 headings from raw markdown outside fenced code blocks,
 * matching Heading.astro's exact slugify(text.toLowerCase()) anchor IDs.
 */
export function extractTocHeadings(rawContent: string): TocHeading[] {
  const headings: TocHeading[] = [];
  const lines = rawContent.split(/\r?\n/);
  let inFence = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = /^(#{2,3})\s+(.+?)\s*#*$/.exec(trimmed);
    if (!match) continue;

    const depth = match[1].length as 2 | 3;
    // Strip inline markdown formatting (backticks, bold/italic, links) for clean display + ID
    const cleanText = match[2]
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_~]/g, "")
      .trim();

    if (!cleanText) continue;

    headings.push({
      depth,
      text: cleanText,
      id: slugify(cleanText.toLowerCase()),
    });
  }

  return headings;
}
