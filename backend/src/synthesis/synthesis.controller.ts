import {
  Controller,
  Get,
  Post,
  Req,
  Headers,
  UnauthorizedException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  SynthesisService,
  type ParsedWeeklySynthesis,
} from './synthesis.service';
import type { Request } from 'express';
import { auth } from '../auth';
import { fromNodeHeaders } from 'better-auth/node';

@Controller('api/synthesis')
export class SynthesisController {
  constructor(private readonly synthesisService: SynthesisService) {}

  private async getUserId(req: Request): Promise<string> {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session?.user?.id) {
      throw new UnauthorizedException('User not authenticated');
    }
    return session.user.id;
  }

  @Get('current')
  async getCurrentSynthesis(
    @Req() req: Request,
    @Headers('x-user-lang') userLang: string = 'fr',
  ): Promise<ParsedWeeklySynthesis | null> {
    const userId = await this.getUserId(req);
    return this.synthesisService.getCurrentSynthesis(userId, userLang);
  }

  @Post('generate')
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  async generateSynthesis(
    @Req() req: Request,
    @Headers('x-user-lang') userLang: string = 'fr',
  ): Promise<ParsedWeeklySynthesis | null> {
    const userId = await this.getUserId(req);
    return this.synthesisService.generateSynthesis(userId, userLang, true);
  }

  @Get('history')
  async getHistory(@Req() req: Request): Promise<ParsedWeeklySynthesis[]> {
    const userId = await this.getUserId(req);
    return this.synthesisService.getHistory(userId);
  }
}
