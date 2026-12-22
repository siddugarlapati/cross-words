# AutoCross-Edu 🎓
> **AI-Powered Educational Crossword Assessment Engine for Anurag University**

AutoCross-Edu transforms syllabus topics, lecture notes, and course PDF documents into interactive, curriculum-aligned educational crossword puzzles in seconds. Built for high student engagement, dynamic anti-cheat assessment generation, automated scoring, and comprehensive faculty analytics.

---

## 🌟 Key Features

### 🎓 Faculty Assessment Creator
- **AI Word & Clue Extraction**: Powered by Google Gemini AI (`gemini-flash-latest`) to generate technical terms and academic definitions directly from syllabus text or uploaded PDF/DOCX files.
- **Academic Year & Section Support**: Configure target Academic Year (*1st Year - 4th Year, PG*) and Class Section (*Section A, CSE-1, etc.*).
- **Scheduled Releases & Deadlines**: Set future assessment start times and submission deadlines.
- **Live Grid Preview & Auto-Arrange**: Dynamic crossword layout generator (`layoutGenerator.ts`) with visual grid preview and collision detection.

### 🎲 Per-Student Dynamic Grid & Question Randomization
- **Roll Number Seeded Layout**: Every student attempting an assessment receives a unique question order and custom crossword grid generated deterministically from their roll number seed.
- **Anti-Cheat Safeguards**: Prevents side-by-side answer copying while ensuring every student is tested on curriculum concepts.
- **Integrity Alerts**: Tab-switch and window-blur detection auto-records integrity warnings for faculty review.

### 📊 Faculty & Student Analytics Dashboard
- **Section & Year Filtering**: Filter class submission results by section or academic year.
- **Class Performance Distribution**: High Mastery (80-100%), Average (50-79%), and Needs Revision (<50%) breakdown.
- **Concept Analytics**: Item-by-item question success rates sorted by difficulty.
- **Student Performance Feedback**: Automated instructor feedback with one-click re-attempt permissions and CSV/Print export options.
- **Student Dashboard**: Optional student accounts (`/student-dashboard`) to track test history, scores, and accuracy percentages.

### 🛡️ SuperAdmin Oversight Panel (`/admin`)
- **System Metrics & Infographics**: Total faculty, student accounts, assessments, and submission infographics.
- **Public Registration Control**: Master toggle to hide or reveal the public Sign Up page across navigation and routes (`/#/signup`).
- **Direct Account Creation**: Create faculty or student accounts directly from the SuperAdmin dashboard.

---

## 🎨 Design Theme

Built with the official **Anurag University** light brand palette:
- **Primary Color**: Anurag Crimson Red (`#b01c1e`)
- **Secondary Color**: Deep Navy Blue (`#002147`)
- **Accent Color**: Academic Teal (`#0d9488`)
- **Background**: Clean White (`#ffffff`) and Soft Slate (`#f8f9fc`)

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js `v20+`
- npm `v10+`
- Docker (optional for containerized deployment)

### 2. Environment Setup
Create a `.env` file in the root directory:
```env
VITE_SUPABASE_URL=https://wdtoqtuphothvfixeguo.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GEMINI_API_KEY=your_gemini_api_key
RESEND_API_KEY=your_server_only_resend_api_key
```

### 3. Local Development
```bash
# Install dependencies
npm install

# Run Vite dev server
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 🐳 Docker Production Build

Build and run the containerized production image with Nginx:

```bash
# Build Docker image
docker build -t autocross-edu:latest .

# Run Docker container on port 8080
docker run -d -p 8080:80 --name autocross-app autocross-edu:latest
```

---

## 🗄️ Database Schema

Database table setup for Supabase (`public` schema):
- `profiles`: User account details (`id`, `full_name`, `role`).
- `assessments`: Assessment metadata, deadlines, class sections, faculty info.
- `questions`: Crossword terms, clues, directions, grid row/col coordinates.
- `responses`: Student submissions, scores, total questions, time taken, answers JSON.

---

## 🛡️ License

Copyright © 2026 AutoCross-Edu • Anurag University Educational Platform. All rights reserved.


## Faculty receipt security and rollout

The browser no longer holds an email provider credential or sends notifications directly. Guest submissions do not send mail. A verified, institution-domain faculty account may request a minimal receipt only for a response under its own assessment; the server resolves the recipient through the caller's Supabase session and requires an explicit institution-domain recipient allowlist. No scores or personal report contents are included, because guest-submitted scores and addresses are not yet authoritative. Duplicate provider requests use a receipt-specific idempotency key.

Configure runtime RESEND_API_KEY and RESEND_FROM_EMAIL; set RECEIPT_FACULTY_DOMAINS and RECEIPT_STUDENT_DOMAINS to institution-approved comma-separated domains. Set ASSESSMENT_RECEIPTS_ENABLED=true only after staging verification. Do not pass email credentials to Vite or as Docker build args. If an actual key was used in a previous client build, rotate it in the provider and review usage logs with the institution administrator.

**Still required before a public production deployment:** review database role mutation permissions (users can currently update their own profile role), restrict assessment/question exposure without breaking the guest workflow, move grading to an authoritative server-side process, and add a durable notification rate limit and audit trail. Use synthetic accounts and data on staging; do not apply schema changes to the deployed university instance without the owner's permission.
