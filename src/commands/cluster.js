import chalk from 'chalk';
import ora from 'ora';
import { readFileSync } from 'fs';
import { clusterKeywords } from '../gemini.js';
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

function colorIntent(intent) {
  const fn = intentColors[intent] || chalk.white;
  const icon = intentIcons[intent] || '•';
  return `${icon} ${fn(intent)}`;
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
  console.log(chalk.green('\nUsing Gemini API — zero SerpAPI requests.\n'));

  const spinner = ora('Sending keywords to Gemini for clustering...').start();
  let result;

  try {
    result = await clusterKeywords(unique);
    spinner.succeed('Clustering complete.');
  } catch (err) {
    spinner.fail('Gemini API request failed.');
    console.error(chalk.red(err.message));
    process.exit(1);
  }

  const clusters = result.clusters || [];

  if (clusters.length === 0) {
    console.log(chalk.yellow('No clusters returned by Gemini.'));
    return;
  }

  console.log();

  for (const cluster of clusters) {
    const intentDisplay = colorIntent((cluster.intent || 'unknown').toLowerCase());
    console.log(chalk.bold.white(`━━ ${cluster.name} `) + `[${intentDisplay}${chalk.bold.white(']')}`);
    console.log(chalk.dim(`   ${cluster.rationale}`));
    console.log();
    cluster.keywords.forEach(kw => console.log(`   ${chalk.cyan('›')} ${kw}`));
    console.log();
  }

  const unclustered = unique.filter(kw =>
    !clusters.some(c => c.keywords.map(k => k.toLowerCase()).includes(kw.toLowerCase()))
  );

  if (unclustered.length > 0) {
    console.log(chalk.bold.yellow('━━ Unclustered Keywords'));
    unclustered.forEach(kw => console.log(`   ${chalk.dim('›')} ${kw}`));
    console.log();
  }

  console.log(chalk.bold(`Summary: ${clusters.length} clusters across ${unique.length} keywords`));
  console.log();

  if (options.export) {
    const rows = [];
    for (const cluster of clusters) {
      for (const kw of cluster.keywords) {
        rows.push({
          keyword: kw,
          cluster: cluster.name,
          intent: cluster.intent,
          rationale: cluster.rationale,
        });
      }
    }
    const file = await exportCluster(rows);
    console.log(chalk.green(`Exported to: ${file}`));
  }
}
