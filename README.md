# 🎯 AI Resume Analyzer & Job Matcher

An AI-powered full-stack web application designed to analyze resumes against job descriptions, provide actionable ATS feedback, calculate match scores, and highlight skill gaps using the Google Gemini API.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | React.js (Vite), Tailwind CSS, Lucide Icons |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB Atlas, Mongoose *(Upcoming)* |
| **Authentication** | JWT, bcrypt *(Upcoming)* |
| **AI Integration** | Google Gemini API *(Upcoming)* |
| **Document Processing** | PDF Parsing Library *(Upcoming)* |

---

## 📁 Repository Structure

```text
AI-resume Analyzer/
├── backend/            # Express.js REST API
│   ├── src/
│   │   ├── controllers/  # Route controller logic
│   │   ├── routes/       # Express route declarations
│   │   ├── middlewares/  # Error handlers & custom middlewares
│   │   └── app.js        # Express application setup
│   ├── server.js         # HTTP server entry point
│   ├── .env.example      # Backend environment variables template
│   └── package.json
├── frontend/           # React + Vite application
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── App.jsx       # Root page component
│   │   ├── main.jsx      # React entry point
│   │   └── index.css     # Tailwind CSS styles
│   ├── .env.example      # Frontend environment variables template
│   ├── vite.config.js    # Vite configuration & API proxy
│   └── package.json
├── .gitignore          # Git exclusion rules
└── README.md           # Master documentation
```

---

## 📋 Development Progress Checklist

- [x] **Task 1: Basic Project Skeleton & Configuration**
  - [x] Create separate `frontend` and `backend` directories.
  - [x] Configure Node.js, Express, and CORS.
  - [x] Set up MVC folder architecture.
  - [x] Create `/api/health` verification endpoint.
  - [x] Configure React + Vite with Tailwind CSS.
  - [x] Implement frontend-to-backend connectivity status check.
  - [x] Verify both services run and communicate.
- [x] **Task 2: Database Setup (MongoDB Atlas & Mongoose)**
  - [x] Install and configure Mongoose ODM.
  - [x] Set up database connection module (`src/config/db.js`) with event listeners.
  - [x] Configure environment variables for MongoDB connection string (`MONGODB_URI`).
  - [x] Create core data models: `User`, `Resume`, `Job`, and `Analysis`.
  - [x] Integrate database health status into `/api/health` and frontend dashboard.
- [x] **Task 3: User Authentication (JWT & bcrypt)**
  - [x] Install `jsonwebtoken` and `bcryptjs`.
  - [x] Implement password hashing pre-save hook and `comparePassword` in `User` model.
  - [x] Build JWT signing and verification utilities (`src/utils/jwt.js`).
  - [x] Create protected route middleware (`protectRoute`) with Bearer token validation.
  - [x] Create Auth controller (`register`, `login`, `getMe`) and router (`/api/auth`).
  - [x] Add interactive Sign In / Register UI component in frontend (`AuthSection.jsx`).
  - [x] Add automated test suite verifying auth flows and token protection.
- [x] **Task 4: Resume Upload & PDF Parsing**
  - [x] Install and configure `multer` and `pdf-parse`.
  - [x] Create file upload middleware with 5MB limit and PDF mime/extension verification.
  - [x] Build resume parsing service (`src/services/resumeParser.service.js`) extracting text, pages, words, contact details, and technical skill catalog matches.
  - [x] Implement Resume controller (`uploadResume`, `getUserResumes`, `getResumeById`, `deleteResume`) and routes (`/api/resumes`).
  - [x] Add interactive frontend upload drag-and-drop component (`ResumeUpload.jsx`) with live skill tags and text preview.
  - [x] Add automated test suite verifying PDF extraction and upload endpoints.
- [x] **Task 5: Job Description Management**
  - [x] Implement Job controller (`createJob`, `getJobs`, `getJobById`, `updateJob`, `deleteJob`) and routes (`/api/jobs`).
  - [x] Auto-detect and tokenize required technical skills from pasted job descriptions.
  - [x] Build interactive frontend Job Manager (`JobManager.jsx`) with 1-click sample templates and active target selector.
  - [x] Add automated test suite verifying Job CRUD endpoints and skill detection.
- [x] **Task 6: AI Integration (Gemini API for Resume Analysis & Match Scoring)**
  - [x] Install and configure official Google Gen AI SDK (`@google/genai`).
  - [x] Implement Gemini ATS analyzer (`src/services/gemini.service.js`) with structured prompt output and algorithmic fallback.
  - [x] Build Analysis controller (`runAnalysis`, `getUserAnalyses`, `getAnalysisById`) and routes (`/api/analysis`).
  - [x] Create sliding dashboard sidebar navigation (`Sidebar.jsx`) with quick access to Analysis, Jobs/Internships, CV Templates, and Profile.
  - [x] Create live interactive Analysis Dashboard (`AnalysisDashboard.jsx`) showing Match Score, ATS Pass Rate, Skill Gaps, and recommendations.
  - [x] Add automated test suite verifying Gemini integration, schema validation, and analysis endpoints.
- [x] **Task 7: Dashboard & Analytics UI**
  - [x] Implement aggregated metrics endpoint (`/api/analysis/stats`) calculating average ATS score, match fit, and skill gap frequency.
  - [x] Enhance Gemini ATS results with prominent Overall ATS Score gauge, grade badges, and sub-metric breakdown.
  - [x] Create comprehensive Analytics Dashboard (`AnalyticsDashboard.jsx`) with visual skill distribution and audit history.
  - [x] Add 1-click ATS Audit Report download/export in markdown format.
  - [x] Integrate Analytics view into the sliding sidebar and desktop navigation.
- [x] **Task 8: End-to-End Integration & Final Polish**
  - [x] Implement dedicated candidate Profile management page (`UserProfile.jsx`) with personal info, educational credentials, social links, and master resume upload.
  - [x] Add profile update backend route (`PUT /api/auth/profile`) and model schema expansion.
  - [x] Verify end-to-end user flows: Authentication -> Resume Upload -> Job Management -> Gemini AI Analysis -> Analytics -> Profile -> Report Export.
  - [x] Complete comprehensive automated test suite (60 tests passed) and production build verification.

---

## 🚀 Running the Project Locally

### 1. Backend Setup
```bash
cd backend
npm install
npm run dev
# Server will run at http://localhost:5000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
# Client will run at http://localhost:5173
```
