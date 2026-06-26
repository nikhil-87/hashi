import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';
import type { AuthResponse, AuthTokens, User } from '@hashi/shared-types';
import { AppConfig } from '../../common/config/app.config';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import type { UserEntity } from '../../core/domain/entities';

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATA_STORE) private readonly store: DataStore,
    private readonly jwt: JwtService,
    private readonly config: AppConfig,
  ) {}

  async register(
    email: string,
    password: string,
    fullName: string,
  ): Promise<AuthResponse> {
    const existing = await this.store.users.findByEmail(email);
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.store.users.create({
      email,
      passwordHash,
      fullName,
      avatarUrl: null,
    });
    await this.store.profiles.upsert(user.id, { skills: [], schools: [] });
    const tokens = await this.issueTokens(user);
    return { ...tokens, user: this.toUser(user) };
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const user = await this.store.users.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');
    const tokens = await this.issueTokens(user);
    return { ...tokens, user: this.toUser(user) };
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    let payload: { sub: string };
    try {
      payload = await this.jwt.verifyAsync<{ sub: string }>(refreshToken, {
        secret: this.config.jwtRefreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    const tokenHash = this.hash(refreshToken);
    const stored = await this.store.refreshTokens.findValid(
      payload.sub,
      tokenHash,
    );
    if (!stored) throw new UnauthorizedException('Refresh token revoked');

    const user = await this.store.users.findById(payload.sub);
    if (!user) throw new UnauthorizedException('User not found');
    return this.issueTokens(user);
  }

  async me(userId: string): Promise<User> {
    const user = await this.store.users.findById(userId);
    if (!user) throw new UnauthorizedException('User not found');
    return this.toUser(user);
  }

  /**
   * Find or create a user from a verified identity (LinkedIn). Used by both the
   * real OAuth callback and the zero-config simulated sign-in. No password.
   */
  async findOrCreateIdentityUser(
    email: string,
    fullName: string,
    avatarUrl?: string | null,
  ): Promise<UserEntity> {
    const existing = await this.store.users.findByEmail(email);
    if (existing) return existing;
    const user = await this.store.users.create({
      email,
      // Identity users never log in with a password; store an unusable hash.
      passwordHash: 'linkedin-identity-no-password',
      fullName,
      avatarUrl: avatarUrl ?? null,
    });
    await this.store.profiles.upsert(user.id, { skills: [], schools: [] });
    return user;
  }

  /** Issue a full auth response (tokens + user) for an existing user. */
  async issueSession(user: UserEntity): Promise<AuthResponse> {
    const tokens = await this.issueTokens(user);
    return { ...tokens, user: this.toUser(user) };
  }

  private async issueTokens(user: UserEntity): Promise<AuthTokens> {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email },
      {
        secret: this.config.jwtAccessSecret,
        expiresIn: this.config.jwtAccessTtl,
      },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id },
      {
        secret: this.config.jwtRefreshSecret,
        expiresIn: this.config.jwtRefreshTtl,
      },
    );
    await this.store.refreshTokens.create({
      userId: user.id,
      tokenHash: this.hash(refreshToken),
      expiresAt: new Date(
        Date.now() + this.config.jwtRefreshTtl * 1000,
      ).toISOString(),
    });
    return { accessToken, refreshToken };
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private toUser(user: UserEntity): User {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl ?? null,
      createdAt: user.createdAt,
    };
  }
}
