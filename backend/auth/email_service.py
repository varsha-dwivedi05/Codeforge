import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from config import get_settings

settings = get_settings()


class EmailService:
    @staticmethod
    def send_otp_email(email: str, otp: str, purpose: str, user_name: str = "there") -> bool:
        if not settings.SMTP_EMAIL or not settings.SMTP_PASSWORD:
            print(f"\n[DEV MODE] OTP for {email}: {otp}\n")
            return True

        try:
            msg = MIMEMultipart()
            msg["Subject"] = f"CodeForge - Your {purpose.capitalize()} Verification Code"
            msg["From"] = f"CodeForge <{settings.SMTP_EMAIL}>"
            msg["To"] = email

            html = f"""
            <div style="margin:0;padding:32px 16px;background:#f6f4fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;">
                <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e0d8f0;border-radius:16px;padding:32px;box-shadow:0 12px 30px -12px rgba(68,42,138,0.14);">
                    <div style="margin-bottom:20px;">
                        <span style="display:inline-block;font-size:20px;font-weight:800;letter-spacing:-0.02em;color:#1b1730;">
                            Code<span style="color:#6f48d6;">Forge</span>
                        </span>
                    </div>
                    <p style="color:#1b1730;font-size:15px;font-weight:600;margin:0 0 8px 0;">Hi {user_name},</p>
                    <p style="color:#585070;font-size:14px;line-height:1.5;margin:0 0 24px 0;">
                        Use the verification code below to complete your {purpose} request:
                    </p>
                    <div style="background:#f1edf8;border:1px solid #e0d8f0;border-radius:12px;padding:22px;text-align:center;margin-bottom:24px;">
                        <span style="font-size:34px;font-weight:800;letter-spacing:10px;color:#6f48d6;font-family:'SFMono-Regular',Consolas,monospace;">{otp}</span>
                    </div>
                    <p style="color:#766e90;font-size:12px;line-height:1.5;margin:0 0 6px 0;">
                        This code expires in 5 minutes.
                    </p>
                    <p style="color:#766e90;font-size:12px;line-height:1.5;margin:0;">
                        If you didn't request this email, you can safely ignore it.
                    </p>
                </div>
            </div>
            """

            msg.attach(MIMEText(html, "html"))

            with smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT) as server:
                server.login(settings.SMTP_EMAIL, settings.SMTP_PASSWORD)
                server.sendmail(settings.SMTP_EMAIL, email, msg.as_string())
            return True
        except Exception as e:
            print(f"Email error: {e}")
            if settings.DEBUG:
                print(f"\n[DEV MODE] OTP for {email}: {otp}\n")
            return False


email_service = EmailService()
