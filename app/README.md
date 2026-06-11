# Network Control Center

An interactive logistics network visualization application showcasing real-time operations monitoring, incident management, intelligent rerouting, and AI-powered customer communications with Databricks foundation models.

## 🚀 Quick Start

### Local Development

```bash
# Install dependencies
npm install
pip install -r requirements.txt

# Start both backend and frontend
./start-dev.sh

# Or start separately
# Terminal 1 - Backend
python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8001

# Terminal 2 - Frontend
npm run dev
```

The app will be available at:
- Frontend: `http://localhost:5173` (dev) or `http://localhost:8000` (preview)
- Backend API: `http://localhost:8001`

### Test the Backend

```bash
python test_backend.py
```

## 🛠️ Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Python FastAPI + Databricks SDK
- **AI Model**: Databricks foundation model serving
- **UI Framework**: Tailwind CSS + shadcn/ui components
- **Mapping**: deck.gl + MapLibre GL JS
- **Charts**: recharts
- **State**: Zustand

## 📁 Project Structure

```
├── backend/
│   ├── __init__.py
│   └── main.py           # FastAPI backend with Databricks SDK
├── public/mock/          # Mock data JSON files
├── src/
│   ├── components/
│   │   ├── ui/           # shadcn/ui components
│   │   ├── MapView/      # deck.gl map components
│   │   ├── KPICards.tsx
│   │   ├── LaneDetails.tsx
│   │   ├── IncidentTimeline.tsx
│   │   ├── ReroutePanel.tsx
│   │   └── GenAIDrawer.tsx
│   ├── lib/
│   │   ├── mockApi.ts    # Simulated API calls
│   │   ├── genai.ts      # Message generation with AI
│   │   └── format.ts     # Utility formatters
│   ├── pages/
│   │   └── NetworkOverview.tsx
│   ├── store/
│   │   └── useAppStore.ts
│   └── types/
│       └── domain.ts
├── app.yaml              # Databricks Apps configuration
├── requirements.txt      # Python dependencies
├── start-dev.sh          # Local development startup script
├── test_backend.py       # Backend API tests
└── package.json
```

## 🎨 Key Features

### Interactive Map
- WebGL-powered visualization using deck.gl for smooth performance
- Color-coded lanes based on delay metrics
- Clickable elements for detailed drill-down
- 3D perspective for visual impact

### Real-Time Analytics
- Network-wide KPIs (volume, on-time %, at-risk lanes)
- Lane-specific performance metrics
- Incident timeline with confidence scores
- 24-hour trend visualization

### Intelligent Rerouting
- Pre-computed optimization scenarios
- Cost-benefit analysis for each option
- Capacity and constraint awareness
- One-click implementation

### AI-Powered Communications
- Databricks foundation model for intelligent message generation
- Customer interaction history references
- Personalized messaging based on preferences
- Citation system showing sources from previous conversations
- Incident intelligence with confidence scores
- Seamless authentication (CLI OAuth locally, automatic in Databricks Apps)
- Fallback mechanism for offline operation
- Copy-to-clipboard for easy distribution

## 🔧 Customization

### Adding New Hubs
Edit `public/mock/centers.json`:
```json
{
  "id": "NYC",
  "name": "New York Hub",
  "lat": 40.7128,
  "lng": -74.0060,
  "type": "dc"
}
```

### Adding New Lanes
Edit `public/mock/lanes.json`:
```json
{
  "id": "NYC-BOS-GROUND",
  "origin": "NYC",
  "dest": "BOS",
  "mode": "ground",
  "avgDailyVolume": 2500,
  "onTimePct": 0.94,
  "delayMinutes": 35,
  "slaRiskPct": 0.06
}
```

### Customizing Colors
Edit `src/index.css` to change the color scheme (CSS variables).

## 🚢 Deployment

### Build for Production
```bash
npm run build
```

The build output will be in the `dist/` folder.

### Deploy to Databricks Apps

1. **Commit and push your code**:
   ```bash
   git add .
   git commit -m "Deploy to Databricks Apps"
   git push
   ```

2. **Deploy in Databricks**:
   - Navigate to Apps in your Databricks workspace
   - Create a new app or update existing
   - Point to your git repository
   - Databricks will automatically install dependencies and start services

3. **Configuration**:
   - Model endpoint: Set via `DATABRICKS_MODEL_ENDPOINT` in `app.yaml`
   - Authentication: Handled automatically by Databricks
   - No code changes needed between local and deployed

### Deploy Anywhere
The app is a static bundle that can be deployed to:
- **Vercel**: `vercel deploy`
- **Netlify**: Drag & drop the `dist/` folder
- **AWS S3 + CloudFront**: Upload `dist/` to S3 bucket
- **Azure Static Web Apps**: Connect to GitHub repo

## 📊 Demo Data

All data is mocked and stored in `public/mock/`:
- 6 hub locations across the US
- 8+ lane routes with varying performance metrics
- Multiple incidents affecting various routes
- 13+ shipments from major customers
- 5 customer profiles with rich interaction history
- 3 reroute options per affected lane
- 15+ customer interactions with dates and summaries

## 📝 Notes

- Mock data is hardcoded for fallback—no network required for basic functionality
- AI message generation uses Databricks foundation models when available
- Graceful fallback: App works offline with template-based generation
- The "reroute" and "send message" actions are simulated
- Performance is optimized for demos (< 50 locations, < 100 lanes)
- Authentication: Uses Databricks CLI OAuth locally, automatic in Databricks Apps
