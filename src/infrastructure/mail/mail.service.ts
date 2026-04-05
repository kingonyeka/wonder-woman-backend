import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private resend: Resend;
  private readonly logger = new Logger(MailService.name);
  readonly from: string;

  constructor(private config: ConfigService) {
    this.resend = new Resend(this.config.get<string>('RESEND_API_KEY') ?? '');
    this.from = this.config.get<string>('MAIL_FROM') ?? '';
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