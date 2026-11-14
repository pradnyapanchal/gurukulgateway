"""Settings used by the panel modules (mail, ImageKit, rate limits). Read from the same .env as the rest of the project."""
import os

env = os.environ.get
IS_PROD = (env('APP_ENV') or env('NODE_ENV') or 'development') == 'production'
JWT_ACCESS_SECRET = env('JWT_ACCESS_SECRET') or 'dev-only-access-secret-change-me-0123456789'
FRONTEND_URL = env('FRONTEND_URL', 'https://gurukulgateway-bay.vercel.app')
ADMIN_NOTIFY_EMAIL = env('ADMIN_NOTIFY_EMAIL')
IMAGEKIT_PRIVATE_KEY = env('IMAGEKIT_PRIVATE_KEY')
IMAGEKIT_URL_ENDPOINT = env('IMAGEKIT_URL_ENDPOINT')
MAIL = {k: env(k) for k in ['MAIL_WEBHOOK_URL', 'MAIL_WEBHOOK_TOKEN', 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM', 'MAIL_REPLY_TO',
                            'BREVO_API_KEY', 'RESEND_API_KEY', 'EMAILJS_SERVICE_ID', 'EMAILJS_TEMPLATE_ID', 'EMAILJS_PUBLIC_KEY', 'EMAILJS_PRIVATE_KEY']}
MAIL['SMTP_PORT'] = int(env('SMTP_PORT') or 587)
PUBLIC_API_URL = env('PUBLIC_API_URL', 'http://localhost:8000')  # absolute base of this API, used in image links stored in the database
