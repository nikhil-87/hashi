import type {
  CompanyEntity,
  ConnectionEntity,
  FeedItemEntity,
  JobAnalysisEntity,
  JobEntity,
  OutreachPackageEntity,
  PersonEntity,
  ProfileEntity,
  RefreshTokenEntity,
  ResumeEntity,
  ReferralTargetEntity,
  UserEntity,
} from '../domain/entities';

/**
 * The persistence port. A single facade over all repositories so the storage
 * vendor (in-memory for demos, Prisma/Postgres for prod) is fully swappable.
 */
export interface DataStore {
  users: UserRepository;
  profiles: ProfileRepository;
  resumes: ResumeRepository;
  companies: CompanyRepository;
  people: PersonRepository;
  connections: ConnectionRepository;
  targets: ReferralTargetRepository;
  jobs: JobRepository;
  feed: FeedRepository;
  packages: OutreachPackageRepository;
  refreshTokens: RefreshTokenRepository;
  jobAnalyses: JobAnalysisRepository;
}

export const DATA_STORE = Symbol('DATA_STORE');

export interface UserRepository {
  create(input: Omit<UserEntity, 'id' | 'createdAt'>): Promise<UserEntity>;
  findById(id: string): Promise<UserEntity | null>;
  findByEmail(email: string): Promise<UserEntity | null>;
}

export interface ProfileRepository {
  upsert(userId: string, data: Partial<ProfileEntity>): Promise<ProfileEntity>;
  findByUserId(userId: string): Promise<ProfileEntity | null>;
}

export interface ResumeRepository {
  create(input: Omit<ResumeEntity, 'id' | 'createdAt'>): Promise<ResumeEntity>;
  update(id: string, data: Partial<ResumeEntity>): Promise<ResumeEntity>;
  findById(id: string): Promise<ResumeEntity | null>;
  findLatestByUser(userId: string): Promise<ResumeEntity | null>;
}

export interface CompanyRepository {
  findById(id: string): Promise<CompanyEntity | null>;
  findByName(name: string): Promise<CompanyEntity | null>;
  search(query: string): Promise<CompanyEntity[]>;
  upsertByName(name: string): Promise<CompanyEntity>;
  list(): Promise<CompanyEntity[]>;
}

export interface PersonRepository {
  create(input: Omit<PersonEntity, 'id'>): Promise<PersonEntity>;
  findById(id: string): Promise<PersonEntity | null>;
  findManyByIds(ids: string[]): Promise<PersonEntity[]>;
  findByCompany(companyName: string): Promise<PersonEntity[]>;
}

export interface ConnectionRepository {
  create(
    input: Omit<ConnectionEntity, 'id' | 'createdAt'>,
  ): Promise<ConnectionEntity>;
  findByUser(userId: string): Promise<ConnectionEntity[]>;
  countByUser(userId: string): Promise<number>;
  deleteByUser(userId: string): Promise<void>;
}

export interface ReferralTargetRepository {
  create(
    input: Omit<ReferralTargetEntity, 'id' | 'createdAt'>,
  ): Promise<ReferralTargetEntity>;
  findById(id: string): Promise<ReferralTargetEntity | null>;
  findByUser(userId: string): Promise<ReferralTargetEntity[]>;
}

export interface JobRepository {
  create(input: Omit<JobEntity, 'id' | 'createdAt'>): Promise<JobEntity>;
  findById(id: string): Promise<JobEntity | null>;
}

export interface FeedRepository {
  create(input: Omit<FeedItemEntity, 'id' | 'createdAt'>): Promise<FeedItemEntity>;
  findByUser(userId: string, limit: number): Promise<FeedItemEntity[]>;
  deleteByUser(userId: string): Promise<void>;
}

export interface OutreachPackageRepository {
  create(
    input: Omit<OutreachPackageEntity, 'id' | 'createdAt'>,
  ): Promise<OutreachPackageEntity>;
  update(
    id: string,
    data: Partial<OutreachPackageEntity>,
  ): Promise<OutreachPackageEntity>;
  findById(id: string): Promise<OutreachPackageEntity | null>;
}

export interface RefreshTokenRepository {
  create(
    input: Omit<RefreshTokenEntity, 'id' | 'createdAt'>,
  ): Promise<RefreshTokenEntity>;
  findValid(userId: string, tokenHash: string): Promise<RefreshTokenEntity | null>;
  revokeAll(userId: string): Promise<void>;
}

export interface JobAnalysisRepository {
  create(
    input: Omit<JobAnalysisEntity, 'id' | 'createdAt'>,
  ): Promise<JobAnalysisEntity>;
  update(
    id: string,
    data: Partial<JobAnalysisEntity>,
  ): Promise<JobAnalysisEntity>;
  findById(id: string): Promise<JobAnalysisEntity | null>;
  findByUser(userId: string): Promise<JobAnalysisEntity[]>;
  findAll(): Promise<JobAnalysisEntity[]>;
}
