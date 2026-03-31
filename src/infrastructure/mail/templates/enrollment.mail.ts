import { Injectable } from '@nestjs/common';
import { MailService } from '../mail.service';

@Injectable()
export class EnrollmentMail {
  constructor(private mail: MailService) {}

  async send(to: string, name: string, courseName: string): Promise<void> {
    // template coming soon
    await this.mail.send(to, `You're enrolled in ${courseName}!`, '');
  }
}