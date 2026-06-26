import { Injectable } from '@nestjs/common';
import { v4 as uuid } from 'uuid';
import { AuthService } from '../auth/auth.service';
import { IdentityService } from '../identity/identity.service';
import { ReferralsService } from '../referrals/referrals.service';

/**
 * One-click demo seeder. Provisions a fully populated account by running the
 * real production flow: register, connect LinkedIn (simulated → profile +
 * network with degrees), and set a Backend Engineer target at Microsoft.
 */
@Injectable()
export class DemoService {
  constructor(
    private readonly auth: AuthService,
    private readonly identity: IdentityService,
    private readonly referrals: ReferralsService,
  ) {}

  async seed() {
    const email = `demo+${uuid().slice(0, 8)}@hashi.app`;
    const session = await this.auth.register(email, 'demo-password-123', 'Demo Candidate');
    const userId = session.user.id;

    // Connect "LinkedIn" (simulated): pulls profile + network with degrees,
    // exactly mirroring the production connect-first flow.
    await this.identity.connect(userId);

    const target = await this.referrals.createTarget(userId, {
      companyName: 'Microsoft',
      role: 'Backend Engineer',
    });

    return {
      ...session,
      demo: {
        targetId: target.id,
        company: 'Microsoft',
        role: 'Backend Engineer',
      },
    };
  }
}
