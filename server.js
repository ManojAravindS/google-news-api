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
