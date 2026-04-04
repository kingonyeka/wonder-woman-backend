import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail.service';

@Injectable()
export class EnrollmentMail {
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
    courseSlug: string,
    thumbnailUrl?: string,
    instructorName?: string,
    totalLectures?: number,
    durationLabel?: string,
  ): Promise<void> {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>You're enrolled!</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background-color: #e8eaf0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .wrapper { max-width: 620px; margin: 40px auto; }
    .top-bar { height: 6px; background: linear-gradient(to right, #8b0000, #1a1a4e); border-radius: 4px 4px 0 0; }
    .hero { background: linear-gradient(135deg, #1a1a4e 0%, #2d2d7a 100%); padding: 40px 48px; text-align: center; }
    .hero-emoji { font-size: 52px; margin-bottom: 8px; }
    .card { background: #ffffff; padding: 40px 48px; }
    h1 { font-size: 24px; font-weight: 700; color: #1a1a2e; margin-bottom: 8px; }
    .subtitle { font-size: 14px; color: #666; margin-bottom: 28px; }
    .course-card { border: 1px solid #e8eaf0; border-radius: 10px; overflow: hidden; margin-bottom: 28px; }
    .course-thumb { width: 100%; height: 180px; object-fit: cover; background: #1a1a4e; display: block; }
    .course-thumb-placeholder { width: 100%; height: 180px; background: linear-gradient(135deg,#1a1a4e,#2d2d7a); display: flex; align-items: center; justify-content: center; font-size: 48px; }
    .course-body { padding: 20px; }
    .course-title { font-size: 16px; font-weight: 700; color: #1a1a2e; margin-bottom: 6px; }
    .course-meta { font-size: 13px; color: #888; margin-bottom: 14px; }
    .course-stats { display: flex; gap: 20px; }
    .stat { font-size: 13px; color: #555; }
    .stat strong { color: #1a1a2e; }
    .steps { margin-bottom: 28px; }
    .step { display: flex; align-items: flex-start; margin-bottom: 14px; }
    .step-num { width: 28px; height: 28px; border-radius: 50%; background: #1a1a4e; color: #fff; font-size: 13px; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-right: 14px; margin-top: 1px; }
    .step-text { font-size: 14px; color: #555; line-height: 1.5; }
    .step-text strong { color: #1a1a2e; }
    .btn-row { text-align: center; margin-bottom: 20px; }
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
      <div class="hero-emoji">🎓</div>
    </div>
    <div class="card">
      <h1>You're enrolled, ${name}!</h1>
      <p class="subtitle">Get ready to learn — your course is waiting for you.</p>

      <div class="course-card">
        ${thumbnailUrl
          ? `<img class="course-thumb" src="${thumbnailUrl}" alt="${courseName}" />`
          : `<div class="course-thumb-placeholder">🎬</div>`}
        <div class="course-body">
          <div class="course-title">${courseName}</div>
          ${instructorName ? `<div class="course-meta">Instructor: ${instructorName}</div>` : ''}
          <div class="course-stats">
            ${totalLectures ? `<div class="stat"><strong>${totalLectures}</strong> lectures</div>` : ''}
            ${durationLabel ? `<div class="stat"><strong>${durationLabel}</strong></div>` : ''}
          </div>
        </div>
      </div>

      <div class="steps">
        <div class="step">
          <div class="step-num">1</div>
          <div class="step-text"><strong>Go to your Dashboard</strong> — find the course under "My Courses"</div>
        </div>
        <div class="step">
          <div class="step-num">2</div>
          <div class="step-text"><strong>Pick up from where you left off</strong> — progress is saved automatically</div>
        </div>
        <div class="step">
          <div class="step-num">3</div>
          <div class="step-text"><strong>Earn your certificate</strong> — complete all lectures to unlock it</div>
        </div>
      </div>

      <div class="btn-row">
        <a class="btn-primary" href="${this.frontendUrl}/learn/${courseSlug}">Start Learning</a>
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

    await this.mail.send(to, `You're enrolled in "${courseName}"! 🎓`, html);
  }
}
