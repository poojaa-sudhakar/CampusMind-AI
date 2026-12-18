# CampusMind AI

**An AI-based student academic performance monitoring and prediction web application.**

CampusMind AI provides a web interface for managing student academic records, viewing performance analytics, and predicting a student's performance category using a Random Forest classification model.

## Features

- Student record management with SQLite storage.
- Academic performance prediction with three categories: **Low**, **Average**, and **High**.
- Dashboard and analytics visualizations.
- CSV export for student records/reports.
- Study planner interface.
- React frontend connected to a Python Flask backend through HTTP APIs.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Python, Flask, Flask-CORS |
| Database | SQLite |
| Machine learning | Scikit-learn, Random Forest Classifier |
| Model exchange | JSON model file |

## Dataset and Model

The project uses a cleaned academic-performance dataset containing **1,193 student records**. The model uses these five input features:

1. Attendance
2. Daily study hours
3. Study sessions per day
4. Skill-development hours
5. Previous SGPA

The target is derived from `current_cgpa` using the project's configured thresholds:

- **Low:** CGPA below 2.5
- **Average:** CGPA from 2.5 to below 3.5
- **High:** CGPA of 3.5 or above

These cut-offs are project-defined labels, not universal or official grading rules. The uploaded dataset comes from a particular educational context, so model performance should not be assumed to generalize to every college or student population.

### Model evaluation

The current 100-tree Random Forest model was evaluated using stratified 5-fold cross-validation.

| Metric | Result |
|---|---:|
| Accuracy | 81.39% |
| Macro precision | 82.25% |
| Macro recall | 71.30% |
| Macro F1-score | 75.11% |
| Low-category recall | 48.00% |

These are cross-validation results on the available dataset, not a guarantee of real-world accuracy. The relatively low recall for the **Low** category is a known limitation and should be considered when interpreting predictions.

## Project Structure

```text
CAMPUS MIND AI/
├── backend/
│   ├── app.py
│   ├── student_model.json
│   ├── campusmind.db          # created/used by the application
│   └── venv312/               # local Python virtual environment; do not upload
├── dataset/
│   └── CampusMindAI_training_dataset.csv
└── frontend/
    ├── src/
    │   ├── App.jsx
    │   ├── App.css
    │   └── main.jsx
    ├── package.json
    └── vite.config.js
```

Local backup files and virtual-environment folders should not be committed to GitHub.

## Run Locally (Windows)

### 1. Start the backend

Open a terminal in the project folder and run:

```powershell
cd backend
.\venv312\Scripts\Activate.ps1
python app.py
```

The Flask API runs at:

```text
http://127.0.0.1:5000
```

Keep this terminal open while using the application.

### 2. Start the frontend

Open a second terminal and run:

```powershell
cd frontend
npm install
npm run dev
```

Open the local Vite URL shown in the terminal (normally `http://localhost:5173/`).

## Important Notes

- Keep the frontend and backend running in separate terminals during local development.
- The backend model file must be named `student_model.json` and must match the five features listed above.
- Do not commit private student information, database files containing real student records, virtual environments, or local backup files.
- Predictions are intended as decision-support information and should not be treated as definitive judgments about a student's ability or future.

## Future Improvements

- Improve recall for the Low-performance category and compare model configurations using appropriate validation.
- Validate the model on a separate, representative dataset before making real-world performance claims.
- Add stronger input validation, authentication, role-based access, and deployment configuration.
- Expand reporting and monitoring features.

---

**Project:** CampusMind AI  
**Type:** Academic / portfolio project
