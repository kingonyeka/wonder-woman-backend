import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail.service';

@Injectable()
export class PasswordResetMail {
  constructor(
    private mail: MailService,
    private config: ConfigService,
  ) {}

  async send(to: string, name: string, token: string): Promise<void> {
    const frontendUrl = this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
    const resetUrl = `${frontendUrl}/reset-password?token=${token}`;
    const supportEmail = this.config.get<string>('SUPPORT_EMAIL') ?? 'support@powagency.com';

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your password</title>
</head>
<body style="margin:0;padding:0;background-color:#e8eaf0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#e8eaf0;">
    <tr>
      <td align="center" style="padding:40px 20px;">

        <table width="996" cellpadding="0" cellspacing="0" border="0" style="max-width:996px;width:100%;">

          <!-- Top gradient bar -->
          <tr>
            <td style="height:6px;background:linear-gradient(to right,#8b0000,#1a1a4e);font-size:0;">&nbsp;</td>
          </tr>

          <!-- White card -->
          <tr>
            <td style="background:#ffffff;padding:48px 48px 40px;">

              <!-- Logo -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:32px;">
                <tr>
                  <td align="center">
                    <img
                      src="https://res.cloudinary.com/dgfkggmwv/image/upload/v1775442009/logo_uq50hm.svg"
                      alt="POWA"
                      width="299"
                      height="75"
                      style="display:block;border:0;outline:none;"
                    />
                  </td>
                </tr>
              </table>

              <!-- Heading -->
              <h1 style="font-size:32px;font-weight:500;color:#334155;text-align:center;margin:0 0 28px 0;">
                Reset your password
              </h1>

              <!-- Body text -->
              <p style="font-size:16px;color:#334155;line-height:1.6;margin:0 0 12px 0;">Hello ${name},</p>
              <p style="font-size:16px;color:#334155;line-height:1.6;margin:0 0 12px 0;">
                We received a request to reset your password. To proceed with the
                password reset, please click on the button below.
              </p>

              <!-- CTA button -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:32px 0;">
                <tr>
                  <td align="center">
                    <a
                      href="${resetUrl}"
                      style="display:inline-block;background-color:#1E3A6F;color:#ffffff;text-decoration:none;border-radius:12px;width:198px;font-size:16px;font-weight:500;letter-spacing:0.3px;line-height:44px;text-align:center;mso-padding-alt:0;">
                      Reset password
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Security tip box -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:28px;">
                <tr>
                  <td style="background:#E8EDF5;border-radius:16px;padding:18px 20px;">
                    <p style="font-size:18px;font-weight:500;color:#1E3A6F;margin:0 0 10px 0;">🛡️ Security tip</p>
                    <table cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="padding:0 0 5px 0;">
                          <p style="font-size:16px;color:#475569;margin:0;">&bull; Do not use passwords from other accounts</p>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding:0 0 5px 0;">
                          <p style="font-size:16px;color:#475569;margin:0;">&bull; Use at least 8 characters with numbers and symbols</p>
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <p style="font-size:16px;color:#475569;margin:0;">&bull; Never share your password with anyone</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Ignore note -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:32px;">
                <tr>
                  <td align="center">
                    <p style="font-size:16px;color:#475569;text-align:center;line-height:1.6;margin:0;">
                      If you didn't request this password reset, please ignore this email
                      or contact our support team immediately.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Help section -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td>
                    <h2 style="font-size:20px;font-weight:500;color:#334155;margin:0 0 6px 0;">Need help?</h2>
                    <p style="font-size:16px;color:#334155;margin:0 0 8px 0;">Our customer support team is available to assist you:</p>
                    <table cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td style="padding-right:8px;vertical-align:middle;font-size:24px;">✉️</td>
                        <td style="vertical-align:middle;">
                          <a href="mailto:${supportEmail}" style="font-size:16px;color:#334155;text-decoration:none;font-weight:500;">${supportEmail}</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#e8eaf0;padding:32px 20px;text-align:center;">

              <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin-bottom:20px;">
                <tr>
                  <td style="padding:0 8px;">
                    <a href="#" style="display:inline-block;width:40px;height:40px;border-radius:50%;border:1px solid #ccc;background:#fff;">
                      <img src="https://cdn-icons-png.flaticon.com/512/733/733547.png" alt="Facebook" width="18" height="18" style="display:block;margin:11px auto 0;" />
                    </a>
                  </td>
                  <td style="padding:0 8px;">
                    <a href="#" style="display:inline-block;width:40px;height:40px;border-radius:50%;border:1px solid #ccc;background:#fff;">
                      <img src="https://cdn-icons-png.flaticon.com/512/733/733579.png" alt="Twitter" width="18" height="18" style="display:block;margin:11px auto 0;" />
                    </a>
                  </td>
                  <td style="padding:0 8px;">
                    <a href="#" style="display:inline-block;width:40px;height:40px;border-radius:50%;border:1px solid #ccc;background:#fff;">
                      <img src="https://cdn-icons-png.flaticon.com/512/3046/3046121.png" alt="TikTok" width="18" height="18" style="display:block;margin:11px auto 0;" />
                    </a>
                  </td>
                  <td style="padding:0 8px;">
                    <a href="#" style="display:inline-block;width:40px;height:40px;border-radius:50%;border:1px solid #ccc;background:#fff;">
                      <img src="https://cdn-icons-png.flaticon.com/512/174/174855.png" alt="Instagram" width="18" height="18" style="display:block;margin:11px auto 0;" />
                    </a>
                  </td>
                </tr>
              </table>

              <p style="font-size:16px;color:#64748B;margin:0 0 4px 0;">Copyright &copy; 2025 POWA. All rights reserved</p>
              <p style="font-size:16px;color:#64748B;margin:0 0 10px 0;">Address, line.</p>

              <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin-bottom:20px;">
                <tr>
                  <td style="padding:0 4px;">
                    <a href="${frontendUrl}/unsubscribe" style="font-size:16px;color:#2563EB;text-decoration:none;">Unsubscribe</a>
                  </td>
                  <td style="font-size:16px;color:#64748B;padding:0 4px;">&bull;</td>
                  <td style="padding:0 4px;">
                    <a href="${frontendUrl}/privacy" style="font-size:16px;color:#2563EB;text-decoration:none;">Privacy Policy</a>
                  </td>
                  <td style="font-size:16px;color:#64748B;padding:0 4px;">&bull;</td>
                  <td style="padding:0 4px;">
                    <a href="${frontendUrl}/terms" style="font-size:16px;color:#2563EB;text-decoration:none;">Terms of Service</a>
                  </td>
                </tr>
              </table>

              <table cellpadding="0" cellspacing="0" border="0" align="center">
                <tr>
                  <td style="padding:0 8px;">
                    <a href="#"><img src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Get it on Google Play" height="40" style="display:block;" /></a>
                  </td>
                  <td style="padding:0 8px;">
                    <a href="#"><img src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg" alt="Download on the App Store" height="40" style="display:block;" /></a>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `.trim();

    await this.mail.send(
      to,
      'Reset your password — Wonder Woman',
      html,
    );
  }
}