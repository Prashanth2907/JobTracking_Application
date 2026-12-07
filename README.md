# JobTrack — Full-Stack Job Portal Platform

JobTrack is a production-quality full-stack job portal and application tracking platform built with **React (JavaScript)**, **Tailwind CSS**, **Spring Boot 3**, **Spring Security + JWT**, **Spring Data JPA**, and **MySQL 8**.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19 (JavaScript), Vite, React Router DOM, Axios, Tailwind CSS, Lucide React, Recharts, Context API |
| **Backend** | Java 17 target, Spring Boot 3.4.5, Spring Web, Spring Data JPA / Hibernate, Spring Security, Bean Validation, JJWT (`0.12.6`) |
| **Database** | MySQL 8 Community Server (`jobtrack_db`, 12 normalized tables with constraints & indexes) |
| **Testing & API** | JUnit 5, Spring MockMvc, Postman Collection ([postman_collection.json](./postman_collection.json)) |

---

## Project Architecture

```text
JobTrack/
├── frontend/                  # React + Vite + Tailwind CSS SPA
│   ├── src/
│   │   ├── components/        # JobCard, NotificationBell, StatusBadge, Skeletons, ConfirmDialog, ProtectedRoute
│   │   ├── context/           # AuthContext, ThemeContext (Light/Dark), ToastContext
│   │   ├── hooks/             # useDebounce
│   │   ├── layouts/           # PublicLayout, DashboardLayout
│   │   ├── pages/             # Landing, Login, Register, Jobs, JobDetail, Candidate/*, Recruiter/*
│   │   ├── services/          # Axios instance + modular REST service clients
│   │   └── utils/             # Formatters, status badge metadata, asset URL resolver
│   ├── vercel.json            # SPA fallback rewrites
│   └── .env.example
├── backend/                   # Spring Boot 3 REST API
│   ├── src/main/java/com/jobtrack/
│   │   ├── config/            # SecurityConfig, WebMvcConfig, DataSeeder (non-prod only)
│   │   ├── controller/        # Auth, Public, Job, Application, SavedJob, Profile, Notification, Dashboard
│   │   ├── dto/               # Java 17 records for requests & responses
│   │   ├── entity/            # 12 normalized JPA entities + BaseAuditEntity
│   │   ├── enums/             # Role, WorkMode, EmploymentType, ExperienceLevel, ApplicationStatus, etc.
│   │   ├── exception/         # GlobalExceptionHandler + custom exceptions
│   │   ├── repository/        # JPA repositories + JpaSpecificationExecutor
│   │   ├── security/          # JwtService, JwtAuthenticationFilter, UserPrincipal
│   │   └── service/           # Business logic, PDF/image validation, notifications
│   ├── src/main/resources/
│   │   ├── application.properties
│   │   └── application-prod.properties
│   ├── Dockerfile
│   └── .env.example
├── postman_collection.json
├── render.yaml
├── start-mysql.ps1
└── README.md
```

---

## Database Schema (12 MySQL 8 Tables)

1. `users` — accounts with unique email, BCrypt password hash, `CANDIDATE` / `RECRUITER` / `ADMIN` role, `enabled`, `is_blocked`, and `is_demo` flags
2. `candidate_profiles` — headline, summary, links, profile photo, resume metadata
3. `recruiter_profiles` — company details, industry, website, logo, location
4. `skills` — normalized skill catalog (`name` unique)
5. `candidate_skills` — candidate-to-skill mapping with proficiency & unique constraint
6. `education` — candidate academic history
7. `experience` — candidate work history
8. `jobs` — indexed job listings with salary range, work mode, employment type, experience level, deadline, `is_active`, `approval_status` (`PENDING`, `APPROVED`, `REJECTED`), and `moderation_notes`
9. `applications` — job applications with unique `(job_id, candidate_id)` constraint, status enum, cover letter, resume snapshot, internal notes
10. `saved_jobs` — bookmarked jobs with unique `(candidate_id, job_id)` constraint
11. `interviews` — scheduled interviews linked to applications
12. `notifications` — persistent user alerts with read/unread state

---

## Local Setup Instructions

### 1. MySQL 8 Local Database
Ensure MySQL 8 Community Server is running on `localhost:3306` (on this machine you can run `./start-mysql.ps1` if not already running).
Create the database and user if setting up on a fresh machine:
```sql
CREATE DATABASE IF NOT EXISTS jobtrack_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'jobtrack_user'@'localhost' IDENTIFIED BY '<YOUR_DB_PASSWORD>';
GRANT ALL PRIVILEGES ON jobtrack_db.* TO 'jobtrack_user'@'localhost';
FLUSH PRIVILEGES;
```

