import { Injectable } from '@nestjs/common';
import { v4 as uuid } from 'uuid';
import type {
  CompanyRepository,
  ConnectionRepository,
  DataStore,
  FeedRepository,
  JobAnalysisRepository,
  JobRepository,
  OutreachPackageRepository,
  PersonRepository,
  ProfileRepository,
  RefreshTokenRepository,
  ResumeRepository,
  ReferralTargetRepository,
  UserRepository,
} from '../../core/ports/data-store.port';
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
} from '../../core/domain/entities';

const now = () => new Date().toISOString();

/**
 * In-memory persistence adapter. Default store for zero-infra, demo-stable
 * operation. Implements the same DataStore port as the Prisma adapter, so the
 * two are fully interchangeable via the PERSISTENCE env flag.
 */
@Injectable()
export class InMemoryDataStore implements DataStore {
  readonly users = new InMemoryUserRepo();
  readonly profiles = new InMemoryProfileRepo();
  readonly resumes = new InMemoryResumeRepo();
  readonly companies = new InMemoryCompanyRepo();
  readonly people = new InMemoryPersonRepo();
  readonly connections = new InMemoryConnectionRepo();
  readonly targets = new InMemoryTargetRepo();
  readonly jobs = new InMemoryJobRepo();
  readonly feed = new InMemoryFeedRepo();
  readonly packages = new InMemoryPackageRepo();
  readonly refreshTokens = new InMemoryRefreshTokenRepo();
  readonly jobAnalyses = new InMemoryJobAnalysisRepo();
}

class InMemoryUserRepo implements UserRepository {
  private readonly byId = new Map<string, UserEntity>();

  async create(input: Omit<UserEntity, 'id' | 'createdAt'>) {
    const user: UserEntity = { ...input, id: uuid(), createdAt: now() };
    this.byId.set(user.id, user);
    return user;
  }
  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
  async findByEmail(email: string) {
    for (const u of this.byId.values()) {
      if (u.email.toLowerCase() === email.toLowerCase()) return u;
    }
    return null;
  }
}

class InMemoryProfileRepo implements ProfileRepository {
  private readonly byUser = new Map<string, ProfileEntity>();

  async upsert(userId: string, data: Partial<ProfileEntity>) {
    const existing = this.byUser.get(userId);
    const merged: ProfileEntity = {
      id: existing?.id ?? uuid(),
      skills: existing?.skills ?? [],
      schools: existing?.schools ?? [],
      ...existing,
      ...data,
      userId,
    };
    this.byUser.set(userId, merged);
    return merged;
  }
  async findByUserId(userId: string) {
    return this.byUser.get(userId) ?? null;
  }
}

class InMemoryResumeRepo implements ResumeRepository {
  private readonly byId = new Map<string, ResumeEntity>();

  async create(input: Omit<ResumeEntity, 'id' | 'createdAt'>) {
    const entity: ResumeEntity = { ...input, id: uuid(), createdAt: now() };
    this.byId.set(entity.id, entity);
    return entity;
  }
  async update(id: string, data: Partial<ResumeEntity>) {
    const existing = this.byId.get(id);
    if (!existing) throw new Error(`Resume ${id} not found`);
    const merged = { ...existing, ...data };
    this.byId.set(id, merged);
    return merged;
  }
  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
  async findLatestByUser(userId: string) {
    const all = [...this.byId.values()]
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return all[0] ?? null;
  }
}

class InMemoryCompanyRepo implements CompanyRepository {
  private readonly byId = new Map<string, CompanyEntity>();

  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
  async findByName(name: string) {
    for (const c of this.byId.values()) {
      if (c.name.toLowerCase() === name.toLowerCase()) return c;
    }
    return null;
  }
  async search(query: string) {
    const q = query.toLowerCase();
    return [...this.byId.values()].filter((c) =>
      c.name.toLowerCase().includes(q),
    );
  }
  async upsertByName(name: string) {
    const existing = await this.findByName(name);
    if (existing) return existing;
    const company: CompanyEntity = { id: uuid(), name };
    this.byId.set(company.id, company);
    return company;
  }
  async list() {
    return [...this.byId.values()];
  }
}

class InMemoryPersonRepo implements PersonRepository {
  private readonly byId = new Map<string, PersonEntity>();

  async create(input: Omit<PersonEntity, 'id'>) {
    const person: PersonEntity = { ...input, id: uuid() };
    this.byId.set(person.id, person);
    return person;
  }
  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
  async findManyByIds(ids: string[]) {
    return ids
      .map((id) => this.byId.get(id))
      .filter((p): p is PersonEntity => !!p);
  }
  async findByCompany(companyName: string) {
    const q = companyName.toLowerCase();
    return [...this.byId.values()].filter(
      (p) => p.companyName?.toLowerCase() === q,
    );
  }
}

