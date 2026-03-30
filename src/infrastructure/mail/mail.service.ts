import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private resend: Resend;
  private readonly logger = new Logger(MailService.name);
  private readonly from: string;

  constructor(private config: ConfigService) {
    this.resend = new Resend(this.config.get<string>('mail.resendApiKey'));
    this.from = this.config.get<string>('mail.from') ?? '';
  }

  async sendWelcome(to: string, name: string): Promise<void> {
    // template coming soon
  }

  async sendVerificationEmail(
    to: string,
    name: string,
    token: string,
  ): Promise<void> {
    // template coming soon
  }

  async sendPasswordReset(
    to: string,
    name: string,
    token: string,
  ): Promise<void> {
    // template coming soon
  }

  async sendPurchaseReceipt(
    to: string,
    name: string,
    courseName: string,
    amount: number,
  ): Promise<void> {
    // template coming soon
  }

  async sendEnrollmentConfirmation(
    to: string,
    name: string,
    courseName: string,
  ): Promise<void> {
    // template coming soon
  }

  async sendCertificate(
    to: string,
    name: string,
    courseName: string,
    certificateUrl: string,
  ): Promise<void> {
    // template coming soon
  }

  async sendLiveSessionReminder(
    to: string,
    name: string,
    sessionTitle: string,
    startTime: Date,
    sessionUrl: string,
  ): Promise<void> {
    // template coming soon
  }
}