### 2. Backend Environment & Run
Copy `backend/.env.example` to `backend/.env` (or export environment variables):
- `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
- `JWT_SECRET` (random 32+ char string)
- **Admin Initialization (optional, safe if omitted):** `ADMIN_EMAIL`, `ADMIN_PASSWORD`
- **Demo Accounts (optional, isolated with `is_demo=true`):** `DEMO_ENABLED=true`, `DEMO_CANDIDATE_EMAIL`, `DEMO_CANDIDATE_PASSWORD`, `DEMO_RECRUITER_EMAIL`, `DEMO_RECRUITER_PASSWORD`, `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD`
- **Dev Bulk Seeder (non-prod only):** `APP_SEED_ENABLED=true`, `APP_DEMO_CANDIDATE_PASSWORD`, `APP_DEMO_RECRUITER_PASSWORD`

Run the backend:
```powershell
cd D:\JobTrack\backend
mvn spring-boot:run
```
Backend runs on `http://localhost:8080`.

### 3. Frontend Environment & Run
```powershell
cd D:\JobTrack\frontend
cp .env.example .env
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

### Development Demo Accounts (when `APP_SEED_ENABLED=true`)
- **Candidate:** `candidate@jobtrack.dev` / value of `APP_DEMO_CANDIDATE_PASSWORD`
- **Recruiter (Aether Cloud Systems):** `recruiter@jobtrack.dev` / value of `APP_DEMO_RECRUITER_PASSWORD`
- Additional seeded recruiters: `talent@finpulse.dev`, `hiring@novadata.dev`, `careers@vervehealth.dev`

---

## Key REST API Endpoints

- **Auth:** `POST /api/auth/register` (Candidate/Recruiter only), `POST /api/auth/login`, `POST /api/auth/demo-login`, `GET /api/auth/demo-status`, `GET /api/auth/me`, `POST /api/auth/logout`
- **Admin (`ROLE_ADMIN` only):** `GET /api/admin/dashboard`, `GET /api/admin/users`, `GET /api/admin/users/{id}`, `PATCH /api/admin/users/{id}/status`, `GET /api/admin/jobs`, `PATCH /api/admin/jobs/{id}/moderation`, `PATCH /api/admin/jobs/{id}/status`, `DELETE /api/admin/jobs/{id}`, `GET /api/admin/applications`
- **Public:** `GET /api/public/landing`, `GET /api/health`
- **Jobs:** `GET /api/jobs` (search, filter, sort, paginate), `GET /api/jobs/{id}`, `GET /api/jobs/my`, `POST /api/jobs`, `PUT /api/jobs/{id}`, `PATCH /api/jobs/{id}/status`, `DELETE /api/jobs/{id}`
- **Applications & Interviews:** `POST /api/applications` (multipart PDF), `GET /api/applications/my`, `GET /api/jobs/{jobId}/applications`, `GET /api/applications/recruiter`, `PATCH /api/applications/{id}/status`, `PATCH /api/applications/{id}/notes`, `GET /api/applications/{id}/resume`, `POST /api/applications/{applicationId}/interviews`, `GET /api/interviews/my`, `PATCH /api/interviews/{interviewId}/status`
- **Saved Jobs:** `POST /api/saved-jobs/{jobId}`, `DELETE /api/saved-jobs/{jobId}`, `GET /api/saved-jobs`
- **Profiles:** `GET /api/profile`, `PUT /api/profile`, `PUT /api/profile/recruiter`, `POST /api/profile/resume`, `GET /api/profile/resume/download`, `POST /api/profile/photo`, `GET /api/profile/candidate/{candidateId}`
- **Notifications & Dashboards:** `GET /api/notifications`, `GET /api/notifications/unread-count`, `PATCH /api/notifications/{id}/read`, `PATCH /api/notifications/read-all`, `GET /api/dashboard/candidate`, `GET /api/dashboard/recruiter`

---

## Running Automated Tests

```powershell
cd D:\JobTrack\backend
mvn test
```

```powershell
cd D:\JobTrack\frontend
npm run build
```

---

## Deployment Guide

### Frontend (Vercel)
1. Import `JobTrack/frontend` as the root directory in Vercel.
2. Build Command: `npm run build`, Output Directory: `dist`.
3. Set `VITE_API_BASE_URL` to your deployed backend URL (e.g., `https://jobtrack-api.onrender.com/api`).
4. [frontend/vercel.json](./frontend/vercel.json) provides SPA fallback routing for React Router.

### Backend (Render + TiDB Cloud Starter)
1. Use the included [render.yaml](./render.yaml) and [backend/Dockerfile](./backend/Dockerfile) with `SPRING_PROFILES_ACTIVE=prod`.
2. Configure `DB_URL` (TiDB Cloud Starter JDBC URL), `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, and `CORS_ALLOWED_ORIGINS` (your Vercel URL) in Render environment variables.
3. Add Administrator and Demo Account environment variables in Render (`ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_ENABLED=true`, `DEMO_CANDIDATE_EMAIL`, `DEMO_CANDIDATE_PASSWORD`, `DEMO_RECRUITER_EMAIL`, `DEMO_RECRUITER_PASSWORD`, `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD`).
4. Dev sample seeding (`app.seed.enabled`) stays disabled in `application-prod.properties`, while `AccountInitializer` safely creates the primary Admin and isolated Demo accounts if their env vars are configured and skips duplicates automatically.
