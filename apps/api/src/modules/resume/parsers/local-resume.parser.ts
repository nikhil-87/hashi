import type { StructuredResume } from '@hashi/shared-types';
import type {
  ResumeParser,
  StoredFileRef,
} from '../../../core/ports/resume-parser.port';

const KNOWN_SKILLS = [
  'TypeScript',
  'JavaScript',
  'Node.js',
  'NestJS',
  'React',
  'PostgreSQL',
  'Redis',
  'MongoDB',
  'Go',
  'Python',
  'Java',
  'Kubernetes',
  'Docker',
  'AWS',
  'GCP',
  'Azure',
  'GraphQL',
  'System Design',
  'CI/CD',
  'Microservices',
];

/**
 * Local heuristic resume parser. Extracts structure from raw text using regex
 * and keyword matching. Always available — used as the default and as the
 * fallback when an AI parser is unavailable.
 */
export class LocalResumeParser implements ResumeParser {
  readonly name = 'local';

  async parse(file: StoredFileRef): Promise<StructuredResume> {
    const text = file.text ?? '';
    const skills = KNOWN_SKILLS.filter((s) =>
      new RegExp(`\\b${escapeRegex(s)}\\b`, 'i').test(text),
    );

    const cgpaMatch = text.match(/cgpa[:\s]*([0-9.]+)/i);
    const yearsMatch = text.match(/(\d+)\+?\s*years?/i);
    const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);

    // Detect a known college from the text rather than fabricating a name.
    const school = detectSchool(text);
    const societies = extractSection(text, [
      'societ',
      'club',
      'chapter',
      'council',
    ]);

    return {
      fullName: undefined,
      headline: undefined,
      email: emailMatch?.[0],
      education: school
        ? [
            {
              school,
              cgpa: cgpaMatch ? Number(cgpaMatch[1]) : undefined,
              societies,
            },
          ]
        : [],
      experience: [],
      projects: [],
      certifications: [],
      skills,
      achievements: extractSection(text, [
        'achievement',
        'award',
        'winner',
        'rank',
        'hackathon',
      ]),
      sports: extractSection(text, [
        'football',
        'cricket',
        'basketball',
        'badminton',
        'athletic',
        'sport',
        'tennis',
        'captain',
      ]),
      volunteering: extractSection(text, [
        'volunteer',
        'ngo',
        'mentor',
        'community',
      ]),
      interests: extractSection(text, ['interest', 'hobby', 'hobbies']),
      languages: ['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada', 'Marathi'].filter(
        (l) => new RegExp(`\\b${l}\\b`, 'i').test(text),
      ),
      yearsOfExperience: yearsMatch ? Number(yearsMatch[1]) : undefined,
    };
  }
}

/**
 * Pulls lines/phrases that mention any of the given keywords. A lightweight
 * heuristic so an uploaded resume populates the profile sections; the user can
 * then edit anything that's off.
 */
function extractSection(text: string, keywords: string[]): string[] {
  const lines = text
    .split(/\r?\n|[•\u2022;]/)
    .map((l) => l.trim())
    .filter((l) => l.length > 3 && l.length < 160);
  const found = lines.filter((l) =>
    keywords.some((k) => l.toLowerCase().includes(k)),
  );
  // De-duplicate and cap.
  return [...new Set(found)].slice(0, 6);
}

const KNOWN_SCHOOLS = [
  'NIT Trichy',
  'IIT Bombay',
  'IIT Delhi',
  'BITS Pilani',
  'IIIT Hyderabad',
  'VIT Vellore',
  'NIT Surathkal',
];

function detectSchool(text: string): string | undefined {
  return KNOWN_SCHOOLS.find((s) =>
    new RegExp(escapeRegex(s), 'i').test(text),
  );
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
