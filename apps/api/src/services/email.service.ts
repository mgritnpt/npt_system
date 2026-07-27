import nodemailer from 'nodemailer';
import { getDbPool } from '../config/database.js';
import sql from 'mssql';

export interface SendEmailPayload {
  requestId?: number;
  to: string;
  subject: string;
  html: string;
}

export class EmailService {
  private async getSmtpConfig() {
    try {
      const pool = await getDbPool();
      const result = await pool.request()
        .input('category', sql.VarChar, 'SMTP')
        .query(`SELECT ConfigKey, ConfigValue FROM dbo.AppSettings WHERE Category = @category`);

      const configMap: Record<string, string> = {};
      result.recordset.forEach(row => {
        configMap[row.ConfigKey] = row.ConfigValue;
      });

      return {
        host: configMap['SMTP_HOST'] || process.env.SMTP_HOST || 'mail.company.com',
        port: parseInt(configMap['SMTP_PORT'] || process.env.SMTP_PORT || '25', 10),
        user: configMap['SMTP_USER'] || process.env.SMTP_USER || '',
        pass: configMap['SMTP_PASS'] || process.env.SMTP_PASS || '',
        from: configMap['SMTP_FROM'] || process.env.SMTP_FROM || 'noreply-approval@company.com',
        secure: configMap['SMTP_SECURE'] === 'true',
        enabled: configMap['NOTIFY_ENABLED'] !== 'false',
      };
    } catch (err) {
      // Fallback configuration
      return {
        host: process.env.SMTP_HOST || 'mail.company.com',
        port: parseInt(process.env.SMTP_PORT || '25', 10),
        user: '',
        pass: '',
        from: 'noreply-approval@company.com',
        secure: false,
        enabled: true,
      };
    }
  }

  public async sendNotification(payload: SendEmailPayload): Promise<boolean> {
    const config = await this.getSmtpConfig();

    if (!config.enabled) {
      console.log('ℹ️ Email notifications are disabled in AppSettings.');
      return false;
    }

    try {
      const transporter = nodemailer.createTransport({
        host: config.host,
        port: config.port, // Port 25
        secure: config.secure,
        auth: config.user ? { user: config.user, pass: config.pass } : undefined,
        tls: { rejectUnauthorized: false }, // Internal SMTP Relay support
      });

      const mailOptions = {
        from: config.from,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
      };

      const info = await transporter.sendMail(mailOptions);
      console.log(`📧 Notification email sent to ${payload.to}. MessageId: ${info.messageId}`);

      // Log Email status in DB
      await this.logEmail(payload.requestId, payload.to, payload.subject, payload.html, 'SENT');
      return true;
    } catch (err: any) {
      console.error(`❌ Failed to send email to ${payload.to}:`, err.message);
      await this.logEmail(payload.requestId, payload.to, payload.subject, payload.html, 'FAILED', err.message);
      return false;
    }
  }

  private async logEmail(requestId?: number, to?: string, subject?: string, body?: string, status?: string, errorMsg?: string) {
    try {
      const pool = await getDbPool();
      await pool.request()
        .input('requestId', sql.Int, requestId || null)
        .input('to', sql.NVarChar, to || '')
        .input('subject', sql.NVarChar, subject || '')
        .input('body', sql.NVarChar, body || '')
        .input('status', sql.VarChar, status || 'SENT')
        .input('errorMsg', sql.NVarChar, errorMsg || '')
        .query(`
          INSERT INTO dbo.EmailLogs (RequestID, RecipientEmail, Subject, Body, Status, ErrorMessage)
          VALUES (@requestId, @to, @subject, @body, @status, @errorMsg)
        `);
    } catch (err) {
      console.error('Failed to log email:', err);
    }
  }
}
