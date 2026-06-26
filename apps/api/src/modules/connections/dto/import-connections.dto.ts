import { IsArray, IsIn, IsNotEmpty } from 'class-validator';
import type {
  ConnectionSource,
  ImportConnectionsRequest,
  RawConnection,
} from '@hashi/shared-types';

export class ImportConnectionsDto implements ImportConnectionsRequest {
  @IsIn(['csv', 'manual', 'mock', 'linkedin'])
  source!: ConnectionSource;

  @IsNotEmpty()
  payload!: string | number | RawConnection[];
}
