import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail.service';

@Injectable()
export class CertificateMail {
  constructor(
    private mail: MailService,
    private config: ConfigService,
  ) {}

  private get frontendUrl(): string {
    return this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
  }

  async send(
    to: string,
    name: string,
    courseName: string,
    certificateUrl: string,
  ): Promise<void> {
    const issuedDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric',
    });

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your Certificate is Ready!</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background-color: #e8eaf0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .wrapper { max-width: 620px; margin: 40px auto; }
    .top-bar { height: 6px; background: linear-gradient(to right, #8b0000, #1a1a4e); border-radius: 4px 4px 0 0; }
    .hero { background: linear-gradient(135deg, #1a1a4e 0%, #2d2d7a 100%); padding: 48px 48px 36px; text-align: center; }
    .hero-emoji { font-size: 56px; margin-bottom: 10px; }
    .hero h2 { font-size: 20px; color: #ffffff; font-weight: 700; margin-bottom: 4px; }
    .hero p { font-size: 14px; color: rgba(255,255,255,0.7); }
    .card { background: #ffffff; padding: 40px 48px; }
    h1 { font-size: 24px; font-weight: 700; color: #1a1a2e; margin-bottom: 8px; }
    .subtitle { font-size: 15px; color: #555; margin-bottom: 28px; line-height: 1.6; }
    .cert-preview { border: 2px solid #d4af37; border-radius: 12px; padding: 32px; margin-bottom: 28px; text-align: center; background: linear-gradient(to bottom, #fffdf0, #ffffff); }
    .cert-icon { font-size: 48px; margin-bottom: 10px; }
    .cert-label { font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: #888; margin-bottom: 8px; }
    .cert-name { font-size: 22px; font-weight: 700; color: #1a1a2e; margin-bottom: 4px; }
    .cert-course { font-size: 15px; color: #555; margin-bottom: 14px; }
    .cert-badge { display: inline-block; background: #d4af37; color: #fff; font-size: 11px; font-weight: 700; padding: 4px 14px; border-radius: 20px; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 6px; }
    .cert-date { font-size: 12px; color: #aaa; }
    .share-section { margin-bottom: 28px; }
    .share-title { font-size: 13px; font-weight: 600; color: #333; margin-bottom: 12px; text-align: center; }
    .share-btns { display: flex; justify-content: center; gap: 12px; }
    .share-btn { display: inline-block; padding: 8px 18px; border-radius: 6px; font-size: 13px; font-weight: 600; text-decoration: none; }
    .share-linkedin { background: #0a66c2; color: #fff !important; }
    .share-twitter { background: #1da1f2; color: #fff !important; }
    .btn-row { text-align: center; margin-bottom: 20px; }
    .btn-primary { display: inline-block; background-color: #8b0000; color: #ffffff !important; text-decoration: none; padding: 14px 36px; border-radius: 6px; font-size: 15px; font-weight: 600; margin-right: 12px; }
    .btn-outline { display: inline-block; background: #fff; border: 1.5px solid #1a1a4e; color: #1a1a4e !important; text-decoration: none; padding: 13px 24px; border-radius: 6px; font-size: 14px; font-weight: 600; }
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
      <div class="hero-emoji">🏅</div>
      <h2>Congratulations!</h2>
      <p>You've completed a course</p>
    </div>
    <div class="card">
      <h1>Your certificate is ready, ${name}! 🎉</h1>
      <p class="subtitle">
        You've successfully completed <strong>${courseName}</strong>.
        This is a huge achievement — be proud of yourself!
      </p>

      <div class="cert-preview">
        <div class="cert-icon">📜</div>
        <div class="cert-label">Certificate of Completion</div>
        <div class="cert-name">${name}</div>
        <div class="cert-course">has successfully completed<br/><strong>${courseName}</strong></div>
        <div class="cert-badge">Wonder Woman School</div>
        <div class="cert-date">Issued ${issuedDate}</div>
      </div>

      <div class="share-section">
        <div class="share-title">Share your achievement</div>
        <div class="share-btns">
          <a class="share-btn share-linkedin"
             href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(certificateUrl)}">
            Share on LinkedIn
          </a>
          <a class="share-btn share-twitter"
             href="https://twitter.com/intent/tweet?text=I+just+completed+${encodeURIComponent(courseName)}+on+Wonder+Woman+School!&url=${encodeURIComponent(certificateUrl)}">
            Share on Twitter
          </a>
        </div>
      </div>

      <div class="btn-row">
        <a class="btn-primary" href="${certificateUrl}">Download Certificate</a>
        <a class="btn-outline" href="${this.frontendUrl}/courses">Explore More Courses</a>
      </div>
      <p class="support-row">
        Questions? <a href="mailto:support@wonderwomanschool.com">Contact support</a>
      </p>
    </div>
    <div class="footer">
      <p>Copyright © 2025 Wonder Woman School. All rights reserved</p>
      <p>Lagos, Nigeria.</p>
      <div class="footer-links">
        <a href="${this.frontendUrl}/unsubscribe">Unsubscribe</a> •
        <a href="${this.frontendUrl}/privacy">Privacy Policy</a>
      </div>
    </div>
  </div>
</body>
</html>`.trim();

    await this.mail.send(to, `Your certificate for "${courseName}" is ready! 🏅`, html);
  }
}
