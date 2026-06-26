import { Inject, Injectable } from '@nestjs/common';
import type { Company } from '@hashi/shared-types';
import { DATA_STORE } from '../../core/ports/data-store.port';
import type { DataStore } from '../../core/ports/data-store.port';
import type { CompanyEntity } from '../../core/domain/entities';

@Injectable()
export class CompaniesService {
  constructor(@Inject(DATA_STORE) private readonly store: DataStore) {}

  async search(query: string): Promise<Company[]> {
    const results = query
      ? await this.store.companies.search(query)
      : await this.store.companies.list();
    return results.map(this.toDto);
  }

  private toDto(c: CompanyEntity): Company {
    return {
      id: c.id,
      name: c.name,
      domain: c.domain,
      industry: c.industry,
      logoUrl: c.logoUrl,
    };
  }
}
