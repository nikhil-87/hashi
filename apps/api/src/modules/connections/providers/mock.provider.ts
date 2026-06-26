import type { RawConnection } from '@hashi/shared-types';
import type {
  ConnectionProvider,
  ImportContext,
} from '../../../core/ports/connection-provider.port';

const COMPANIES = [
  'Microsoft',
  'Google',
  'Amazon',
  'Uber',
  'Stripe',
  'Airbnb',
  'Meta',
  'Netflix',
  'Atlassian',
  'Razorpay',
  'Flipkart',
  'Swiggy',
];
const COLLEGES = [
  'NIT Trichy',
  'IIT Bombay',
  'BITS Pilani',
  'IIIT Hyderabad',
  'VIT Vellore',
  'NIT Surathkal',
];
const DEGREES = ['B.Tech CSE', 'B.Tech ECE', 'M.Tech CS', 'B.E. IT'];
const TITLES = [
  'Backend Engineer',
  'Senior Backend Engineer',
  'Staff Engineer',
  'Frontend Engineer',
  'Full Stack Engineer',
  'Engineering Manager',
  'Data Engineer',
  'DevOps Engineer',
  'SRE',
  'Technical Recruiter',
  'Product Manager',
];
const SKILLS = [
  'TypeScript',
  'Node.js',
  'PostgreSQL',
  'Redis',
  'React',
  'NestJS',
  'Go',
  'Python',
  'Kubernetes',
  'AWS',
  'GraphQL',
  'System Design',
  'Java',
  'Docker',
];
const FIRST = [
  'Rahul',
  'Amit',
  'Priya',
  'Sneha',
  'Arjun',
  'Karan',
  'Divya',
  'Vikram',
  'Ananya',
  'Rohit',
  'Meera',
  'Sanjay',
  'Ishaan',
  'Tara',
];
const LAST = ['Sharma', 'Verma', 'Iyer', 'Nair', 'Patel', 'Reddy', 'Gupta', 'Rao'];

/** Deterministic-ish PRNG so repeated demos look similar but varied. */
function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]!;
}
function sample<T>(arr: T[], count: number, rng: () => number): T[] {
  const shuffled = [...arr].sort(() => rng() - 0.5);
  return shuffled.slice(0, count);
}
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a rich, realistic network so demos are instantly compelling with
 * zero setup. Shares colleges/skills with the demo candidate to produce strong
 * referral paths.
 */
export class MockConnectionProvider implements ConnectionProvider {
  readonly source = 'mock' as const;

  async fetchConnections(ctx: ImportContext): Promise<RawConnection[]> {
    const count =
      typeof ctx.payload === 'number' && ctx.payload > 0 ? ctx.payload : 40;
    const rng = mulberry32(42);
    const out: RawConnection[] = [];

    // Guaranteed strong cluster so the demo always lands a compelling path to
    // Microsoft for a Backend Engineer (shared college + skills + high trust).
    out.push(
      {
        externalId: 'seed-rahul',
        fullName: 'Rahul Sharma',
        headline: 'Senior Backend Engineer at Microsoft',
        currentCompany: 'Microsoft',
        currentTitle: 'Senior Backend Engineer',
        seniority: 'senior',
        previousCompanies: ['Acme'],
        schools: ['NIT Trichy'],
        degrees: ['B.Tech CSE'],
        skills: ['TypeScript', 'Node.js', 'PostgreSQL', 'System Design', 'AWS'],
        location: 'India',
        profileUrl: 'https://example.com/p/rahul',
        relationshipHint: 0.92,
        tags: ['alumni'],
      },
      {
        externalId: 'seed-priya',
        fullName: 'Priya Iyer',
        headline: 'Engineering Manager at Google',
        currentCompany: 'Google',
        currentTitle: 'Engineering Manager',
        seniority: 'manager',
        previousCompanies: ['Microsoft'],
        schools: ['NIT Trichy'],
        degrees: ['B.Tech CSE'],
        skills: ['TypeScript', 'Go', 'System Design', 'Kubernetes'],
        location: 'India',
        profileUrl: 'https://example.com/p/priya',
        relationshipHint: 0.85,
        tags: ['alumni'],
      },
      {
        externalId: 'seed-arjun',
        fullName: 'Arjun Mehta',
        headline: 'Staff Engineer at Amazon',
        currentCompany: 'Amazon',
        currentTitle: 'Staff Engineer',
        seniority: 'staff',
        previousCompanies: ['Microsoft'],
        schools: ['NIT Trichy'],
        degrees: ['B.Tech CSE'],
        skills: ['Node.js', 'PostgreSQL', 'Redis', 'System Design'],
        location: 'India',
        profileUrl: 'https://example.com/p/arjun',
        relationshipHint: 0.8,
        tags: ['alumni'],
      },
    );

    for (let i = 0; i < Math.max(0, count - out.length); i++) {
      const company = pick(COMPANIES, rng);
      const title = pick(TITLES, rng);
      const skills = sample(SKILLS, 3 + Math.floor(rng() * 4), rng);
      const schools = [pick(COLLEGES, rng)];
      const seniorityGuess = title.includes('Staff')
        ? ('staff' as const)
        : title.includes('Senior')
          ? ('senior' as const)
          : title.includes('Manager')
            ? ('manager' as const)
            : ('mid' as const);

      out.push({
        externalId: `mock-${i}`,
        fullName: `${pick(FIRST, rng)} ${pick(LAST, rng)}`,
        headline: `${title} at ${company}`,
        currentCompany: company,
        currentTitle: title,
        seniority: seniorityGuess,
        previousCompanies: rng() > 0.6 ? [pick(COMPANIES, rng)] : [],
        schools,
        degrees: [pick(DEGREES, rng)],
        skills,
        location: 'India',
        profileUrl: `https://example.com/p/mock-${i}`,
        relationshipHint: Math.round(rng() * 100) / 100,
        tags: rng() > 0.7 ? ['alumni'] : [],
      });
    }

    return out;
  }
}
