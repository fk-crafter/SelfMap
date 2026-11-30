import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Req,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JournalService } from './journal.service';
import type { Request } from 'express';
import { auth } from '../auth';
import { fromNodeHeaders } from 'better-auth/node';

@Controller('api/journal')
export class JournalController {
  constructor(private readonly journalService: JournalService) {}

  @Get()
  async getEntries(@Req() req: Request) {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session?.user) throw new UnauthorizedException('User not identified');

    return this.journalService.getEntries(session.user.id);
  }

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async createEntry(
    @Req() req: Request,
    @Body('content') content: string,
    @Body('lang') lang?: string,
  ) {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session?.user) throw new UnauthorizedException('User not identified');

    const trimmedContent = typeof content === 'string' ? content.trim() : '';
    if (!trimmedContent) {
      throw new BadRequestException('Journal entry cannot be empty');
    }
    if (trimmedContent.length > 10000) {
      throw new BadRequestException(
        'Journal entry is too long (maximum 10000 characters)',
      );
    }

    const userLang = lang || (req.headers['x-user-lang'] as string) || 'fr';
    return this.journalService.createEntry(
      session.user.id,
      trimmedContent,
      userLang,
    );
  }

  @Delete(':id')
  async deleteEntry(@Req() req: Request, @Param('id') id: string) {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session?.user) throw new UnauthorizedException('User not identified');

    return this.journalService.deleteEntry(id, session.user.id);
  }
}
