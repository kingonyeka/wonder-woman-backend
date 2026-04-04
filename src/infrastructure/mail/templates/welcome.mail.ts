import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail.service';

@Injectable()
export class WelcomeMail {
  constructor(
    private mail: MailService,
    private config: ConfigService,
  ) {}

  private get frontendUrl(): string {
    return this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
  }

  async send(to: string, name: string): Promise<void> {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to Wonder Woman School</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background-color: #e8eaf0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .wrapper { max-width: 620px; margin: 40px auto; }
    .top-bar { height: 6px; background: linear-gradient(to right, #8b0000, #1a1a4e); border-radius: 4px 4px 0 0; }
    .hero { background: linear-gradient(135deg, #1a1a4e 0%, #2d2d7a 100%); padding: 48px 48px 40px; text-align: center; }
    .hero-emoji { font-size: 56px; margin-bottom: 12px; }
    .hero h2 { font-size: 22px; color: #ffffff; font-weight: 700; margin-bottom: 6px; }
    .hero p { font-size: 14px; color: rgba(255,255,255,0.75); }
    .card { background: #ffffff; padding: 40px 48px; }
    h1 { font-size: 24px; font-weight: 700; color: #1a1a2e; margin-bottom: 12px; }
    .body-text { font-size: 15px; color: #555; line-height: 1.7; margin-bottom: 20px; }
    .features { border: 1px solid #e8eaf0; border-radius: 10px; padding: 24px; margin-bottom: 32px; }
    .feature-item { display: flex; align-items: flex-start; margin-bottom: 16px; }
    .feature-item:last-child { margin-bottom: 0; }
    .feature-icon { font-size: 22px; margin-right: 14px; flex-shrink: 0; margin-top: 2px; }
    .feature-title { font-size: 14px; font-weight: 600; color: #1a1a2e; margin-bottom: 2px; }
    .feature-desc { font-size: 13px; color: #888; }
    .btn-row { text-align: center; margin-bottom: 24px; }
    .btn-primary { display: inline-block; background-color: #8b0000; color: #ffffff !important; text-decoration: none; padding: 14px 36px; border-radius: 6px; font-size: 15px; font-weight: 600; }
    .support-row { text-align: center; font-size: 13px; color: #888; }
    .support-row a { color: #1a56db; text-decoration: none; }
    .footer { background: #e8eaf0; padding: 32px 20px; text-align: center; }
    .footer p { font-size: 12px; color: #777; margin-bottom: 4px; }
    .footer-links a { font-size: 12px; color: #1a56db; text-decoration: none; margin: 0 6px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="top-bar"></div>
    <div class="hero">
      <div class="hero-emoji">👑</div>
      <h2>Wonder Woman School</h2>
      <p>Your learning journey starts now</p>
    </div>
    <div class="card">
      <h1>Welcome, ${name}! 🎉</h1>
      <p class="body-text">
        We're thrilled to have you join the Wonder Woman School community. You now have access
        to world-class courses, live sessions, and a community of creators just like you.
      </p>
      <div class="features">
        <div class="feature-item">
          <div class="feature-icon">🎓</div>
          <div>
            <div class="feature-title">Expert-Led Courses</div>
            <div class="feature-desc">Learn from industry professionals at your own pace</div>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon">📡</div>
          <div>
            <div class="feature-title">Live Sessions</div>
            <div class="feature-desc">Join real-time classes and interact with instructors</div>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon">🏅</div>
          <div>
            <div class="feature-title">Certificates</div>
            <div class="feature-desc">Earn recognised certificates on course completion</div>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon">🌐</div>
          <div>
            <div class="feature-title">Community</div>
            <div class="feature-desc">Connect, share, and grow with fellow learners</div>
          </div>
        </div>
      </div>
      <div class="btn-row">
        <a class="btn-primary" href="${this.frontendUrl}/courses">Explore Courses</a>
      </div>
      <p class="support-row">
        Questions? <a href="mailto:support@wonderwomanschool.com">We're here to help</a>
      </p>
    </div>
    <div class="footer">
      <p>Copyright © 2025 Wonder Woman School. All rights reserved</p>
      <p>Lagos, Nigeria.</p>
      <div class="footer-links">
        <a href="${this.frontendUrl}/unsubscribe">Unsubscribe</a> •
        <a href="${this.frontendUrl}/privacy">Privacy Policy</a> •
        <a href="${this.frontendUrl}/terms">Terms of Service</a>
      </div>
    </div>
  </div>
</body>
</html>`.trim();

    await this.mail.send(to, 'Welcome to Wonder Woman School! 👑', html);
  }
}
