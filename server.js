import express from 'express';
import cors from 'cors';
import { fetchNews, TOPICS } from './newsService.js';
import { loadConfig } from './config.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes

// 0. Landing / Documentation Page
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Google News API Server</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          max-width: 800px;
          margin: 0 auto;
          padding: 2rem 1rem;
          background-color: #f7f9fa;
        }
        h1 {
          color: #1a73e8;
          border-bottom: 2px solid #e8eaed;
          padding-bottom: 10px;
        }
        .endpoint {
          background-color: #fff;
          border: 1px solid #dadce0;
          border-radius: 8px;
          padding: 1.5rem;
          margin-bottom: 1rem;
          box-shadow: 0 1px 2px 0 rgba(60,64,67,0.3);
        }
        .method {
          display: inline-block;
          background-color: #e8f0fe;
          color: #1a73e8;
          padding: 0.2rem 0.6rem;
          border-radius: 4px;
          font-weight: bold;
          font-size: 0.9rem;
          margin-right: 0.5rem;
        }
        code {
          font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace;
          background-color: #f1f3f4;
          padding: 0.2rem 0.4rem;
          border-radius: 4px;
        }
        a {
          color: #1a73e8;
          text-decoration: none;
        }
        a:hover {
          text-decoration: underline;
        }
        .footer {
          margin-top: 3rem;
          text-align: center;
          font-size: 0.9rem;
          color: #70757a;
        }
      </style>
    </head>
    <body>
      <h1>📰 Google News API Server</h1>
      <p>Welcome! This server hosts a custom JSON API to query Google News. Below are the available endpoints you can query:</p>
      
      <div class="endpoint">
        <h3><span class="method">GET</span> <a href="/health">/health</a></h3>
        <p>Check the server status, uptime, and current timestamp.</p>
      </div>

      <div class="endpoint">
        <h3><span class="method">GET</span> <a href="/api/topics">/api/topics</a></h3>
        <p>Retrieve the list of supported category/topic IDs (e.g. <code>technology</code>, <code>science</code>, <code>business</code>).</p>
      </div>

      <div class="endpoint">
        <h3><span class="method">GET</span> <a href="/api/news?type=top">/api/news</a></h3>
        <p>Fetch articles from Google News. Supports the following query parameters:</p>
        <ul>
          <li><code>type</code>: <code>top</code> (default), <code>topic</code>, or <code>search</code></li>
          <li><code>query</code>: Search keywords (required if <code>type=search</code>)</li>
          <li><code>topic</code>: Topic ID from the topics list (required if <code>type=topic</code>)</li>
          <li><code>limit</code>: Max number of articles to return (default: <code>15</code>)</li>
          <li><code>language</code>: 2-letter language code (default: <code>en</code>)</li>
          <li><code>country</code>: 2-letter country code (default: <code>US</code>)</li>
        </ul>
        <p><strong>Try these examples:</strong></p>
        <ul>
          <li><a href="/api/news?type=top&limit=5">Top Stories (limit 5)</a></li>
          <li><a href="/api/news?type=topic&topic=technology&limit=3">Technology Topic (limit 3)</a></li>
          <li><a href="/api/news?type=search&query=space&limit=3">Search news about "space" (limit 3)</a></li>
        </ul>
      </div>

      <div class="footer">
        <p>Powered by Node.js, Express, and Google News RSS feeds.</p>
      </div>
    </body>
    </html>
  `);
});

// 1. Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// 2. Get Topics list
app.get('/api/topics', (req, res) => {
  const topicsList = Object.entries(TOPICS).map(([key, value]) => ({
    id: key,
    name: value.name
  }));
  res.json(topicsList);
});

// 3. Fetch News
app.get('/api/news', async (req, res) => {
  try {
    const config = loadConfig();
    
    // Parse query params with defaults from config
    const type = req.query.type || 'top'; // top, topic, search
    const query = req.query.query || '';
    const topic = req.query.topic || '';
    const language = req.query.language || config.language || 'en';
    const country = req.query.country || config.country || 'US';
    const limit = req.query.limit ? parseInt(req.query.limit, 10) : (config.limit || 15);

    if (isNaN(limit) || limit <= 0 || limit > 100) {
      return res.status(400).json({ error: 'Limit must be a number between 1 and 100' });
    }

    if (type === 'search' && !query.trim()) {
      return res.status(400).json({ error: 'Query parameter is required for search type' });
    }

    if (type === 'topic' && !topic.trim()) {
      return res.status(400).json({ error: 'Topic parameter is required for topic type' });
    }

    const articles = await fetchNews({
      type,
      query,
      topic,
      language,
      country
    });

    res.json({
      type,
      query: type === 'search' ? query : undefined,
      topic: type === 'topic' ? topic : undefined,
      language,
      country,
      limit,
      totalResults: articles.length,
      articles: articles.slice(0, limit)
    });

  } catch (error) {
    console.error('API Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`Google News API Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Topics list:  http://localhost:${PORT}/api/topics`);
  console.log(`News query:   http://localhost:${PORT}/api/news?type=top`);
});
