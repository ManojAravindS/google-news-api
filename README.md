# Google News CLI & Web API Server

A beautiful, interactive command-line application and production-ready Express API server to fetch, search, and browse the latest news from Google News.

---

## Part 1: Command Line Interface (CLI)

The CLI lets you fetch and read news directly inside your terminal, with color formatting and interactive prompts.

### CLI Features
- **Interactive Mode**: Running without arguments launches a terminal selection menu using arrow keys.
- **Topics**: Categories like World, Nation, Business, Technology, Science, Health, Sports, and Entertainment.
- **Config Persistence**: Stores language, region, and limit settings locally in `~/.google-news-cli.json`.
- **JSON Output**: Pipe results directly into other programs (e.g. `jq`) using the `--json` flag.

### CLI Usage
```bash
# Install dependencies
npm install

# Run interactive CLI
npm start  # or: node index.js

# Search keywords directly
node index.js --search "artificial intelligence" --limit 5

# Search by topic category
node index.js --topic technology --limit 3

# Display and update settings interactively
node index.js --settings
```

---

## Part 2: Express Web API Server

The project includes an Express server that acts as a JSON API, allowing external websites, frontend frameworks, or mobile clients to fetch Google News.

### Running the API Server Locally
```bash
# Start the API server
npm run server
```
By default, the server will start on port `3000`.

### API Endpoints

#### 1. Health Check
- **URL**: `/health`
- **Method**: `GET`
- **Response**:
  ```json
  {
    "status": "ok",
    "uptime": 12.34,
    "timestamp": "2026-07-05T05:06:46.287Z"
  }
  ```

#### 2. Get Supported Topics
- **URL**: `/api/topics`
- **Method**: `GET`
- **Response**: Lists all category shortcodes available for querying.

#### 3. Fetch News Articles
- **URL**: `/api/news`
- **Method**: `GET`
- **Query Parameters**:
  - `type`: Either `top` (default), `topic`, or `search`.
  - `query`: The search keywords (required if `type=search`).
  - `topic`: The topic name (required if `type=topic`).
  - `language`: 2-letter language code (default: config/`en`).
  - `country`: 2-letter country code (default: config/`US`).
  - `limit`: Number of items to return, max 100 (default: config/`15`).
- **Example**: `GET /api/news?type=topic&topic=technology&limit=2`

---

## Part 3: Deploying Online

You can deploy the API server online to several cloud providers:

### A. Deploy to Render (Recommended & Free)
1. Commit this project to a GitHub or GitLab repository.
2. Sign in to [Render](https://render.com/).
3. Click **New** > **Web Service**.
4. Link your GitHub repository.
5. Configure the Web Service settings:
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm run server`
6. Click **Create Web Service**. Your API will be live on a public HTTPS URL!

### B. Deploy to Railway
1. Install the Railway CLI or link GitHub to [Railway](https://railway.app/).
2. Create a new project and select **Deploy from GitHub repo**.
3. Railway automatically detects the Node project and uses the `start` script or custom configurations. You can set the start command to `npm run server`.

### C. Deploy to Heroku
1. Make sure you have a `Procfile` containing:
   ```text
   web: npm run server
   ```
2. Create a Heroku app: `heroku create`
3. Push to deploy: `git push heroku main`
