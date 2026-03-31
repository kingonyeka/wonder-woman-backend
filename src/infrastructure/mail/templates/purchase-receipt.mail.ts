import { Injectable } from '@nestjs/common';
import { MailService } from '../mail.service';

@Injectable()
export class PurchaseReceiptMail {
  constructor(private mail: MailService) {}

  async send(
    to: string,
    name: string,
    courseName: string,
    amount: number,
  ): Promise<void> {
    // template coming soon
    await this.mail.send(to, `Your purchase — ${courseName}`, '');
  }
}