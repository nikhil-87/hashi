import { Module } from '@nestjs/common';
import { JobAnalysisService } from './job-analysis.service';
import { JobAnalysisController } from './job-analysis.controller';
import { GraphModule } from '../graph/graph.module';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [GraphModule, AiModule],
  controllers: [JobAnalysisController],
  providers: [JobAnalysisService],
  exports: [JobAnalysisService],
})
export class JobAnalysisModule {}
