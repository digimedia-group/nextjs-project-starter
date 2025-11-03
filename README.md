# Content Generation Starter Template

A full-stack starter kit for building content generation tools that work with **any** media type—images, audio, video, text, or structured documents. The project ships with:

- A **Next.js 14** frontend that handles prompting, gallery browsing, and asset management.
- A **FastAPI** backend with a mock generator, monthly storage organisation, and an indexed gallery cache for instant responses.
- A **storage layout** designed for long-term archival: `storage/YYYY-Month/{generated,previews}` folders keep originals and previews tidy.

Use it as a foundation for your own AI-powered generator: swap the mock backend for your favourite model, change the form inputs, and you’re ready to go.

---

## 🔧 Architecture at a Glance

- **Frontend:** Next.js + React Query + Tailwind UI components.
- **Backend:** FastAPI application serving `/generate`, `/gallery`, and asset download endpoints (`backend/app`).
- **Storage:** Files are written to monthly folders inside `storage/`:
  ```
  storage/
  └── 2025-November/
      ├── generated/         # original files (e.g. 20251103_143052_001.png)
      └── previews/          # thumbnails or placeholder previews
  ```
- **Logs & cache:** Every generation is logged to `logs/generator_log.jsonl`. On startup the backend builds an in-memory index so gallery responses are sub-second even with large histories.

---

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/digimedia-group/nextjs-project-starter.git
cd nextjs-project-starter
```

### 2. Create and activate a Python environment
```bash
cd backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Install frontend dependencies
```bash
cd ../frontend
npm install
```

### 4. Configure environment variables (optional)
You can override defaults by creating `.env` files:

- **Backend:** `backend/.env`
  ```env
  GENERATOR_DATA_ROOT=~/my-generator-data
  ```
- **Frontend:** `frontend/.env.local`
  ```env
  NEXT_PUBLIC_API_BASE=http://127.0.0.1:8001
  ```

### 5. Start the backend
```bash
cd backend
uvicorn app.main:app --reload --port 8001
```

### 6. Start the frontend
```bash
cd ../frontend
npm run dev
```

Visit **http://localhost:3000** to see the starter in action.

---

## 🛠 Customising for Your Use Case

1. **Replace the mock generator**  
   Open `backend/app/services.py` and swap `_build_mock_content` with your real inference call. Return raw bytes plus a MIME type (`image/png`, `audio/wav`, etc.).

2. **Shape the generation form**  
   Update `frontend/src/components/ConfigPanel.tsx` and `frontend/src/hooks/useGenerator.ts` to collect extra inputs (e.g. style presets, seed values, reference file uploads).

3. **Tweak gallery rendering**  
   `frontend/src/components/GalleryCard.tsx` + `ImageDetailModal.tsx` already adapt to media type. Extend them if you have special metadata (e.g. waveform previews, page counts).

4. **Extend metadata**  
   The backend writes whatever `metadata` you pass to `save_generated_asset`. Surface it in the frontend detail modal for richer context.

---

## 📦 Example Integrations

| Content Type | Suggested Integration | Notes |
|--------------|----------------------|-------|
| Images       | Stability, Replicate, or local diffusion models | Return PNG/JPEG bytes and create thumbnails in `assets.py`. |
| Music / Audio| Suno API, ElevenLabs Music, custom ML pipeline   | Export WAV or MP3 and provide a preview placeholder/waveform. |
| Video        | Runway, Pika, or your own ffmpeg pipeline        | Store MP4 files and generate poster frames as previews. |
| Text / Docs  | OpenAI, Anthropic, or Llama models               | Save `.txt`, `.json`, or `.pdf` and keep metadata for downstream tasks. |
| 3D / CAD     | Custom exporters producing `GLB`, `STL`, etc.    | Update preview generation to show thumbnails or embed viewers. |

---

## 📁 Folder Structure

```
nextjs-project-starter/
├── backend/
│   ├── app/                 # FastAPI application modules
│   ├── logs/                # Generation log lives here
│   ├── storage/             # Default storage root when GENERATOR_DATA_ROOT not set
│   └── requirements.txt
├── frontend/
│   ├── app/                 # Next.js routes
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/             # API client + utilities
│   │   └── types/
│   └── package.json
├── storage/                 # Example storage (ignored by git)
└── README.md
```

- **backend/app/assets.py** – Handles saving outputs + preview generation.
- **backend/app/storage.py** – Gallery log/index management.
- **frontend/src/lib/api.ts** – REST client mapping backend responses.
- **frontend/src/components** – UI building blocks you can customise.

---

## 🧪 Development Workflow

1. **Git branching**
   - Create a feature branch: `git checkout -b feature/my-change`
   - Commit often with clear messages: `git commit -am "Add audio waveform preview"`

2. **Testing**
   - Backend: add pytest suites (structure under `backend/tests/`).
   - Frontend: add Playwright or React Testing Library tests.
   - Run lint/build when possible: `npm run lint`, `npm run build`, `pytest`.

3. **Deployment**
   - Frontend can be deployed to Vercel, Netlify, or any host supporting Next.js.
   - Backend deploys easily with Uvicorn or Gunicorn (container or bare metal).
   - Make sure `GENERATOR_DATA_ROOT` points to persistent storage in production.
   - Consider object storage (S3, GCS) by swapping path logic in `assets.py`.

4. **CI/CD**
   - Configure GitHub Actions or similar to run tests on every push.
   - Block merges if lint/tests fail to keep main clean.

5. **Backups**
   - `logs/generator_log.jsonl` + `storage/YYYY-Month/` contain all artefacts.
   - Schedule periodic syncs to external storage for safekeeping.

---

## 🤝 Contributing / Next Steps

This template is intentionally minimal. Suggested enhancements:

- Replace the mock service with a real provider.
- Add support for uploading reference files (e.g. source images, audio stems).
- Build richer dashboards (usage stats, favourites, collections).
- Integrate authentication so multiple creators can share one workspace.

Feel free to fork, extend, and tailor it to your creative pipeline. Happy building! 🎨🎶🧪

