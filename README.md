# Still — Student Mental Health Score Predictor

A full-stack machine learning web application that estimates a continuous **Mental Health Score** from a student's demographics, social media habits, daily routine, and self-reported stress level.

It combines:
- **ML Pipeline** ([ML_Project.ipynb](ML_Project.ipynb)) — end-to-end data cleaning, EDA, feature engineering, preprocessing pipeline, model comparison, and `joblib` export (`Mental_Health_Model.pkl`).
- **Backend API** ([main.py](main.py)) — **FastAPI** service with **Pydantic** schema validation serving predictions from the serialized scikit-learn pipeline.
- **Frontend UI** ([frontend/](frontend/)) — **React + TypeScript + Vite** 3-step check-in interface designed with Apple-inspired minimalism, translucent surfaces, responsive motion, and mobile-native polish.

> **Disclaimer:** This project is an experimental ML demonstration, not a clinical assessment or medical diagnosis.

---

## Project Structure

```text
Healthcare project/
├── data.csv                    # Dataset (5,000 student records, 13 columns)
├── ML_Project.ipynb            # Training, EDA, preprocessing, tuning & evaluation notebook
├── Mental_Health_Model.pkl     # Serialized scikit-learn Pipeline (preprocessor + RandomForestRegressor)
├── main.py                     # FastAPI + Pydantic inference API
├── requirements.txt            # Python dependencies
├── README.md                   # Project documentation
└── frontend/                   # React + TypeScript + Vite web application
    ├── index.html
    ├── package.json
    ├── vite.config.ts          # Dev proxy (/api -> http://127.0.0.1:8000)
    ├── playwright.config.ts    # Playwright E2E test configuration
    ├── src/
    │   ├── App.tsx             # 3-step check-in flow, validation, dialog & FAQ
    │   ├── main.tsx
    │   └── styles.css          # Apple-minimalist design tokens, motion & mobile-native CSS
    └── tests/
        └── check-in.spec.ts    # 6 Playwright browser tests
```

---

## 1. Machine Learning Workflow ([ML_Project.ipynb](ML_Project.ipynb))

**Problem Type:** Regression predicting `Mental_Health_Score` (continuous score, ~3 to ~10) from 12 input features across 5,000 student records.

### Pipeline Steps
1. **Library & Data Loading**: Loaded `data.csv` (`5000 × 13`) using `pandas` and inspected shape, types, summary statistics, missing values (`0` nulls), and duplicates (`2` duplicate rows).
2. **Exploratory Data Analysis (EDA)**:
   - Visualized `Stress_Level` vs. `Mental_Health_Score` (boxplot), `Avg_Daily_Usage_Hours` and `Sleep_Hours_Per_Night` vs. `Mental_Health_Score` (scatterplots), and `Most_Used_Platform` distribution.
   - Checked numeric outliers using the IQR (`1.5 × IQR`) method.
3. **Data Cleaning**:
   - Dropped 2 duplicate rows (`4,998` rows remaining).
   - Clipped `Physical_Activity_Hours` at `lower=0` to correct impossible negative values without discarding valid student records.
4. **Skewness Check**:
   - Measured numeric skewness; identified `Study_Hours` (`0.4361`) for log transformation (`np.log1p`).
5. **Feature Engineering**:
   - Reduced high-cardinality `Country` (`111` unique values) to `Country_Grouped` (`11` categories): top 10 countries (`Other`, `India`, `USA`, `Canada`, `Australia`, `UK`, `Germany`, `Mexico`, `Turkey`, `France`) plus `"Other"`.
6. **Train-Test Split**:
   - Split data (`test_size=0.30`, `random_state=42`) **before** fitting any transformers to prevent data leakage.
7. **Preprocessing (`ColumnTransformer`)**:
   - **Skewed numeric (`Study_Hours`)**: `FunctionTransformer(np.log1p)` → `StandardScaler()`
   - **Standard numeric (`Age`, `Avg_Daily_Usage_Hours`, `Sleep_Hours_Per_Night`, `Physical_Activity_Hours`, `Daily_Unlocks`)**: `StandardScaler()`
   - **Ordinal (`Stress_Level`)**: `OrdinalEncoder(categories=[['Low', 'Medium', 'High', 'Very High']])`
   - **Nominal (`Gender`, `Most_Used_Platform`, `Country_Grouped`, `Academic_Level`, `Purpose_Of_Use`)**: `OneHotEncoder(handle_unknown='ignore')`
8. **Model Training & Hyperparameter Tuning**:
   - Built unified `sklearn.pipeline.Pipeline` objects combining `column_transformer` + regressor.
   - Trained a **Linear Regression** baseline, a default **Random Forest Regressor** (`n_estimators=100, random_state=42`), and a **Tuned Random Forest Regressor** via `RandomizedSearchCV` (best params: `n_estimators=200`, `min_samples_split=5`, `min_samples_leaf=2`, `max_depth=15`).
