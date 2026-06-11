# 🚀 Quick Start Guide

## Prerequisites

- **Python 3.8+** installed
- **Node.js 18+** installed
- **Databricks CLI** authenticated (optional, for AI features)

## 1. Authenticate with Databricks (Optional)

For AI-powered message generation:

```bash
# Login to your Databricks workspace
databricks auth login

# Follow the prompts to authenticate via OAuth
```

## 2. Install Dependencies

```bash
# Install Python dependencies
pip install -r requirements.txt

# Install Node dependencies
npm install
```

## 3. Start the Application

**One Command (Recommended)**
```bash
./start-dev.sh
```

**Or Start Separately**
```bash
# Terminal 1 - Backend
python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8001

# Terminal 2 - Frontend
npm run dev
```

## 4. Access the Application

- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8001
- **API Docs**: http://localhost:8001/docs

## 5. Test the Integration

### Automated Test
```bash
python test_backend.py
```

### Manual UI Test
1. Open http://localhost:5173
2. Click on any red lane showing delays
3. Click **"Reroute Urgent Packages"**
4. Click **"Choose this reroute"** on any option
5. Watch the AI message generate!

### API Test
```bash
curl http://localhost:8001/ | jq
```

## 6. Deploy to Databricks Apps

When ready to deploy:

```bash
# Commit your changes
git add .
git commit -m "Deploy to production"
git push

# Deploy in Databricks workspace:
# 1. Navigate to Apps
# 2. Create new app
# 3. Point to your git repository
# 4. Databricks handles the rest!
```

## Troubleshooting

### "Databricks client not initialized"
```bash
# Re-authenticate
databricks auth login

# Verify authentication
databricks auth token
```

### "Backend unavailable"
```bash
# Check if backend is running
curl http://localhost:8001/

# If not, start it:
python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8001
```

### Port 8001 already in use
```bash
# Find and kill the process
lsof -i :8001
kill -9 <PID>

# Or use a different port
PORT=8002 python -m uvicorn backend.main:app --reload
```

---

**Happy coding! 🎉**
