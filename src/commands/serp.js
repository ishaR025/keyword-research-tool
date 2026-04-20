import chalk from 'chalk';
import ora from 'ora';
import { table } from 'table';
import { fullSerp } from '../serpapi.js';
import { exportSerp } from '../export.js';

function extractDomain(url) {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return url;
  }
}

function detectFeatures(data) {
  const features = [];
  if (data.answer_box) features.push('Answer Box');
  if (data.knowledge_graph) features.push('Knowledge Graph');
  if (data.related_questions?.length) features.push('People Also Ask');
  if (data.shopping_results?.length) features.push('Shopping');
  if (data.local_results?.length) features.push('Local Pack');
  if (data.top_stories?.length) features.push('Top Stories');
  if (data.inline_images?.length) features.push('Images');
  if (data.inline_videos?.length) features.push('Videos');
  return features;
}

export async function serpCommand(keyword, options) {
  console.log(chalk.bold.cyan(`\n📊 SERP Analysis: "${keyword}"\n`));
  console.log(chalk.yellow('Using 1 SerpAPI request.\n'));

  const spinner = ora('Fetching SERP data...').start();
  let data;

  try {
    data = await fullSerp(keyword);
    spinner.succeed('SERP data fetched.');
  } catch (err) {
    spinner.fail('API request failed.');
    console.error(chalk.red(err.message));
    process.exit(1);
  }

  const features = detectFeatures(data);
  if (features.length > 0) {
    console.log(chalk.bold.yellow('SERP Features Detected:'));
    features.forEach(f => console.log(chalk.dim('  ✓'), chalk.yellow(f)));
    console.log();
  }

  const organic = (data.organic_results || []).slice(0, 10).map((r, i) => ({
    rank: i + 1,
    title: r.title || '',
    url: r.link || '',
    domain: extractDomain(r.link || ''),
    snippet: (r.snippet || '').slice(0, 100),
  }));

  if (organic.length === 0) {
    console.log(chalk.yellow('No organic results found.'));
    return;
  }

  const tableData = [
    [chalk.bold('#'), chalk.bold('Title'), chalk.bold('Domain'), chalk.bold('Snippet')],
    ...organic.map(r => [
      chalk.cyan(r.rank),
      r.title.slice(0, 45),
      chalk.green(r.domain),
      chalk.dim(r.snippet),
    ]),
  ];

  console.log(table(tableData, {
    columns: { 0: { width: 3 }, 1: { width: 45 }, 2: { width: 28 }, 3: { width: 50, wrapWord: true } },
    border: { topBody: '─', topJoin: '┬', topLeft: '╭', topRight: '╮',
               bottomBody: '─', bottomJoin: '┴', bottomLeft: '╰', bottomRight: '╯',
               bodyLeft: '│', bodyRight: '│', bodyJoin: '│',
               joinBody: '─', joinLeft: '├', joinRight: '┤', joinJoin: '┼' },
  }));

  const domainCounts = {};
  organic.forEach(r => { domainCounts[r.domain] = (domainCounts[r.domain] || 0) + 1; });
  const dominant = Object.entries(domainCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);

  console.log(chalk.bold.magenta('Dominant Domains:'));
  dominant.forEach(([domain, count]) =>
    console.log(`  ${chalk.green(domain)} — ${count} result${count > 1 ? 's' : ''}`)
  );
  console.log();

  const paa = data.related_questions || [];
  if (paa.length > 0) {
    console.log(chalk.bold.magenta('People Also Ask:'));
    paa.slice(0, 8).forEach(q => console.log(chalk.dim('  •'), q.question));
    console.log();
  }

  if (options.export) {
    const file = await exportSerp(keyword, organic, paa);
    console.log(chalk.green(`Exported to: ${file}`));
  }
}