9. **Model Evaluation & Export**:
   - Exported the winning full pipeline (`rf_pipeline`) with `joblib.dump(rf_pipeline, 'Mental_Health_Model.pkl')` so the API runs preprocessing and inference in a single `.predict()` call.

### Model Performance Summary

| Model | Test $R^2$ | Test MAE | Test RMSE | Notes |
| --- | --- | --- | --- | --- |
| **Linear Regression** | `0.7398` | `0.5362` | `0.6760` | Baseline (`Train R² = 0.7237`) |
| **Random Forest Regressor** *(exported)* | `0.8781` | `0.3460` | `0.4627` | Best test accuracy (`Train R² = 0.9808`) |
| **Tuned Random Forest Regressor** | `0.8652` | `0.3688` | `0.4866` | `RandomizedSearchCV` (`max_depth=15`, `n_estimators=200`) |

---

## 2. Backend API ([main.py](main.py))

Built with **FastAPI**, **Pydantic**, **pandas**, and **joblib**:
- **Startup**: Loads `Mental_Health_Model.pkl` once at module load.
- **Request Validation (`StudentData`)**:
  - Enforces numeric bounds (`Age` `10–100`, hour fields `0–24`, `Daily_Unlocks >= 0`) and `Literal` enums for `Gender`, `Academic_Level`, `Most_Used_Platform`, `Purpose_Of_Use`, and `Stress_Level`.
  - Maps incoming `Country` into `Country_Grouped` using `top_countries` (falling back to `"Other"`).
- **Endpoints**:
  - `GET /` — Returns a welcome JSON message.
  - `POST /predict` — Validates `StudentData`, builds a single-row `pd.DataFrame`, runs `model.predict()`, and returns `PredictionResponse` (`{"prediction": float}` rounded to 2 decimal places).

---

## 3. Frontend Web App ([frontend/](frontend/))

Built with **React 19**, **TypeScript**, **Vite**, and **Lucide Icons**:
- **3-Step Guided Check-in**:
  1. *About you* (`Age`, `Gender`, `Country`, `Academic_Level`)
  2. *Your digital day* (`Most_Used_Platform`, `Purpose_Of_Use`, `Avg_Daily_Usage_Hours`, `Daily_Unlocks`)
  3. *Your daily rhythm* (`Sleep_Hours_Per_Night`, `Study_Hours`, `Physical_Activity_Hours`, `Stress_Level`)
- **Design & UX**: Apple-minimalist surface hierarchy, system SF Pro typography with `tabular-nums`, frosted glass modal dialog (`@starting-style`), GPU-composited transitions (`--ease-out`), `prefers-reduced-motion` / `prefers-reduced-transparency` support, and mobile-native touch/viewport safeguards.

---

## Running Locally

### 1. Start the FastAPI Backend
From the project root:
```powershell
.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```
API docs are available at `http://127.0.0.1:8000/docs`.

### 2. Start the React Frontend
In a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Vite proxies `/api/*` requests to `http://127.0.0.1:8000/*`.

### 3. Run Frontend Build & Tests
```powershell
cd frontend
npm run build
npx playwright test
```
*(Start the Vite dev server before running `npx playwright test`; the 6 Playwright tests cover form validation, payload typing, error recovery, keyboard navigation, dialog focus restoration, and mobile/narrow-screen layouts.)*

---

## Suggested Performance & Engineering Improvements

### Machine Learning & Data
- **Reduce Random Forest Overfitting**: The exported model has `Train R² = 0.9808` vs. `Test R² = 0.8781`. Tune regularization (`max_depth`, `min_samples_leaf`, `max_features`) or benchmark gradient boosting (`HistGradientBoostingRegressor`, `XGBoost`, or `LightGBM`) with cross-validation.
- **Add Imputers to `ColumnTransformer`**: Include `SimpleImputer` in every pipeline branch (as noted in [ML_Project.ipynb](ML_Project.ipynb) section 10) for resilience against unexpected nulls.
- **Pin Dependency Versions**: Pin exact package versions in `requirements.txt` (e.g., via `pip freeze`) for reproducible builds.

### Backend ([main.py](main.py))
- **Tighten CORS**: Replace `allow_origins=["*"]` with explicit frontend origin(s) for production deployments.
- **Add Health Check & Lifespan**: Add a `GET /health` endpoint verifying model readiness and load `Mental_Health_Model.pkl` inside FastAPI's `lifespan` handler.
- **Error Handling**: Catch unexpected DataFrame/model inference errors and return structured HTTP `500` responses without leaking tracebacks.

### Frontend & Verification
- **Live End-to-End Test**: Add an integration test exercising the real FastAPI `/predict` endpoint alongside the mocked Playwright suite.
- **Real-Device Mobile Check**: Verify touch responsiveness, `16px` input focus behavior, and safe-area insets on physical iOS Safari and Android Chrome devices.
- **Production API Config**: Set `VITE_API_BASE_URL` to the deployed HTTPS backend URL (or configure a reverse proxy for `/api`) before running `npm run build`.
