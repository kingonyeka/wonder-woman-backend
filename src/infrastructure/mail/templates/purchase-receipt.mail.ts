import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail.service';
import { Order } from '../../../modules/orders/entities/order.entity';

@Injectable()
export class PurchaseReceiptMail {
  constructor(
    private mail: MailService,
    private config: ConfigService,
  ) {}

  private get supportEmail(): string {
    return this.config.get<string>('SUPPORT_EMAIL') ?? 'support@wonderwomanschool.com';
  }

  private get frontendUrl(): string {
    return this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
  }

  /**
   * Renders the receipt HTML for an order. Single source of truth for both
   * the purchase-receipt email AND the Order History "Download Receipt"
   * button — keep them in sync by editing this one method.
   */
  renderHtml(order: Order): string {
    const formattedDate = new Date(order.createdAt).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

    const itemsHtml = order.items
      .map(
        (item) => `
        <tr>
          <td style="padding: 16px 0; border-bottom: 1px solid #f0f0f0;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td width="56" style="vertical-align: top; padding-right: 14px;">
                  ${
                    item.course.thumbnailUrl
                      ? `<img src="${item.course.thumbnailUrl}" width="56" height="56"
                           style="border-radius:6px; object-fit:cover;" />`
                      : `<div style="width:56px;height:56px;background:#1a1a4e;border-radius:6px;"></div>`
                  }
                </td>
                <td style="vertical-align: top;">
                  <p style="margin:0 0 4px;font-size:14px;font-weight:600;color:#1a1a2e;">
                    ${item.course.title}
                  </p>
                  <p style="margin:0;font-size:12px;color:#888;">
                    ${item.course.durationLabel} &nbsp;•&nbsp;
                    ${item.course.totalLectures} lectures &nbsp;•&nbsp;
                    ${item.course.enrolledCount.toLocaleString()} enrolled
                  </p>
                </td>
                <td style="vertical-align: top; text-align: right; white-space: nowrap;">
                  <p style="margin:0;font-size:15px;font-weight:700;color:#8b0000;">
                    $${Number(item.pricePaid).toFixed(2)}
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      `,
      )
      .join('');

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Purchase Successful</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { background-color: #e8eaf0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .wrapper { max-width: 620px; margin: 40px auto; }
    .top-bar { height: 6px; background: linear-gradient(to right, #8b0000, #1a1a4e); border-radius: 4px 4px 0 0; }
    .hero { background: linear-gradient(135deg, #1a1a4e 0%, #2d2d7a 100%); padding: 40px 48px; text-align: center; }
    .hero-emoji { font-size: 52px; margin-bottom: 8px; }
    .card { background: #ffffff; padding: 40px 48px; }
    h1 { font-size: 26px; font-weight: 700; color: #1a1a2e; text-align: center; margin-bottom: 8px; }
    .subtitle { text-align: center; font-size: 14px; color: #666; margin-bottom: 32px; }
    .receipt-box { border: 1px solid #e8eaf0; border-radius: 10px; padding: 24px; margin-bottom: 32px; }
    .receipt-header { font-size: 15px; font-weight: 700; color: #1a1a4e; margin-bottom: 16px; }
    .meta-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
    .meta-label { font-size: 13px; color: #888; }
    .meta-value { font-size: 13px; color: #333; font-weight: 500; }
    .divider { border: none; border-top: 1px solid #f0f0f0; margin: 16px 0; }
    .total-row { display: flex; justify-content: space-between; align-items: center; margin-top: 16px; padding-top: 16px; border-top: 2px solid #f0f0f0; }
    .total-label { font-size: 14px; font-weight: 600; color: #333; }
    .total-value { font-size: 22px; font-weight: 800; color: #8b0000; }
    .btn-row { text-align: center; margin-bottom: 24px; }
    .btn-primary { display: inline-block; background-color: #1a1a4e; color: #ffffff !important; text-decoration: none; padding: 13px 28px; border-radius: 6px; font-size: 14px; font-weight: 600; margin-right: 12px; }
    .btn-outline { display: inline-block; background: #fff; border: 1.5px solid #1a1a4e; color: #1a1a4e !important; text-decoration: none; padding: 12px 28px; border-radius: 6px; font-size: 14px; font-weight: 600; }
    .support-row { text-align: center; font-size: 13px; color: #888; margin-top: 8px; }
    .support-row a { color: #1a56db; text-decoration: none; }
    .footer { background: #e8eaf0; padding: 32px 20px; text-align: center; }
    .social-row { display: flex; justify-content: center; gap: 16px; margin-bottom: 20px; }
    .social-icon { width: 40px; height: 40px; border-radius: 50%; border: 1px solid #ccc; background: #fff; display: inline-flex; align-items: center; justify-content: center; }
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

    <!-- Hero banner (Image 2 top celebration graphic) -->
    <div class="hero">
      <div class="hero-emoji">🎉</div>
    </div>

    <div class="card">
      <h1>Purchase Successful!</h1>
      <p class="subtitle">Your courses are now available in your dashboard.</p>

      <!-- Receipt box -->
      <div class="receipt-box">
        <p class="receipt-header">Receipt Summary</p>

        <div class="meta-row">
          <span class="meta-label">Order ID:</span>
          <span class="meta-value">${order.orderNumber}</span>
        </div>
        <div class="meta-row">
          <span class="meta-label">Date:</span>
          <span class="meta-value">${formattedDate}</span>
        </div>

        <hr class="divider" />

        <!-- Course items -->
        <table width="100%" cellpadding="0" cellspacing="0">
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <!-- Total -->
        <div class="total-row">
          <span class="total-label">Total Amount</span>
          <span class="total-value">$${Number(order.total).toFixed(2)}</span>
        </div>
      </div>

      <!-- Action buttons (Image 2) -->
      <div class="btn-row">
        <a class="btn-primary" href="${this.frontendUrl}/dashboard">
          Go to Dashboard
        </a>
        <a class="btn-outline" href="${this.frontendUrl}/orders/${order.id}/receipt">
          Download Receipt
        </a>
      </div>

      <p class="support-row">
        Need help?
        <a href="mailto:${this.supportEmail}">Contact our support team</a>
      </p>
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
        <img class="store-badge"
          src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg"
          alt="Get it on Google Play" />
        <img class="store-badge"
          src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg"
          alt="Download on the App Store" />
      </div>
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  async send(to: string, name: string, order: Order): Promise<void> {
    const html = this.renderHtml(order);

    await this.mail.send(
      to,
      `Purchase Successful — Order ${order.orderNumber}`,
      html,
    );
  }
}