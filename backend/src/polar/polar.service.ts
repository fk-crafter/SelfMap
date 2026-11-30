import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Webhook } from 'standardwebhooks';

export interface PolarWebhookPayload {
  type: string;
  data: {
    id: string;
    status: string;
    customer_id?: string;
    current_period_end?: string | null;
    cancel_at_period_end?: boolean;
    canceled_at?: string | null;
    ends_at?: string | null;
    customer?: {
      id?: string;
      email?: string;
      metadata?: Record<string, unknown>;
    };
    user?: {
      id?: string;
      email?: string;
    };
    metadata?: {
      userId?: string;
      [key: string]: unknown;
    };
  };
}

@Injectable()
export class PolarService {
  constructor(private readonly prisma: PrismaService) {}

  async processWebhook(
    payloadBuffer: Buffer,
    signatureHeaders: Record<string, string>,
    secret: string,
  ) {
    const payloadStr = payloadBuffer.toString('utf8');
    let webhookPayload: PolarWebhookPayload | undefined;
    let lastError: unknown;

    const secretCandidates = [
      Buffer.from(secret.trim(), 'utf8').toString('base64'),
      secret.trim(),
    ];

    for (const candidate of secretCandidates) {
      try {
        const wh = new Webhook(candidate);
        webhookPayload = wh.verify(
          payloadStr,
          signatureHeaders,
        ) as PolarWebhookPayload;
        break;
      } catch (err: unknown) {
        lastError = err;
      }
    }

    if (!webhookPayload) {
      const errorMessage =
        lastError instanceof Error ? lastError.message : String(lastError);
      console.error(`[Polar Webhook Verification Failed] ${errorMessage}`);
      throw new Error(`Webhook signature verification failed: ${errorMessage}`);
    }

    const eventType = webhookPayload.type;
    const data = webhookPayload.data;

    console.log(
      `[Polar Webhook] Received event: ${eventType} (ID: ${data.id})`,
    );

    if (
      eventType === 'subscription.created' ||
      eventType === 'subscription.updated' ||
      eventType === 'subscription.canceled'
    ) {
      const userId =
        data.metadata?.userId ||
        (data.customer?.metadata?.userId as string | undefined);
      const rawEmail = data.customer?.email ?? data.user?.email;
      const customerEmail = rawEmail
        ? rawEmail.toLowerCase().trim()
        : undefined;

      console.log(
        `[Polar Webhook] Looking for user - userId: "${userId ?? ''}", email: "${customerEmail ?? ''}", customer_id: "${data.customer_id ?? ''}"`,
      );

      let targetUser = userId
        ? await this.prisma.user.findUnique({ where: { id: userId } })
        : null;

      if (!targetUser && customerEmail) {
        targetUser = await this.prisma.user.findUnique({
          where: { email: customerEmail },
        });
      }

      if (!targetUser && data.customer_id) {
        targetUser = await this.prisma.user.findUnique({
          where: { polarCustomerId: data.customer_id },
        });
      }

      if (!targetUser && data.id) {
        targetUser = await this.prisma.user.findUnique({
          where: { polarSubscriptionId: data.id },
        });
      }

      if (targetUser) {
        const isActive = data.status === 'active' || data.status === 'trialing';
        const fallbackPlan = targetUser.plan === 'BETA' ? 'BETA' : 'FREE';
        const newPlan = isActive ? 'PRO' : fallbackPlan;
        const cancelAtPeriodEnd = Boolean(data.cancel_at_period_end);
        const currentPeriodEnd = data.current_period_end
          ? new Date(data.current_period_end)
          : data.ends_at
            ? new Date(data.ends_at)
            : null;

        await this.prisma.user.update({
          where: { id: targetUser.id },
          data: {
            plan: newPlan,
            polarCustomerId: data.customer_id ?? targetUser.polarCustomerId,
            polarSubscriptionId: data.id,
            subscriptionStatus: data.status,
            cancelAtPeriodEnd: cancelAtPeriodEnd,
            ...(currentPeriodEnd ? { currentPeriodEnd } : {}),
          },
        });

        console.log(
          `[Polar Webhook] Successfully updated user ${targetUser.email} (${targetUser.id}) to plan: ${newPlan} (status: ${data.status}, cancelAtPeriodEnd: ${cancelAtPeriodEnd}, event: ${eventType})`,
        );
      } else {
        console.warn(
          `[Polar Webhook] No matching user found for subscription ${data.id} (email: ${customerEmail ?? 'none'}, userId: ${userId ?? 'none'})`,
        );
      }
    }

    if (eventType === 'subscription.revoked') {
      const rawCancelEmail = data.customer?.email ?? data.user?.email;
      const customerEmail = rawCancelEmail
        ? rawCancelEmail.toLowerCase().trim()
        : undefined;
      const polarCustId = data.customer_id;

      await this.prisma.user.updateMany({
        where: {
          OR: [
            { polarSubscriptionId: data.id },
            ...(polarCustId ? [{ polarCustomerId: polarCustId }] : []),
            ...(customerEmail ? [{ email: customerEmail }] : []),
          ],
        },
        data: {
          plan: 'FREE',
          subscriptionStatus: data.status || 'revoked',
          cancelAtPeriodEnd: false,
          currentPeriodEnd: null,
        },
      });

      console.log(
        `[Polar Webhook] Revoked subscription ${data.id} for user(s), plan set to FREE`,
      );
    }
  }
}
