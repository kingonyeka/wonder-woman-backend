import { Injectable } from '@nestjs/common';
import { MailService } from '../mail.service';

@Injectable()
export class LiveSessionMail {
  constructor(private mail: MailService) {}

  async send(
    to: string,
    name: string,
    sessionTitle: string,
    startTime: Date,
    sessionUrl: string,
  ): Promise<void> {
    // template coming soon
    await this.mail.send(to, `Reminder: ${sessionTitle} starts soon!`, '');
  }
}