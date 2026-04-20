#!/usr/bin/env node

import 'dotenv/config';
import { program } from 'commander';
import chalk from 'chalk';
import { expandCommand } from './commands/expand.js';
import { serpCommand } from './commands/serp.js';
import { gapCommand } from './commands/gap.js';
import { clusterCommand } from './commands/cluster.js';

program
  .name('cuebo-kw')
  .description(chalk.bold('Keyword research CLI') + ' — expand, SERP analysis, gap analysis, AI clustering')
  .version('1.0.0');

program
  .command('expand <keyword>')
  .description('Expand a keyword with autocomplete suggestions and related searches')
  .option('--export', 'Export results to CSV in ./output/')
  .addHelpText('after', `
Examples:
  $ cuebo-kw expand "content marketing"
  $ cuebo-kw expand "seo tools" --export

Uses 2 SerpAPI requests: one for autocomplete, one for related searches.`)
  .action((keyword, options) => expandCommand(keyword, options));

program
  .command('serp <keyword>')
  .description('Analyze SERP features and top 10 results for a keyword')
  .option('--export', 'Export results to CSV in ./output/')
  .addHelpText('after', `
Examples:
  $ cuebo-kw serp "best crm software"
  $ cuebo-kw serp "keyword research tool" --export

Uses 1 SerpAPI request.`)
  .action((keyword, options) => serpCommand(keyword, options));

program
  .command('gap <your-domain> [keywords...]')
  .description('Identify ranking gaps between your domain and competitors')
  .option('--competitors <domains>', 'Comma-separated competitor domains to track (e.g. ahrefs.com,semrush.com)')
  .option('--export', 'Export results to CSV in ./output/')
  .addHelpText('after', `
Examples:
  $ cuebo-kw gap cuebo.ai "seo software" "keyword tool" "rank tracker"
  $ cuebo-kw gap cuebo.ai "content marketing" --competitors ahrefs.com,semrush.com --export

Uses 1 SerpAPI request per keyword. You will be warned if more than 5 requests are needed.`)
  .action((yourDomain, keywords, options) => {
    if (keywords.length === 0) {
      console.error(chalk.red('Error: Provide at least one keyword after the domain.'));
      process.exit(1);
    }
    gapCommand(yourDomain, keywords, options);
  });

program
  .command('cluster [keywords...]')
  .description('AI-powered keyword clustering by topic and search intent (uses Gemini, zero SerpAPI)')
  .option('--file <path>', 'Read keywords from a text file (one per line)')
  .option('--export', 'Export clusters to CSV in ./output/')
  .addHelpText('after', `
Examples:
  $ cuebo-kw cluster "best crm" "crm software" "crm for startups" "buy crm" "crm pricing"
  $ cuebo-kw cluster --file keywords.txt --export
  $ cuebo-kw cluster "what is seo" "seo guide" "seo tools" --export

Uses Gemini API only — zero SerpAPI requests.
Get your free Gemini key at: https://aistudio.google.com/apikey`)
  .action((keywords, options) => clusterCommand(keywords, options));

program.addHelpText('after', `
Environment variables:
  SERPAPI_KEY    SerpAPI key (https://serpapi.com)
  GEMINI_API_KEY Google Gemini API key (https://aistudio.google.com/apikey)

Create a .env file in your project root — see .env.example for the format.
`);

program.parse();
