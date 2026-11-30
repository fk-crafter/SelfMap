import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ChatModule } from './chat/chat.module';
import { JournalModule } from './journal/journal.module';
import { AiService } from './ai/ai.service';
import { PrismaModule } from './prisma/prisma.module';
import { UserController } from './user/user.controller';
import { PolarModule } from './polar/polar.module';
import { SynthesisModule } from './synthesis/synthesis.module';
import { NotificationsModule } from './notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot(),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 60,
      },
    ]),
    ChatModule,
    JournalModule,
    PrismaModule,
    PolarModule,
    SynthesisModule,
    NotificationsModule,
  ],
  controllers: [UserController],
  providers: [
    AiService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
