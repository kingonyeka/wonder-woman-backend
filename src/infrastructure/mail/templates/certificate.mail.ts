import { Injectable } from '@nestjs/common';
import { MailService } from '../mail.service';

@Injectable()
export class CertificateMail {
  constructor(private mail: MailService) {}

  async send(
    to: string,
    name: string,
    courseName: string,
    certificateUrl: string,
  ): Promise<void> {
    // template coming soon
    await this.mail.send(to, `Your certificate for ${courseName} is ready!`, '');
  }
}