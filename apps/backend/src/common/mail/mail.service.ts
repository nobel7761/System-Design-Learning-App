import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly fromEmail: string;

  constructor(private readonly configService: ConfigService) {
    this.fromEmail = this.configService.get<string>(
      'RESEND_FROM_EMAIL',
      'onboarding@resend.dev',
    );
  }

  async sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    if (!apiKey) {
      throw new Error(
        'RESEND_API_KEY is not defined. Add it to the root .env file.',
      );
    }
    const resend = new Resend(apiKey);

    const { error } = await resend.emails.send({
      from: this.fromEmail,
      to,
      subject: 'পাসওয়ার্ড রিসেট করুন — Achievement Academy',
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
          <h2>পাসওয়ার্ড রিসেট</h2>
          <p>নিচের বাটনে ক্লিক করে আপনার নতুন পাসওয়ার্ড সেট করুন। এই লিংক ১৫ মিনিটের জন্য বৈধ।</p>
          <p style="margin: 24px 0;">
            <a href="${resetUrl}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;">
              পাসওয়ার্ড রিসেট করুন
            </a>
          </p>
          <p>এই email আপনি না চাইলে, নিশ্চিন্তে এটি উপেক্ষা করুন।</p>
        </div>
      `,
    });

    if (error) {
      this.logger.error(
        `Failed to send password reset email: ${error.message}`,
      );
      throw new Error('Failed to send password reset email');
    }
  }
}
