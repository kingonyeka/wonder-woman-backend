import { Injectable } from '@nestjs/common';
import { MailService } from '../mail.service';

@Injectable()
export class WelcomeMail {
  constructor(private mail: MailService) {}

  async send(to: string, name: string): Promise<void> {
    // template coming soon
    await this.mail.send(to, 'Welcome to Wonder Woman School!', '');
  }
}