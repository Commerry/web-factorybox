import nodemailer from 'nodemailer'
import { env } from '../config/env'

export class EmailService {
  private transporter: nodemailer.Transporter

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth:
        env.SMTP_USER
          ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
          : undefined,
    })
  }

  async sendVerificationEmail(
    to: string,
    name: string,
    token: string
  ): Promise<void> {
    const verifyUrl = `${env.FRONTEND_URL}/verify-email/${token}`

    await this.transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject: `Verify your ${env.APP_NAME} account`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #0ea5e9;">Welcome to ${env.APP_NAME}!</h2>
          <p>Hi ${name},</p>
          <p>Please verify your email address by clicking the button below:</p>
          <a href="${verifyUrl}"
             style="display:inline-block;padding:12px 24px;background:#0ea5e9;color:#fff;text-decoration:none;border-radius:6px;font-weight:600;">
            Verify Email
          </a>
          <p style="color:#666;font-size:0.9em;">This link expires in 24 hours.</p>
          <p style="color:#666;font-size:0.85em;">If you did not register, please ignore this email.</p>
        </div>
      `,
    })
  }

  async sendPasswordResetEmail(
    to: string,
    name: string,
    token: string
  ): Promise<void> {
    const resetUrl = `${env.FRONTEND_URL}/reset-password/${token}`

    await this.transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject: `Reset your ${env.APP_NAME} password`,
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #0ea5e9;">${env.APP_NAME} Password Reset</h2>
          <p>Hi ${name},</p>
          <p>We received a request to reset your password. Click the button below:</p>
          <a href="${resetUrl}"
             style="display:inline-block;padding:12px 24px;background:#0ea5e9;color:#fff;text-decoration:none;border-radius:6px;font-weight:600;">
            Reset Password
          </a>
          <p style="color:#666;font-size:0.9em;">This link expires in 1 hour.</p>
          <p style="color:#666;font-size:0.85em;">If you did not request this, please ignore this email.</p>
        </div>
      `,
    })
  }
}