class InMemoryConnectionRepo implements ConnectionRepository {
  private readonly byId = new Map<string, ConnectionEntity>();

  async create(input: Omit<ConnectionEntity, 'id' | 'createdAt'>) {
    const entity: ConnectionEntity = { ...input, id: uuid(), createdAt: now() };
    this.byId.set(entity.id, entity);
    return entity;
  }
  async findByUser(userId: string) {
    return [...this.byId.values()].filter((c) => c.userId === userId);
  }
  async countByUser(userId: string) {
    return (await this.findByUser(userId)).length;
  }
  async deleteByUser(userId: string) {
    for (const [id, c] of this.byId.entries()) {
      if (c.userId === userId) this.byId.delete(id);
    }
  }
}

class InMemoryTargetRepo implements ReferralTargetRepository {
  private readonly byId = new Map<string, ReferralTargetEntity>();

  async create(input: Omit<ReferralTargetEntity, 'id' | 'createdAt'>) {
    const entity: ReferralTargetEntity = {
      ...input,
      id: uuid(),
      createdAt: now(),
    };
    this.byId.set(entity.id, entity);
    return entity;
  }
  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
  async findByUser(userId: string) {
    return [...this.byId.values()].filter((t) => t.userId === userId);
  }
}

class InMemoryJobRepo implements JobRepository {
  private readonly byId = new Map<string, JobEntity>();

  async create(input: Omit<JobEntity, 'id' | 'createdAt'>) {
    const entity: JobEntity = { ...input, id: uuid(), createdAt: now() };
    this.byId.set(entity.id, entity);
    return entity;
  }
  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
}

class InMemoryFeedRepo implements FeedRepository {
  private readonly byId = new Map<string, FeedItemEntity>();

  async create(input: Omit<FeedItemEntity, 'id' | 'createdAt'>) {
    const entity: FeedItemEntity = { ...input, id: uuid(), createdAt: now() };
    this.byId.set(entity.id, entity);
    return entity;
  }
  async findByUser(userId: string, limit: number) {
    return [...this.byId.values()]
      .filter((f) => f.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }
  async deleteByUser(userId: string) {
    for (const [id, f] of this.byId.entries()) {
      if (f.userId === userId) this.byId.delete(id);
    }
  }
}

class InMemoryPackageRepo implements OutreachPackageRepository {
  private readonly byId = new Map<string, OutreachPackageEntity>();

  async create(input: Omit<OutreachPackageEntity, 'id' | 'createdAt'>) {
    const entity: OutreachPackageEntity = {
      ...input,
      id: uuid(),
      createdAt: now(),
    };
    this.byId.set(entity.id, entity);
    return entity;
  }
  async update(id: string, data: Partial<OutreachPackageEntity>) {
    const existing = this.byId.get(id);
    if (!existing) throw new Error(`Package ${id} not found`);
    const merged = { ...existing, ...data };
    this.byId.set(id, merged);
    return merged;
  }
  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
}

class InMemoryRefreshTokenRepo implements RefreshTokenRepository {
  private readonly byId = new Map<string, RefreshTokenEntity>();

  async create(input: Omit<RefreshTokenEntity, 'id' | 'createdAt'>) {
    const entity: RefreshTokenEntity = { ...input, id: uuid(), createdAt: now() };
    this.byId.set(entity.id, entity);
    return entity;
  }
  async findValid(userId: string, tokenHash: string) {
    for (const t of this.byId.values()) {
      if (
        t.userId === userId &&
        t.tokenHash === tokenHash &&
        new Date(t.expiresAt) > new Date()
      ) {
        return t;
      }
    }
    return null;
  }
  async revokeAll(userId: string) {
    for (const [id, t] of this.byId.entries()) {
      if (t.userId === userId) this.byId.delete(id);
    }
  }
}

class InMemoryJobAnalysisRepo implements JobAnalysisRepository {
  private readonly byId = new Map<string, JobAnalysisEntity>();

  async create(input: Omit<JobAnalysisEntity, 'id' | 'createdAt'>) {
    const entity: JobAnalysisEntity = { ...input, id: uuid(), createdAt: now() };
    this.byId.set(entity.id, entity);
    return entity;
  }
  async update(id: string, data: Partial<JobAnalysisEntity>) {
    const existing = this.byId.get(id);
    if (!existing) throw new Error(`JobAnalysis ${id} not found`);
    const merged = { ...existing, ...data };
    this.byId.set(id, merged);
    return merged;
  }
  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
  async findByUser(userId: string) {
    return [...this.byId.values()]
      .filter((a) => a.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  async findAll() {
    return [...this.byId.values()];
  }
}
