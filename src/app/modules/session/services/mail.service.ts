import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ResetEmailLanguage } from '@app/modules/session/dtos/requests/post-forgot-password-req.dto';

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

const TEXT = {
  pt: {
    subject: 'Redefinir sua senha do CUQ Lab',
    greeting: (name: string) => `Olá, ${name}`,
    body: 'Recebemos um pedido para redefinir a senha da sua conta no CUQ Lab. Clique no botão abaixo para escolher uma nova senha. O link vale por 1 hora e só pode ser usado uma vez.',
    button: 'Redefinir senha',
    fallback:
      'Se o botão não funcionar, copie e cole este endereço no navegador:',
    ignore:
      'Se você não pediu isso, ignore este e-mail: sua senha continua a mesma.',
  },
  en: {
    subject: 'Reset your CUQ Lab password',
    greeting: (name: string) => `Hello, ${name}`,
    body: 'We received a request to reset the password for your CUQ Lab account. Click the button below to choose a new password. The link is valid for 1 hour and can be used only once.',
    button: 'Reset password',
    fallback:
      "If the button doesn't work, copy and paste this address into your browser:",
    ignore:
      "If you didn't ask for this, ignore this email: your password stays the same.",
  },
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/**
 * Sends email through Brevo's HTTPS API. Render's free plan blocks SMTP ports, so plain
 * SMTP is not an option there. Without BREVO_API_KEY (local development) the message is
 * not sent and the reset link is written to the log instead.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  async sendPasswordReset(
    to: { email: string; name: string },
    link: string,
    language: ResetEmailLanguage,
  ): Promise<void> {
    const t = TEXT[language];
    const apiKey = this.config.get<string>('BREVO_API_KEY');
    if (!apiKey) {
      this.logger.warn(
        `BREVO_API_KEY is not set, so no email was sent. Password reset link for ${to.email}: ${link}`,
      );
      return;
    }
    const sender = this.config.getOrThrow<string>('MAIL_FROM');
    const safeLink = escapeHtml(link);
    const htmlContent = `<!doctype html><html><body style="margin:0;background:#f4f5f9;font-family:Segoe UI,Arial,sans-serif;color:#131a2b">
<div style="max-width:520px;margin:0 auto;padding:32px 20px">
<p style="font-weight:700;font-size:18px;margin:0 0 24px">CUQ Lab</p>
<div style="background:#fff;border:1px solid #e0e4ec;border-radius:14px;padding:28px">
<p style="margin:0 0 12px;font-size:16px">${escapeHtml(t.greeting(to.name))}</p>
<p style="margin:0 0 24px;line-height:1.55">${escapeHtml(t.body)}</p>
<p style="margin:0 0 24px"><a href="${safeLink}" style="display:inline-block;background:#1b2a5c;color:#fff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:10px">${escapeHtml(t.button)}</a></p>
<p style="margin:0 0 6px;font-size:13px;color:#5c6478">${escapeHtml(t.fallback)}</p>
<p style="margin:0 0 20px;font-size:13px;word-break:break-all"><a href="${safeLink}" style="color:#2f5bea">${safeLink}</a></p>
<p style="margin:0;font-size:13px;color:#5c6478">${escapeHtml(t.ignore)}</p>
</div></div></body></html>`;

    const response = await fetch(BREVO_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({
        sender: {
          email: sender,
          name: this.config.get<string>('MAIL_FROM_NAME') || 'CUQ Lab',
        },
        to: [{ email: to.email, name: to.name }],
        subject: t.subject,
        htmlContent,
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(
        `Brevo returned ${response.status}: ${detail.slice(0, 300)}`,
      );
    }
  }
}
