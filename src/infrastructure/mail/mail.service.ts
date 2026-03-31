import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private resend: Resend;
  private readonly logger = new Logger(MailService.name);
  readonly from: string;

  constructor(private config: ConfigService) {
    this.resend = new Resend(this.config.get<string>('mail.resendApiKey') ?? '');
    this.from = this.config.get<string>('mail.from') ?? '';
    this.testConnection();
  }

  // ─── core send method — all templates use this ───────────────────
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

    this.logger.log(`Email sent to ${to} — id: ${data.id}`);
  }

  // ─── temporary connection test ────────────────────────────────────
  async testConnection(): Promise<void> {
    const { data, error } = await this.resend.emails.send({
      from: 'onboarding@resend.dev',
      to: 'kingsleyo.ifeanyi@gmail.com',
      subject: 'WWS Mail Test',
      html: '<h1>Resend is working!</h1>',
    });

    if (error) {
      this.logger.error('Resend connection failed', JSON.stringify(error));
      return;
    }

    this.logger.log(`Test email sent — id: ${data.id}`);
  }
}