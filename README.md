# 💙 RELAX Physiotherapy Centre
### Dr. M.A. Rafiq & Dr. Shahid Ali, B.P.T.
### Bhongir, Bibi Nagar, Dist. Nalgonda

A complete, production-ready physiotherapy appointment booking system.

**Stack:** Node.js · Express · **Neon PostgreSQL + Prisma ORM** · Bootstrap 5 · JWT Auth

This is v2.0 of the project — migrated from MongoDB/Mongoose to **Neon PostgreSQL + Prisma**, restructured into separate `frontend/` and `backend/` folders, and refactored into a proper routes → controllers architecture.

---

## 📁 Project Structure

```
RELAX_Physio_Project/
│
├── frontend/                    ← Static website + admin dashboard (unchanged UI)
│   ├── index.html               ← Main website
│   ├── admin.html                ← Admin dashboard
│   ├── admin-login.html          ← Admin login page
│   ├── services.html
│   ├── css/
│   │   ├── style.css
│   │   ├── admin.css
│   │   └── patient.css
│   ├── js/
│   │   ├── main.js               ← Booking form + WhatsApp
│   │   ├── admin.js               ← Admin dashboard logic
│   │   ├── patients.js            ← Patient management (admin)
│   │   ├── patient.js             ← Public patient profile view
│   │   ├── analytics.js
│   │   └── i18n.js
│   └── images/
│       ├── uploads/               ← Admin-uploaded therapy/service images
│       └── ... (clinic, therapy & service images)
│
├── backend/                     ← REST API (Express + Prisma)
│   ├── server.js                  ← App entry point
│   ├── routes/                    ← Thin route definitions only
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   ├── patientRoutes.js
│   │   ├── settingsRoutes.js
│   │   └── whatsappRoutes.js
│   ├── controllers/                ← All business logic lives here
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   ├── patientController.js
│   │   ├── settingsController.js
│   │   └── whatsappController.js
│   ├── middleware/
│   │   ├── auth.js                 ← JWT requireAdminAPI / requireAdminPage
│   │   └── upload.js               ← Multer image-upload config
│   ├── lib/
│   │   └── prisma.js               ← Prisma Client singleton
│   ├── utils/
│   │   ├── mailer.js                ← Nodemailer (unchanged — DB-agnostic)
│   │   └── whatsapp.js              ← Twilio WhatsApp (unchanged — DB-agnostic)
│   ├── prisma/
│   │   ├── schema.prisma            ← PostgreSQL data model
│   │   └── seed.js                  ← Seeds Admin login + default Settings
│   ├── package.json
│   ├── .env                          ← Your local secrets (never commit)
│   └── .env.example                  ← Template for required env vars
│
└── README.md                     ← You are here
```

---

## ✅ What changed from v1.0

| Area | Before (v1.0) | Now (v2.0) |
|---|---|---|
| Database | MongoDB + Mongoose | **Neon PostgreSQL + Prisma ORM** |
| Folder layout | Flat (`models/`, `routes/`, `public/` at root) | Separated `frontend/` and `backend/` |
| Business logic | Inline in route files | Moved into `controllers/` |
| Admin auth | Hardcoded `ADMIN_EMAIL`/`ADMIN_PASSWORD` env vars + server-side session | `admins` DB table, **bcrypt**-hashed password, **JWT** issued on login (httpOnly cookie + Bearer token support) |
| Models | `Appointment`, `Patient`, `Notification`, `Alert`, `Settings` (Mongoose schemas) | Same five entities as **Prisma models**, plus `Admin` and `DoctorNote` (was an embedded array) |

