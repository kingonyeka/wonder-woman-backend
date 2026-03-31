import { Injectable } from '@nestjs/common';
import { MailService } from '../mail.service';

@Injectable()
export class PasswordResetMail {
  constructor(private mail: MailService) {}

  async send(to: string, name: string, token: string): Promise<void> {
    // template coming soon
    await this.mail.send(to, 'Reset your password — Wonder Woman School', '');
  }
}