import Parser from 'rss-parser';

const parser = new Parser({
  customFields: {
    item: ['source'],
  }
});

export const TOPICS = {
  world: {
    name: 'World',
    id: 'WORLD'
  },
  nation: {
    name: 'Nation',
    id: 'NATION'
  },
  business: {
    name: 'Business',
    id: 'BUSINESS'
  },
  technology: {
    name: 'Technology',
    id: 'TECHNOLOGY'
  },
  entertainment: {
    name: 'Entertainment',
    id: 'ENTERTAINMENT'
  },
  sports: {
    name: 'Sports',
    id: 'SPORTS'
  },
  science: {
    name: 'Science',
    id: 'SCIENCE'
  },
  health: {
    name: 'Health',
    id: 'HEALTH'
  }
};

/**
 * Builds the Google News RSS URL with proper query parameters.
 */
function buildUrl({ type, query, topicId, language = 'en', country = 'US' }) {
  const ceid = `${country}:${language}`;
  const baseParams = `hl=${language}&gl=${country}&ceid=${ceid}`;
  
  if (type === 'search') {
    const encodedQuery = encodeURIComponent(query);
    return `https://news.google.com/rss/search?q=${encodedQuery}&${baseParams}`;
  } else if (type === 'topic' && topicId) {
    return `https://news.google.com/rss/headlines/section/topic/${topicId}?${baseParams}`;
  } else {
    // Top stories/headlines
    return `https://news.google.com/rss?${baseParams}`;
  }
}

/**
 * Parses and processes the items from the Google News RSS feed.
 */
function processFeed(feed) {
  return feed.items.map(item => {
    // Google News title typically has format "Headline - Source Name"
    let title = item.title || '';
    let source = '';
    
    // Extract source name if parsed by custom fields
    if (item.source && typeof item.source === 'object') {
      source = item.source._ || item.source.name || '';
    }
    
    // Fallback: extract source from the end of the title "Title - Source"
    if (!source) {
      const parts = title.split(' - ');
      if (parts.length > 1) {
        source = parts.pop().trim();
        title = parts.join(' - ').trim();
      }
    } else {
      // Clean title if source is already extracted
      const sourceSuffix = ` - ${source}`;
      if (title.endsWith(sourceSuffix)) {
        title = title.substring(0, title.length - sourceSuffix.length).trim();
      }
    }

    return {
      title,
      link: item.link,
      pubDate: item.pubDate ? new Date(item.pubDate) : null,
      source: source || 'Unknown Source',
      snippet: item.contentSnippet || '',
    };
  });
}

/**
 * Fetches latest news based on filters.
 */
export async function fetchNews(options = {}) {
  const { type, query, topic, language, country } = options;
  
  let topicId = null;
  if (type === 'topic' && topic) {
    const matchedTopic = TOPICS[topic.toLowerCase()];
    if (matchedTopic) {
      topicId = matchedTopic.id;
    } else {
      // If the topic isn't predefined, run it as a search query
      return fetchNews({ type: 'search', query: topic, language, country });
    }
  }

  const url = buildUrl({ type, query, topicId, language, country });
  
  try {
    const feed = await parser.parseURL(url);
    return processFeed(feed);
  } catch (error) {
    throw new Error(`Failed to fetch news from Google News: ${error.message}`);
  }
}
