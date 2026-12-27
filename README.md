# i-Computer Backend

Express/Mongoose API for i-Computer.

## Requirements

- Node.js 18 or newer
- MongoDB
- Gmail/application credentials for OTP/status email features

## Setup

```powershell
cd i-computer-backend
npm install
```

Create `.env`:

```text
MONGODB_URL=mongodb://127.0.0.1:27017/i-computer
JWT_SECRET=replace-with-a-long-random-secret
APP_EMAIL=your-email@example.com
APP_PASSWORD=your-email-app-password
```

For Render, use Resend's HTTP API because outbound SMTP may time out. Set these
environment variables in Render (use a verified sender address/domain in Resend):

```text
RESEND_API_KEY=re_...
EMAIL_FROM=Your Store <verified@your-domain.com>
```

The backend uses the HTTP API whenever `RESEND_API_KEY` is set. Local Gmail SMTP
remains available as a fallback. Gmail defaults to `smtp.gmail.com:587` with STARTTLS.
To try Gmail SMTPS on port 465 instead, set:

```text
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
```

If Gmail SMTP reports a connection timeout on Render, configure the Resend variables above.

Start with:

```powershell
npm start
```

The API listens on Render's `PORT` environment variable (or port `3000` locally) and is mounted under `/api`.

For Render, set `MONGODB_URL`, `JWT_SECRET`, `RESEND_API_KEY`, and `EMAIL_FROM` in the service environment variables. The frontend's `VITE_API_URL` must point to the deployed backend, for example `https://your-service.onrender.com/api`.

## Main routes

- `/api/users` - registration, login, profile and account changes
- `/api/products` - product management
- `/api/orders` - order management
- `/api/feedback` - feedback management

Protected routes require `Authorization: Bearer <access-token>`.

## Validation

Server-side validation is authoritative and applies even if a client bypasses frontend checks:

- Users: required fields, normalized valid email, 7-15 digit telephone, strong passwords, OTP format and authorization checks.
- Products: required name/description/category, non-negative finite price, 0-100 discount and at least one image.
- Orders: non-empty items, valid product/name/price, positive whole-number quantities and allowed statuses.
- Feedback: authenticated ownership/admin rules, integer 1-5 rating and 1-1000 character description.
- Mongoose schemas also enforce many data constraints; controller validation returns user-facing `400` responses before database writes.

Never commit `.env` or real mail credentials.
