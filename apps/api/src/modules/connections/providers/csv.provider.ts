import {
  rawConnectionSchema,
  type RawConnection,
} from '@hashi/shared-types';
import type {
  ConnectionProvider,
  ImportContext,
} from '../../../core/ports/connection-provider.port';

/**
 * Parses CSV text into canonical RawConnection[]. Header-driven and tolerant of
 * column order. Handles LinkedIn's official "Connections.csv" data export,
 * including its 2-3 line preamble before the real header row.
 *
 * This is the realistic, ToS-compliant way to "connect LinkedIn": the user
 * exports their own data (Settings > Data Privacy > Get a copy of your data >
 * Connections) and uploads the CSV. No scraping, no unavailable partner API.
 */
export class CsvConnectionProvider implements ConnectionProvider {
  readonly source = 'csv' as const;

  async fetchConnections(ctx: ImportContext): Promise<RawConnection[]> {
    if (typeof ctx.payload !== 'string') {
      throw new Error('CSV provider expects raw CSV text');
    }
    const lines = ctx.payload
      .split(/\r?\n/)
      .map((l: string) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return [];

    // LinkedIn prepends "Notes:" preamble lines. Find the real header row by
    // locating the first line that looks like recognizable column headers.
    const headerLine = findHeaderRow(lines);
    if (headerLine < 0) return [];

    const headers = splitCsvLine(lines[headerLine]!).map((h) =>
      h.toLowerCase().trim(),
    );
    const idx = (names: string[]) =>
      headers.findIndex((h) => names.includes(h));

    const fullNameIdx = idx(['full name', 'name']);
    const firstIdx = idx(['first name']);
    const lastIdx = idx(['last name', 'surname']);
    const companyIdx = idx(['company', 'current company', 'organization']);
    const titleIdx = idx(['position', 'title', 'current title', 'job title']);
    const schoolIdx = idx(['school', 'college', 'education']);
    const skillsIdx = idx(['skills']);
    const emailIdx = idx(['email address', 'email']);
    const urlIdx = idx(['url', 'profile url', 'profile']);

    const out: RawConnection[] = [];
    for (let i = headerLine + 1; i < lines.length; i++) {
      const cols = splitCsvLine(lines[i]!);
      // Prefer an explicit full-name column, else compose first + last.
      const fullName =
        fullNameIdx >= 0
          ? (cols[fullNameIdx] ?? '').trim()
          : `${firstIdx >= 0 ? (cols[firstIdx] ?? '') : ''} ${
              lastIdx >= 0 ? (cols[lastIdx] ?? '') : ''
            }`.trim();
      if (!fullName) continue;

      const raw = {
        fullName,
        currentCompany: companyIdx >= 0 ? cols[companyIdx] || undefined : undefined,
        currentTitle: titleIdx >= 0 ? cols[titleIdx] || undefined : undefined,
        schools:
          schoolIdx >= 0 && cols[schoolIdx]
            ? [cols[schoolIdx]!]
            : [],
        skills:
          skillsIdx >= 0 && cols[skillsIdx]
            ? cols[skillsIdx]!.split(/[;|]/).map((s) => s.trim()).filter(Boolean)
            : [],
        email: emailIdx >= 0 ? cols[emailIdx] || undefined : undefined,
        profileUrl: urlIdx >= 0 ? cols[urlIdx] || undefined : undefined,
        previousCompanies: [],
        degrees: [],
        tags: [],
      };

      const parsed = rawConnectionSchema.safeParse(raw);
      if (parsed.success) out.push(parsed.data);
    }
    return out;
  }
}

/** Recognizable header tokens that mark the real header row. */
const HEADER_TOKENS = [
  'first name',
  'full name',
  'last name',
  'company',
  'position',
  'email address',
];

/** Find the first line that looks like a CSV header (skips LinkedIn preamble). */
function findHeaderRow(lines: string[]): number {
  for (let i = 0; i < Math.min(lines.length, 10); i++) {
    const cells = splitCsvLine(lines[i]!).map((c) => c.toLowerCase().trim());
    const matches = cells.filter((c) => HEADER_TOKENS.includes(c)).length;
    if (matches >= 2) return i;
  }
  // Fall back to the first line if no preamble was detected.
  return 0;
}


/** Minimal CSV line splitter handling quoted fields. */
function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result.map((c) => c.trim());
}
