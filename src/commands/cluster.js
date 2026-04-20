import chalk from 'chalk';
import ora from 'ora';
import { readFileSync } from 'fs';
import { table, getBorderCharacters } from 'table';
import { clusterKeywords, clusterKeywordsBatched } from '../groq.js';
import { exportCluster } from '../export.js';

const intentColors = {
  informational: chalk.blue,
  commercial: chalk.yellow,
  transactional: chalk.green,
  navigational: chalk.magenta,
};

const intentIcons = {
  informational: 'ℹ',
  commercial: '🛒',
  transactional: '💳',
  navigational: '🧭',
};

const priorityColors = {
  high: chalk.green,
  medium: chalk.yellow,
  low: chalk.dim,
};

const funnelColors = {
  tofu: chalk.blue,
  mofu: chalk.yellow,
  bofu: chalk.green,
};

function colorIntent(intent) {
  const fn = intentColors[intent] || chalk.white;
  const icon = intentIcons[intent] || '•';
  return `${icon} ${fn(intent)}`;
}

function colorPriority(priority) {
  const fn = priorityColors[priority] || chalk.white;
  return fn(priority?.toUpperCase() || '—');
}

function colorFunnel(stage) {
  const fn = funnelColors[stage] || chalk.white;
  return fn(stage?.toUpperCase() || '—');
}

function kwText(kw) {
  return typeof kw === 'object' ? kw.keyword : kw;
}

export async function clusterCommand(keywords, options) {
  let allKeywords = [...keywords];

  if (options.file) {
    try {
      const content = readFileSync(options.file, 'utf8');
      const fileKws = content.split('\n').map(l => l.trim()).filter(Boolean);
      allKeywords = [...allKeywords, ...fileKws];
    } catch (err) {
      console.error(chalk.red(`Cannot read file: ${options.file}`));
      process.exit(1);
    }
  }

  const unique = [...new Set(allKeywords.filter(Boolean))];

  if (unique.length === 0) {
    console.error(chalk.red('No keywords provided. Pass keywords as arguments or use --file.'));
    process.exit(1);
  }

  console.log(chalk.bold.cyan(`\n🧠 AI Keyword Clustering\n`));
  console.log(chalk.dim(`Keywords: ${unique.join(', ')}`));
  console.log(chalk.dim(`Total: ${unique.length} keywords`));
  console.log(chalk.green('\nUsing Groq API — zero SerpAPI requests.\n'));

  const useBatching = unique.length > 20;
  const spinner = ora(`Sending keywords to Groq for clustering${useBatching ? ` (${Math.ceil(unique.length / 20)} batches)` : ''}...`).start();
  let result;

  try {
    result = useBatching ? await clusterKeywordsBatched(unique) : await clusterKeywords(unique);
    spinner.succeed('Clustering complete.');
  } catch (err) {
    spinner.fail('Groq API request failed.');
    console.error(chalk.red(err.message));
    process.exit(1);
  }

  const clusters = result.clusters || [];

  if (clusters.length === 0) {
    console.log(chalk.yellow('No clusters returned by Groq.'));
    return;
  }

  console.log();

  const tableRows = [
    [
      chalk.bold('Cluster'),
      chalk.bold('Intent'),
      chalk.bold('Keyword'),
      chalk.bold('Priority'),
      chalk.bold('Funnel'),
      chalk.bold('Rationale'),
    ],
  ];

  for (const cluster of clusters) {
    const intent = (cluster.intent || 'unknown').toLowerCase();
    cluster.keywords.forEach((kw, i) => {
      const keyword = typeof kw === 'object' ? kw.keyword : kw;
      const priority = typeof kw === 'object' ? (kw.priority || '').toLowerCase() : '';
      const funnel = typeof kw === 'object' ? (kw.funnel_stage || '').toLowerCase() : '';
      tableRows.push([
        i === 0 ? chalk.white(cluster.name) : '',
        i === 0 ? colorIntent(intent) : '',
        keyword,
        colorPriority(priority),
        colorFunnel(funnel),
        i === 0 ? chalk.dim(cluster.rationale) : '',
      ]);
    });
  }

  const unclustered = unique.filter(kw =>
    !clusters.some(c => c.keywords.map(k => kwText(k).toLowerCase()).includes(kw.toLowerCase()))
  );

  if (unclustered.length > 0) {
    unclustered.forEach((kw, i) => {
      tableRows.push([
        i === 0 ? chalk.yellow('Unclustered') : '',
        i === 0 ? chalk.dim('—') : '',
        chalk.dim(kw),
        chalk.dim('—'),
        chalk.dim('—'),
        i === 0 ? chalk.dim('Not assigned to any cluster') : '',
      ]);
    });
  }

  console.log(table(tableRows, {
    border: getBorderCharacters('honeywell'),
    columns: [
      { width: 26, wrapWord: true },
      { width: 18, wrapWord: true },
      { width: 34, wrapWord: true },
      { width: 10, wrapWord: true },
      { width: 8, wrapWord: true },
      { width: 38, wrapWord: true },
    ],
    drawHorizontalLine: (index, size) => index === 0 || index === 1 || index === size,
  }));

  console.log(chalk.bold(`Summary: ${clusters.length} clusters across ${unique.length} keywords`));
  console.log();

  if (options.export) {
    const exportRows = [];
    for (const cluster of clusters) {
      for (const kw of cluster.keywords) {
        const keyword = typeof kw === 'object' ? kw.keyword : kw;
        const priority = typeof kw === 'object' ? kw.priority : '';
        const funnel_stage = typeof kw === 'object' ? kw.funnel_stage : '';
        exportRows.push({
          keyword,
          cluster: cluster.name,
          intent: cluster.intent,
          priority,
          funnel_stage,
          rationale: cluster.rationale,
        });
      }
    }
    const file = await exportCluster(exportRows);
    console.log(chalk.green(`Exported to: ${file}`));
  }
}
