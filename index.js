#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import prompts from 'prompts';
import open from 'open';
import { loadConfig, saveConfig } from './config.js';
import { fetchNews, TOPICS } from './newsService.js';

// Setup Commander
const program = new Command();

program
  .name('google-news')
  .description('A CLI to fetch the latest news from Google News')
  .version('1.0.0')
  .option('-s, --search <query>', 'Search for news articles matching the query')
  .option('-t, --topic <topic>', 'Get news by topic (world, technology, business, sports, science, health, entertainment, nation)')
  .option('-l, --language <lang>', 'Specify language code (e.g., en, es, fr)')
  .option('-c, --country <country>', 'Specify country code (e.g., US, IN, GB)')
  .option('-n, --limit <number>', 'Limit the number of results displayed')
  .option('--json', 'Output results as JSON')
  .option('--settings', 'Display or update settings interactively')
  .parse(process.argv);

const options = program.opts();

function renderBanner() {
  console.log(chalk.bold.cyan(`
 ┌──────────────────────────────────────────────┐
 │             ${chalk.yellow('GOOGLE NEWS CLI')}                  │
 │   ${chalk.dim('Get the latest stories in your terminal')}   │
 └──────────────────────────────────────────────┘`));
}

function formatRelativeTime(date) {
  if (!date || isNaN(date.getTime())) return 'unknown date';
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

async function pressAnyKey() {
  await prompts({
    type: 'text',
    name: 'any',
    message: 'Press Enter to continue...'
  });
}

async function startInteractiveMode() {
  const config = loadConfig();
  
  while (true) {
    console.clear();
    renderBanner();
    
    const response = await prompts({
      type: 'select',
      name: 'action',
      message: 'What would you like to do?',
      choices: [
        { title: '🔥 Top Stories', value: 'top' },
        { title: '🏷️  Browse by Topic', value: 'topic' },
        { title: '🔍 Search Articles', value: 'search' },
        { title: '⚙️  Configure Preferences', value: 'settings' },
        { title: '❌ Exit', value: 'exit' }
      ]
    });

    if (!response.action || response.action === 'exit') {
      console.log(chalk.yellow('\nGoodbye! Have a great day!\n'));
      break;
    }

    if (response.action === 'top') {
      await handleInteractiveFetch({ type: 'top' }, config);
    } else if (response.action === 'topic') {
      await handleTopicMenu(config);
    } else if (response.action === 'search') {
      await handleSearchMenu(config);
    } else if (response.action === 'settings') {
      await handleSettingsMenu(config);
    }
  }
}

async function handleInteractiveFetch(fetchOptions, config) {
  console.clear();
  renderBanner();
  
  const spinner = ora(chalk.cyan('Fetching news from Google News...')).start();
  try {
    const articles = await fetchNews({
      ...fetchOptions,
      language: config.language,
      country: config.country
    });
    spinner.stop();

    if (!articles || articles.length === 0) {
      console.log(chalk.red('\nNo articles found.'));
      await pressAnyKey();
      return;
    }

    const limit = config.limit || 15;
    const activeArticles = articles.slice(0, limit);

    await showArticleListMenu(activeArticles);
  } catch (err) {
    spinner.stop();
    console.log(chalk.red(`\nError: ${err.message}`));
    await pressAnyKey();
  }
}

async function showArticleListMenu(articles) {
  while (true) {
    console.clear();
    renderBanner();
    
    const choices = articles.map((art, idx) => ({
      title: `${chalk.yellow((idx + 1).toString().padStart(2, ' '))} ${chalk.bold(art.title)} ${chalk.dim(`(${art.source})`)}`,
      value: idx
    }));

    choices.push({ title: chalk.cyan('← Back to Main Menu'), value: -1 });

    const response = await prompts({
      type: 'select',
      name: 'index',
      message: 'Select an article to view details:',
      choices,
      initial: 0
    });

    if (response.index === undefined || response.index === -1) {
      break;
    }

    const article = articles[response.index];
    const userAction = await showArticleDetails(article);
    if (userAction === 'menu') {
      break;
    }
  }
}

async function showArticleDetails(article) {
  while (true) {
    console.clear();
    renderBanner();
    
    console.log(chalk.bold.yellow('\n' + article.title));
    console.log(chalk.green(`Source: ${article.source}`));
    if (article.pubDate) {
      console.log(chalk.dim(`Published: ${article.pubDate.toLocaleString()} (${formatRelativeTime(article.pubDate)})`));
    }
    if (article.snippet) {
      console.log(chalk.white(`\nSnippet: ${article.snippet}`));
    }
    console.log(chalk.blue(`\nLink: ${article.link}\n`));

    const response = await prompts({
      type: 'select',
      name: 'action',
      message: 'What would you like to do?',
      choices: [
        { title: '🌐 Open in Web Browser', value: 'open' },
        { title: '← Go Back to List', value: 'back' },
        { title: '🏠 Return to Main Menu', value: 'menu' }
      ]
    });

    if (response.action === 'open') {
      const spinner = ora(chalk.cyan('Opening browser...')).start();
      try {
        await open(article.link);
        spinner.succeed(chalk.green('Opened successfully.'));
      } catch (err) {
        spinner.fail(chalk.red(`Failed to open browser: ${err.message}`));
      }
      await pressAnyKey();
    } else {
      return response.action;
    }
  }
}

async function handleTopicMenu(config) {
  console.clear();
  renderBanner();
  
  const choices = Object.entries(TOPICS).map(([key, value]) => ({
    title: value.name,
    value: key
  }));
  
  choices.push({ title: '← Back to Main Menu', value: 'back' });

  const response = await prompts({
    type: 'select',
    name: 'topic',
    message: 'Select a news category:',
    choices
  });

  if (!response.topic || response.topic === 'back') {
    return;
  }

  await handleInteractiveFetch({ type: 'topic', topic: response.topic }, config);
}

async function handleSearchMenu(config) {
  console.clear();
  renderBanner();
  
  const response = await prompts({
    type: 'text',
    name: 'query',
    message: 'Enter search keywords:',
    validate: value => value.trim().length > 0 ? true : 'Please enter at least one word to search.'
  });

  if (!response.query) {
    return;
  }

  await handleInteractiveFetch({ type: 'search', query: response.query }, config);
}

async function handleSettingsMenu(config) {
  console.clear();
  renderBanner();
  console.log(chalk.bold('\n⚙️ Preferences Configuration\n'));
  console.log(`Current settings: Language: ${chalk.cyan(config.language)}, Country: ${chalk.cyan(config.country)}, Limit: ${chalk.cyan(config.limit)}`);
  console.log();

  const response = await prompts([
    {
      type: 'text',
      name: 'language',
      message: 'Enter default Language code (e.g., en, es, fr):',
      initial: config.language,
      validate: value => value.trim().length === 2 ? true : 'Must be a 2-letter language code'
    },
    {
      type: 'text',
      name: 'country',
      message: 'Enter default Country code (e.g., US, IN, GB):',
      initial: config.country,
      validate: value => value.trim().length === 2 ? true : 'Must be a 2-letter country code'
    },
    {
      type: 'number',
      name: 'limit',
      message: 'Enter default article limit:',
      initial: config.limit,
      validate: value => (value > 0 && value <= 100) ? true : 'Limit must be between 1 and 100'
    }
  ]);

  if (response.language && response.country && response.limit !== undefined) {
    const success = saveConfig({
      language: response.language.trim().toLowerCase(),
      country: response.country.trim().toUpperCase(),
      limit: response.limit
    });

    if (success) {
      console.log(chalk.green('\nSettings saved successfully!'));
    } else {
      console.log(chalk.red('\nFailed to save settings file.'));
    }
  } else {
    console.log(chalk.yellow('\nSettings modification cancelled.'));
  }
  await pressAnyKey();
}

async function runCliMode(options) {
  const config = loadConfig();
  const language = options.language || config.language;
  const country = options.country || config.country;
  const limit = options.limit ? parseInt(options.limit, 10) : config.limit;
  
  let fetchOptions = { type: 'top' };
  
  if (options.search) {
    fetchOptions = { type: 'search', query: options.search };
  } else if (options.topic) {
    fetchOptions = { type: 'topic', topic: options.topic };
  }

  // Handle JSON output mode
  if (options.json) {
    try {
      const articles = await fetchNews({ ...fetchOptions, language, country });
      console.log(JSON.stringify(articles.slice(0, limit), null, 2));
    } catch (err) {
      console.error(JSON.stringify({ error: err.message }));
      process.exit(1);
    }
    return;
  }

  // Regular formatted text output mode
  const spinner = ora(chalk.cyan('Fetching news...')).start();
  try {
    const articles = await fetchNews({ ...fetchOptions, language, country });
    spinner.stop();

    if (!articles || articles.length === 0) {
      console.log(chalk.yellow('No articles found matching the criteria.'));
      return;
    }

    const activeArticles = articles.slice(0, limit);
    console.log(chalk.bold.green(`\nGoogle News - ${fetchOptions.type === 'search' ? `Search for "${options.search}"` : fetchOptions.type === 'topic' ? `Topic: ${options.topic}` : 'Top Headlines'}\n`));

    activeArticles.forEach((art, idx) => {
      const indexStr = `${idx + 1}.`.padEnd(4);
      console.log(`${chalk.yellow(indexStr)}${chalk.bold(art.title)}`);
      const dateStr = art.pubDate ? ` | ${formatRelativeTime(art.pubDate)}` : '';
      console.log(`    ${chalk.green(art.source)}${chalk.dim(dateStr)}`);
      console.log(`    ${chalk.blue.underline(art.link)}`);
      console.log();
    });
  } catch (err) {
    spinner.stop();
    console.error(chalk.red(`Error: ${err.message}`));
    process.exit(1);
  }
}

async function main() {
  if (options.settings) {
    const config = loadConfig();
    await handleSettingsMenu(config);
    process.exit(0);
  }

  const hasActionOption = options.search || options.topic || options.json;
  const hasFilterOption = options.language || options.country || options.limit;

  if (hasActionOption || hasFilterOption) {
    await runCliMode(options);
  } else {
    await startInteractiveMode();
  }
}

main().catch(err => {
  console.error(chalk.red(`Fatal Error: ${err.message}`));
  process.exit(1);
});
