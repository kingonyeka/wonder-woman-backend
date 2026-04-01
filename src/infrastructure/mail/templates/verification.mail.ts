import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail.service';

@Injectable()
export class VerificationMail {
  constructor(
    private mail: MailService,
    private config: ConfigService,
  ) {}

  async send(to: string, name: string, token: string): Promise<void> {
    const apiUrl = this.config.get<string>('API_URL') ?? 'http://localhost:4000';
    const verifyUrl = `${apiUrl}/auth/verify-email?token=${token}`;
    const supportEmail = this.config.get<string>('SUPPORT_EMAIL') ?? 'support@wonderwomanschool.com';

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your email address</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background-color: #e8eaf0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .wrapper { max-width: 620px; margin: 40px auto; }
    .top-bar { height: 6px; background: linear-gradient(to right, #8b0000, #1a1a4e); border-radius: 4px 4px 0 0; }
    .card { background: #ffffff; padding: 48px 48px 40px; }
    .logo-row { display: flex; align-items: center; gap: 12px; margin-bottom: 32px; }
    .logo-icon { width: 52px; height: 52px; border-radius: 10px; }
    .logo-text { font-size: 28px; font-weight: 800; color: #8b0000; letter-spacing: 1px; }
    .logo-text span { color: #1a1a4e; }
    h1 { font-size: 26px; font-weight: 700; color: #1a1a2e; text-align: center; margin-bottom: 28px; }
    p { font-size: 15px; color: #333; line-height: 1.6; margin-bottom: 12px; }
    .btn-row { text-align: center; margin: 32px 0; }
    .btn {
      display: inline-block;
      background-color: #1a1a4e;
      color: #ffffff !important;
      text-decoration: none;
      padding: 14px 36px;
      border-radius: 6px;
      font-size: 15px;
      font-weight: 600;
      letter-spacing: 0.3px;
    }
    .copy-link { text-align: center; margin-bottom: 28px; }
    .copy-link p { font-size: 13px; color: #666; margin-bottom: 6px; }
    .copy-link a { color: #1a56db; font-size: 13px; word-break: break-all; }
    .note-box {
      background: #f0f2f8;
      border-radius: 8px;
      padding: 18px 20px;
      margin-bottom: 32px;
    }
    .note-box .note-title {
      font-size: 14px;
      font-weight: 700;
      color: #1a1a4e;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .note-box p { font-size: 13px; color: #444; margin: 0; }
    .help-section { margin-top: 8px; }
    .help-section h2 { font-size: 16px; font-weight: 700; color: #1a1a2e; margin-bottom: 6px; }
    .help-section p { font-size: 14px; color: #555; margin-bottom: 8px; }
    .help-section .email-row { display: flex; align-items: center; gap: 8px; }
    .help-section .email-row a { font-size: 14px; color: #1a1a4e; text-decoration: none; font-weight: 500; }
    .footer { background: #e8eaf0; padding: 32px 20px; text-align: center; }
    .social-row { display: flex; justify-content: center; gap: 16px; margin-bottom: 20px; }
    .social-icon {
      width: 40px; height: 40px; border-radius: 50%;
      border: 1px solid #ccc; background: #fff;
      display: inline-flex; align-items: center; justify-content: center;
    }
    .social-icon img { width: 18px; height: 18px; }
    .footer p { font-size: 12px; color: #777; margin-bottom: 4px; }
    .footer-links { margin: 10px 0; }
    .footer-links a { font-size: 12px; color: #1a56db; text-decoration: none; margin: 0 6px; }
    .store-row { display: flex; justify-content: center; gap: 16px; margin-top: 20px; }
    .store-badge { height: 40px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="top-bar"></div>
    <div class="card">
      <!-- Logo -->
      <div class="logo-row">
        <div style="font-size:32px;">🌟</div>
        <div class="logo-text">PO<span>WA</span></div>
      </div>

      <h1>Verify your email address</h1>

      <p>Hello ${name},</p>
      <p>
        Welcome to Wonder Woman School! We are excited to have you on board.
        To complete your registration, please verify your account by clicking
        on the button below.
      </p>

      <div class="btn-row">
        <a class="btn" href="${verifyUrl}">Verify email address</a>
      </div>

      <div class="copy-link">
        <p>Or copy and paste this link into your browser</p>
        <a href="${verifyUrl}">${verifyUrl}</a>
      </div>

      <!-- Note box -->
      <div class="note-box">
        <div class="note-title">🛡️ Note</div>
        <p>
          This verification link will expire in 24 hours. Please do not share
          this email with anyone for your account security.
        </p>
      </div>

      <!-- Help section -->
      <div class="help-section">
        <h2>Need help?</h2>
        <p>Our customer support team is available to assist you:</p>
        <div class="email-row">
          <span>✉️</span>
          <a href="mailto:${supportEmail}">${supportEmail}</a>
        </div>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <div class="social-row">
        <div class="social-icon">
          <img src="https://cdn-icons-png.flaticon.com/512/733/733547.png" alt="Facebook" />
        </div>
        <div class="social-icon">
          <img src="https://cdn-icons-png.flaticon.com/512/733/733579.png" alt="Twitter" />
        </div>
        <div class="social-icon">
          <img src="https://cdn-icons-png.flaticon.com/512/3046/3046121.png" alt="TikTok" />
        </div>
        <div class="social-icon">
          <img src="https://cdn-icons-png.flaticon.com/512/174/174855.png" alt="Instagram" />
        </div>
      </div>
      <p>Copyright © 2025 Wonder Woman School. All rights reserved</p>
      <p>Lagos, Nigeria.</p>
      <div class="footer-links">
        <a href="#">Unsubscribe</a> •
        <a href="#">Privacy Policy</a> •
        <a href="#">Terms of Service</a>
      </div>
      <div class="store-row">
        <img
          class="store-badge"
          src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg"
          alt="Get it on Google Play"
        />
        <img
          class="store-badge"
          src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg"
          alt="Download on the App Store"
        />
      </div>
    </div>
  </div>
</body>
</html>
    `.trim();

    await this.mail.send(
      to,
      'Verify your email address — Wonder Woman School',
      html,
    );
  }
}