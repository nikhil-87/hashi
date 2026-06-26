import type {
  ConnectionDegree,
  IdentityProfile,
  RawConnection,
} from '@hashi/shared-types';
import type { IdentityProvider } from '../../../core/ports/identity-provider.port';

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
];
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
  'Nikhil',
  'Aditya',
  'Pooja',
  'Varun',
];
const LAST = ['Sharma', 'Verma', 'Iyer', 'Nair', 'Patel', 'Reddy', 'Gupta', 'Rao'];

function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)]!;
}
function sample<T>(arr: T[], count: number, rng: () => number): T[] {
  return [...arr].sort(() => rng() - 0.5).slice(0, count);
}

/**
 * Simulates connecting LinkedIn: returns a full career profile plus a sizeable
 * network where each connection carries a realistic degree (1st/2nd/3rd/3+),
 * mirroring how LinkedIn presents reachability. This is what lets the demo
 * experience the exact flow the product describes without a (nonexistent) API.
 */
export class MockLinkedInProvider implements IdentityProvider {
  readonly name = 'linkedin-mock';

  async fetchIdentity(userId: string): Promise<IdentityProfile> {
    // Seed from the user id so a given user always gets a stable network.
    const seed = hashCode(userId);
    const rng = mulberry32(seed);

    const candidateName = `${pick(FIRST, rng)} ${pick(LAST, rng)}`;
    const handle = candidateName.replace(/\s+/g, '.').toLowerCase();

    const profile: IdentityProfile['profile'] = {
      fullName: candidateName,
      headline: 'Backend Engineer',
      email: `${handle}@example.com`,
      location: 'Bengaluru, India',
      summary:
        'Backend engineer focused on TypeScript services, data modelling, and ' +
        'system design. I enjoy building reliable APIs and mentoring teammates.',
      education: [
        {
          school: 'NIT Trichy',
          degree: 'B.Tech CSE',
          field: 'Computer Science',
          cgpa: 8.7,
          startYear: 2018,
          endYear: 2022,
          societies: ['Coding Club (Core Member)', 'ACM Student Chapter'],
        },
      ],
      experience: [
        {
          company: 'Acme',
          title: 'Backend Engineer',
          seniority: 'mid',
          isCurrent: true,
          description:
            'Own core referral and notification services. Led the migration to ' +
            'a microservices architecture serving 2M+ requests/day.',
          skills: ['TypeScript', 'Node.js', 'PostgreSQL', 'NestJS'],
        },
        {
          company: 'Globex',
          title: 'Software Engineer',
          seniority: 'junior',
          isCurrent: false,
          description: 'Built internal dashboards and REST APIs.',
          skills: ['JavaScript', 'React'],
        },
      ],
      projects: [
        {
          name: 'Hashi referral platform',
          description: 'Graph-based referral intelligence with explainable scoring',
          skills: ['TypeScript', 'NestJS', 'PostgreSQL'],
        },
        {
          name: 'Realtime chat service',
          description: 'WebSocket service with Redis pub/sub, 10k concurrent users',
          skills: ['Node.js', 'Redis'],
        },
      ],
      certifications: [
        { name: 'AWS Certified Developer – Associate', issuer: 'Amazon', year: 2023 },
      ],
      skills: ['TypeScript', 'Node.js', 'NestJS', 'PostgreSQL', 'Redis', 'System Design'],
      achievements: [
        'Winner, Smart India Hackathon 2021',
        'Published a backend performance article with 20k+ reads',
      ],
      sports: ['Football (college team captain)', 'Badminton'],
      volunteering: ['Mentor at a local coding bootcamp for students'],
      interests: ['Open source', 'Chess', 'Distributed systems'],
      languages: ['English', 'Hindi', 'Tamil'],
      yearsOfExperience: 3,
    };

    const connections: RawConnection[] = [];

    // A guaranteed strong 1st-degree cluster (shared college + skills).
    connections.push(
      this.strong('Rahul Sharma', 'Senior Backend Engineer', 'Microsoft', 1, 0.92),
      this.strong('Priya Iyer', 'Engineering Manager', 'Google', 1, 0.85, ['Microsoft']),
      this.strong('Arjun Mehta', 'Staff Engineer', 'Amazon', 2, 0.7, ['Microsoft']),
    );

    // A realistic long tail with mixed degrees.
    const total = 60;
    for (let i = 0; i < total; i++) {
      const company = pick(COMPANIES, rng);
      const title = pick(TITLES, rng);
      const degree = this.weightedDegree(rng);
      const skills = sample(SKILLS, 3 + Math.floor(rng() * 4), rng);
      const seniority = title.includes('Staff')
        ? ('staff' as const)
        : title.includes('Senior')
          ? ('senior' as const)
          : title.includes('Manager')
            ? ('manager' as const)
            : ('mid' as const);

      connections.push({
        externalId: `li-${i}`,
        fullName: `${pick(FIRST, rng)} ${pick(LAST, rng)}`,
        headline: `${title} at ${company}`,
        currentCompany: company,
        currentTitle: title,
        seniority,
        previousCompanies: rng() > 0.6 ? [pick(COMPANIES, rng)] : [],
        schools: [pick(COLLEGES, rng)],
        degrees: ['B.Tech'],
        skills,
        location: 'India',
        profileUrl: `https://linkedin.com/in/li-${i}`,
        degree,
        relationshipHint: undefined,
        tags: rng() > 0.7 ? ['alumni'] : [],
      });
    }

    return { fullName: candidateName, headline: 'Backend Engineer', profile, connections };
  }

  private strong(
    fullName: string,
    title: string,
    company: string,
    degree: ConnectionDegree,
    rel: number,
    prev: string[] = ['Acme'],
  ): RawConnection {
    return {
      externalId: `li-strong-${fullName.replace(/\s+/g, '-').toLowerCase()}`,
      fullName,
      headline: `${title} at ${company}`,
      currentCompany: company,
      currentTitle: title,
      seniority: title.includes('Staff')
        ? 'staff'
        : title.includes('Manager')
          ? 'manager'
          : 'senior',
      previousCompanies: prev,
      schools: ['NIT Trichy'],
      degrees: ['B.Tech CSE'],
      skills: ['TypeScript', 'Node.js', 'PostgreSQL', 'System Design', 'AWS'],
      location: 'India',
      profileUrl: `https://linkedin.com/in/${fullName.replace(/\s+/g, '').toLowerCase()}`,
      degree,
      relationshipHint: rel,
      tags: ['alumni'],
    };
  }

  /** Most connections are 2nd/3rd degree, like a real LinkedIn network. */
  private weightedDegree(rng: () => number): ConnectionDegree {
    const r = rng();
    if (r < 0.25) return 1;
    if (r < 0.6) return 2;
    if (r < 0.85) return 3;
    return 4;
  }
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (Math.imul(31, hash) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) || 42;
}
