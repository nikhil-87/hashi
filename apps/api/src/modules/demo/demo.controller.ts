import { Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { DemoService } from './demo.service';

@ApiTags('demo')
@Controller('demo')
export class DemoController {
  constructor(private readonly demo: DemoService) {}

  /** Provisions a ready-to-explore demo account and returns auth tokens. */
  @Post('seed')
  seed() {
    return this.demo.seed();
  }
}
