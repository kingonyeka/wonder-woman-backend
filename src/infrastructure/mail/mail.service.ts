import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

/**
 * MailService — powered by Resend.
 *
 * How to test your email templates locally:
 * ─────────────────────────────────────────
 * Resend's free tier only lets you send to your own verified email
 * (the one you signed up with) until you verify a domain.
 *
 * So to test any template, just call it directly from wherever you want,
 * or hit the GraphQL mutation (e.g. resendVerificationEmail) with your
 * own email address and you'll receive the real rendered email in your inbox.
 *
 * Example — test verification email via GraphQL playground:
 *   mutation {
 *     resendVerificationEmail(email: "dstrctmedia@gmail.com")
 *   }
 *
 * Example — test password reset email via GraphQL playground:
 *   mutation {
 *     forgotPassword(input: { email: "dstrctmedia@gmail.com" })
 *   }
 *
 * Make sure MAIL_FROM in your .env uses the Resend sandbox sender:
 *   MAIL_FROM="Wonder Woman School <onboarding@resend.dev>"
 *
 * Once you verify a domain at resend.com/domains, update MAIL_FROM to:
 *   MAIL_FROM="Wonder Woman School <no-reply@yourdomain.com>"
 */
@Injectable()
export class MailService {
  private resend: Resend;
  private readonly logger = new Logger(MailService.name);
  readonly from: string;

  constructor(private config: ConfigService) {
    this.resend = new Resend(this.config.get<string>('mail.resendApiKey') ?? '');
    this.from = this.config.get<string>('mail.from') ?? '';
  }

  // ─── Core send method — all templates call this ───────────────────────────────

  async send(to: string, subject: string, html: string): Promise<void> {
    const { data, error } = await this.resend.emails.send({
      from: this.from,
      to,
      subject,
      html,
    });

    if (error) {
      this.logger.error(`Failed to send email to ${to}`, JSON.stringify(error));
      return;
    }

    this.logger.log(`Email sent to ${to} — id: ${data?.id}`);
  }
}