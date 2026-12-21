# Still

A responsive React + TypeScript interface for the existing FastAPI mental health prediction model.

## Run locally

From the project root, start the backend:

```powershell
.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

In a second terminal:

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open the local URL printed by Vite. The development server forwards `/api/predict` to `http://127.0.0.1:8000/predict`.

## Production

Set `VITE_API_BASE_URL` to your deployed backend's HTTPS origin before running `npm.cmd run build`, or configure your hosting reverse proxy to route `/api` to FastAPI with the prefix removed. Vite's development proxy is not included in the production build. Serve `dist` on a static host. No credentials belong in Vite environment variables.

The score is shown exactly as returned by the API, without an invented range, clinical categories, or treatment advice. Responses stay in React memory and are not saved in browser storage. The UI uses the model's existing input options. The sans-serif webfont has system fallbacks; all illustrations are local SVGs. Reduced-motion preferences are respected.

## Browser checks

With the frontend running, run `npx.cmd playwright test`. Tests mock prediction responses and cover the questionnaire, payload, error recovery, keyboard dismissal, and mobile layout. Live backend integration can be checked separately.