### Dead code removed
A few files in the original zip referenced models that didn't exist anywhere in the project and weren't wired into the running app — they were leftovers from an earlier iteration:
- `utils/alertEngine.js` (required non-existent `DailyProgress` / `RecoveryPlan` models; never `require()`'d by `server.js` or any route)
- `seed-doctor.js` (required a non-existent `models/Doctor.js`; the app's real login doesn't use a Doctor model)
- Frontend calls to `/api/prescriptions/*` and `/api/whatsapp/exercise-reminder` had no matching backend route in the original zip either — these were already silently failing before the rewrite, so no behavior changed.

These were dropped rather than carried forward as dead weight. Everything that was actually working in v1.0 still works in v2.0.

---

## 🗄️ Prisma Schema Overview

```
Admin            – Login account (bcrypt hash). Replaces env-var admin login.
Patient          – Personal + medical info, recovery tracking fields, profileToken
  └─ has many     → Appointment
  └─ has many     → DoctorNote   (was an embedded array in Mongo)
  └─ has many     → Alert
Appointment      – Booking record
  └─ belongs to   → Patient (nullable — booking still works if patient link fails)
  └─ has many     → Notification
Notification     – Linked to an Appointment (per requirement) + free-form userId
Alert            – Linked to a Patient
Settings         – Singleton config row (clinic info, fees, doctors/therapies/
                    services lists, weekly availability — stored as JSON columns
                    since their shape is admin-editable, not relationally queried)
```

Full field-level detail is in [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma).

---

## 🔁 Mongoose → Prisma query mapping

| Mongoose | Prisma |
|---|---|
| `Appointment.find(query)` | `prisma.appointment.findMany({ where })` |
| `Appointment.findOne(query)` | `prisma.appointment.findFirst({ where })` |
| `Appointment.findById(id)` | `prisma.appointment.findUnique({ where: { id } })` |
| `Appointment.create(data)` / `new Appointment(data).save()` | `prisma.appointment.create({ data })` |
| `Appointment.findByIdAndUpdate(id, data)` | `prisma.appointment.update({ where: { id }, data })` |
| `Appointment.findByIdAndDelete(id)` | `prisma.appointment.delete({ where: { id } })` |
| `Appointment.countDocuments(query)` | `prisma.appointment.count({ where })` |
| `.populate('appointmentIds')` | `include: { appointments: true }` |
| Mongo `$regex` search | Prisma `{ contains: term, mode: 'insensitive' }` |
| Embedded sub-document (`doctorNotes[]`) | Separate `DoctorNote` model + `@relation` |

---

## 🚀 How to run the **backend**

```bash
cd backend
npm install
```

### 1. Configure environment variables
Copy the template and fill in your real values:
```bash
cp .env.example .env
```
See [Environment Variables](#-environment-variables-reference) below for what each one does.

### 2. Create your Neon PostgreSQL database
1. Go to https://neon.tech → sign up free → **Create a project**.
2. Open your project → **Connection Details**.
3. Copy the **pooled** connection string into `DATABASE_URL` in `.env`.
4. Copy the **direct/unpooled** connection string into `DIRECT_URL` in `.env`.
   (Neon shows both — the direct one is needed for `prisma migrate`, the pooled one is used by the running app.)

### 3. Run the migration
This creates all tables (`admins`, `patients`, `appointments`, `notifications`, `alerts`, `settings`, `doctor_notes`) in your Neon database:
```bash
npx prisma migrate dev --name init
npx prisma generate
```

### 4. Seed the Admin login + default Settings
```bash
npm run prisma:seed
```
This creates the Admin row using `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your `.env` (bcrypt-hashed), and a default `Settings` row so the public site has data immediately.

### 5. Start the server
```bash
npm run dev      # development, auto-restarts on file changes
# or
npm start        # production
```

You should see:
```
✅  Neon PostgreSQL connected (via Prisma)
🏥  RELAX Physiotherapy Centre
🌐  Website      →  http://localhost:3000
🔧  Admin        →  http://localhost:3000/admin
🔑  Login        →  http://localhost:3000/admin-login
```

> The backend serves the `frontend/` folder as static files and handles the SPA fallback, so visiting `http://localhost:3000` shows the website with no separate frontend server needed for local dev.

---

## 🌐 How to run the **frontend** (standalone, optional)

The frontend is plain HTML/CSS/JS with no build step. For local development you can either:

**Option A — let the backend serve it (recommended):** just run the backend (see above) and open `http://localhost:3000`. No separate step needed.

**Option B — serve it independently** (e.g. while iterating on styles only, pointed at a deployed API):
```bash
cd frontend
npx serve .
# or: python3 -m http.server 5500
```
If you serve the frontend from a different origin than the backend, set `CORS_ORIGIN` in `backend/.env` to that frontend URL, and update API calls in `frontend/js/*.js` to use the full backend URL instead of relative `/api/...` paths.

---

## 🔑 Environment Variables Reference

All variables live in `backend/.env` (see `backend/.env.example` for the template):

| Variable | Required | Description |
|---|---|---|
| `PORT` | No (default `3000`) | Port the Express server listens on |
| `NODE_ENV` | No | `development` or `production` — affects cookie `secure` flag and Prisma logging |
| `DATABASE_URL` | **Yes** | Neon **pooled** Postgres connection string, used by the running app |
| `DIRECT_URL` | **Yes** | Neon **direct/unpooled** connection string, used by `prisma migrate` |
| `JWT_SECRET` | **Yes** | Long random string used to sign admin login tokens |
| `ADMIN_EMAIL` | Yes (for seeding) | Email for the first Admin account created by `npm run prisma:seed` |
| `ADMIN_PASSWORD` | Yes (for seeding) | Plaintext password for the first Admin account (hashed before storing — never stored in plaintext) |
| `CORS_ORIGIN` | No (default `*`) | Set to your frontend's deployed URL in production |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_SECURE`, `EMAIL_USER`, `EMAIL_PASS` | Yes (for email) | SMTP settings for appointment/rejection emails (Gmail App Password recommended) |
| `CLINIC_EMAIL` | No | Where new-booking notification emails are sent (defaults to `marafiq907@gmail.com`) |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` | No | Twilio WhatsApp credentials — app runs fine without these, WhatsApp sends just no-op with a console log |
| `PUBLIC_URL` | No | Used in the "reschedule" link inside rejection emails |

---

## 🗃️ Database Migration Commands (quick reference)

```bash
# Create a new migration after changing schema.prisma
npx prisma migrate dev --name your_change_description

# Apply existing migrations in production (no new migration created)
npx prisma migrate deploy

# Regenerate the Prisma Client after a schema change
npx prisma generate

# Open Prisma Studio (visual DB browser) on http://localhost:5555
npx prisma studio

# Re-run the seed script
npm run prisma:seed
```

---

## ☁️ Deploying to production (Render + Vercel + Neon)

### Backend → Render
1. Push this repo to GitHub.
2. Render dashboard → **New → Web Service** → connect the repo.
3. **Root Directory:** `backend`
4. **Build Command:** `npm install && npx prisma generate`
5. **Start Command:** `npm start`
6. Add all variables from the [Environment Variables Reference](#-environment-variables-reference) above in Render's **Environment** tab — use your real Neon `DATABASE_URL` / `DIRECT_URL`.
7. After the first deploy, open the Render **Shell** tab and run once:
   ```bash
   npx prisma migrate deploy
   npm run prisma:seed
   ```
8. Set `CORS_ORIGIN` to your frontend's deployed URL.

> **Note on uploaded images:** Render's filesystem is ephemeral on redeploy. The `/api/settings/upload` endpoint currently writes to `frontend/images/uploads/` on disk, which works fine for local dev but **will not persist uploads across Render redeploys**. For production, point multer's storage (in `backend/middleware/upload.js`) at an object store (e.g. Cloudinary, AWS S3, or Render Disks) before relying on this in production.

### Frontend → Vercel (or any static host)
1. Vercel dashboard → **New Project** → import the repo.
2. **Root Directory:** `frontend`
3. **Framework Preset:** Other (no build step needed)
4. Since `frontend/js/*.js` calls relative paths like `/api/appointments`, either:
   - Add a `vercel.json` rewrite that proxies `/api/*` to your Render backend URL, **or**
   - Update the fetch URLs in `frontend/js/*.js` to point at your full Render backend URL.
5. Deploy.

### Neon PostgreSQL
Already covered in [How to run the backend](#-how-to-run-the-backend) above — just make sure your Neon project's **IP allow list** (if enabled) permits Render's outbound IPs, or leave it open (Neon defaults to allowing all IPs unless you've restricted it).

---

## 📡 API Reference

| Method | URL | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/admin/login` | Public | Admin login → sets JWT cookie + returns token |
| POST | `/api/admin/logout` | Public | Clears JWT cookie |
| GET | `/api/admin/check` | Admin | Verify current session is authenticated |
| GET | `/api/appointments` | Admin | List appointments (`?status=`, `?date=`, `?search=`, `?page=`, `?limit=`) |
| POST | `/api/appointments` | Public | Book a new appointment |
| GET | `/api/appointments/:id` | Admin | Get one appointment |
| PATCH | `/api/appointments/:id/status` | Admin | Update status (auto-sends email/WhatsApp) |
| DELETE | `/api/appointments/:id` | Admin | Delete appointment |
| GET | `/api/patients` | Admin | List patients (`?search=`, `?page=`, `?limit=`) |
| GET | `/api/patients/token/:token` | Public | Patient self-view via shareable token |
| GET | `/api/patients/stats/summary` | Admin | Patient analytics summary |
| GET | `/api/patients/:id` | Admin | Get one patient |
| POST | `/api/patients` | Admin | Create patient |
| PUT | `/api/patients/:id` | Admin | Update patient |
| PATCH | `/api/patients/:id/recovery` | Admin | Update recovery tracking |
| POST | `/api/patients/:id/notes` | Admin | Add a doctor note |
| POST | `/api/patients/:id/link-appointment` | Admin | Link an appointment to a patient |
| DELETE | `/api/patients/:id` | Admin | Soft-delete patient |
| GET | `/api/settings` | Public | Fetch clinic settings |
| POST | `/api/settings/upload` | Admin | Upload a therapy/service image |
| PUT | `/api/settings` | Admin | Update clinic settings |
| POST | `/api/whatsapp/appointment-confirm` | Admin | Send WhatsApp confirmation |
| POST | `/api/whatsapp/reminder` | Admin | Send WhatsApp reminder |
| POST | `/api/whatsapp/custom` | Admin | Send a custom WhatsApp message |

---

## 📞 Clinic Details

| | |
|---|---|
| **Doctors** | Dr. M.A. Rafiq, B.P.T. & Dr. Shahid Ali, B.P.T. |
| **Phone 1** | 9032116391 |
| **Phone 2** | 9966056768 |
| **Address** | APHB Colony, Bhuvanagiri, Telangana 508116 |
| **Hours** | Mon–Sat: 9:00 AM – 7:00 PM |

---

*Built with Node.js · Express · Neon PostgreSQL · Prisma · Bootstrap 5*
