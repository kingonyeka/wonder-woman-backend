import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import mailConfig from './mail.config';
import { MailService } from './mail.service';
import { WelcomeMail } from './templates/welcome.mail';
import { VerificationMail } from './templates/verification.mail';
import { PasswordResetMail } from './templates/password-reset.mail';
import { PasswordResetSuccessMail } from './templates/password-reset-success.mail';
import { PurchaseReceiptMail } from './templates/purchase-receipt.mail';
import { EnrollmentMail } from './templates/enrollment.mail';
import { CertificateMail } from './templates/certificate.mail';
import { LiveSessionMail } from './templates/live-session.mail';

@Module({
  imports: [ConfigModule.forFeature(mailConfig)],
  providers: [
    MailService,
    WelcomeMail,
    VerificationMail,
    PasswordResetMail,
    PasswordResetSuccessMail,
    PurchaseReceiptMail,
    EnrollmentMail,
    CertificateMail,
    LiveSessionMail,
  ],
  exports: [
    MailService,
    WelcomeMail,
    VerificationMail,
    PasswordResetMail,
    PasswordResetSuccessMail,
    PurchaseReceiptMail,
    EnrollmentMail,
    CertificateMail,
    LiveSessionMail,
  ],
})
export class MailModule {}