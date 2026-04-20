import chalk from 'chalk';
import ora from 'ora';
import { table } from 'table';
import { fullSerp } from '../serpapi.js';
import { exportGap } from '../export.js';

function extractDomain(url) {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return '';
  }
}

function rankForDomain(results, domain) {
  const idx = results.findIndex(r => extractDomain(r.link || '').includes(domain));
  return idx === -1 ? null : idx + 1;
}

function opportunityScore(yourRank, bestCompetitorRank) {
  if (yourRank === null && bestCompetitorRank !== null && bestCompetitorRank <= 5) return 'HIGH';
  if (yourRank === null && bestCompetitorRank !== null) return 'MEDIUM';
  if (yourRank === null) return 'LOW';
  if (bestCompetitorRank === null) return 'NICHE';
  if (yourRank > bestCompetitorRank + 3) return 'HIGH';
  if (yourRank > bestCompetitorRank) return 'MEDIUM';
  return 'LEADING';
}

const scoreColor = s => ({
  HIGH: chalk.red.bold(s),
  MEDIUM: chalk.yellow(s),
  LOW: chalk.dim(s),
  NICHE: chalk.blue(s),
  LEADING: chalk.green(s),
}[s] || s);

export async function gapCommand(yourDomain, keywords, options) {
  const competitors = options.competitors
    ? options.competitors.split(',').map(s => s.trim())
    : [];

  console.log(chalk.bold.cyan(`\n📈 Gap Analysis for: ${yourDomain}\n`));
  console.log(chalk.dim(`Keywords: ${keywords.join(', ')}`));
  if (competitors.length) console.log(chalk.dim(`Competitors: ${competitors.join(', ')}`));
  console.log();

  const reqCount = keywords.length;
  if (reqCount > 5) {
    console.log(chalk.yellow(`⚠️  Warning: This will use ${reqCount} SerpAPI requests.`));
  } else {
    console.log(chalk.yellow(`Using ${reqCount} SerpAPI request${reqCount > 1 ? 's' : ''}.`));
  }
  console.log();

  const results = [];

  for (const kw of keywords) {
    const spinner = ora(`Fetching SERP for "${kw}"...`).start();
    let data;
    try {
      data = await fullSerp(kw);
      spinner.succeed(`Fetched: "${kw}"`);
    } catch (err) {
      spinner.fail(`Failed: "${kw}"`);
      console.error(chalk.red(err.message));
      process.exit(1);
    }

    const organic = data.organic_results || [];
    const yourRank = rankForDomain(organic, yourDomain);

    let topCompetitor = null;
    let competitorRank = null;

    if (competitors.length > 0) {
      for (const comp of competitors) {
        const rank = rankForDomain(organic, comp);
        if (rank !== null && (competitorRank === null || rank < competitorRank)) {
          topCompetitor = comp;
          competitorRank = rank;
        }
      }
    } else {
      const top = organic.slice(0, 10);
      const domainRanks = {};
      top.forEach((r, i) => {
        const d = extractDomain(r.link || '');
        if (d && !d.includes(yourDomain)) domainRanks[d] = i + 1;
      });
      const sorted = Object.entries(domainRanks).sort((a, b) => a[1] - b[1]);
      if (sorted.length) {
        [topCompetitor, competitorRank] = sorted[0];
      }
    }

    results.push({
      keyword: kw,
      yourRank: yourRank ?? 'Not ranked',
      topCompetitor: topCompetitor ?? 'N/A',
      competitorRank: competitorRank ?? 'N/A',
      opportunity: opportunityScore(yourRank, competitorRank),
    });
  }

  console.log();

  const tableData = [
    [chalk.bold('Keyword'), chalk.bold('Your Rank'), chalk.bold('Top Competitor'), chalk.bold('Comp. Rank'), chalk.bold('Opportunity')],
    ...results.map(r => [
      r.keyword,
      r.yourRank === 'Not ranked' ? chalk.dim('Not ranked') : chalk.cyan(r.yourRank),
      chalk.green(r.topCompetitor),
      r.competitorRank === 'N/A' ? chalk.dim('N/A') : chalk.yellow(r.competitorRank),
      scoreColor(r.opportunity),
    ]),
  ];

  console.log(table(tableData, {
    columns: { 0: { width: 30, wrapWord: true }, 1: { width: 12 }, 2: { width: 25 }, 3: { width: 12 }, 4: { width: 12 } },
    border: { topBody: '─', topJoin: '┬', topLeft: '╭', topRight: '╮',
               bottomBody: '─', bottomJoin: '┴', bottomLeft: '╰', bottomRight: '╯',
               bodyLeft: '│', bodyRight: '│', bodyJoin: '│',
               joinBody: '─', joinLeft: '├', joinRight: '┤', joinJoin: '┼' },
  }));

  console.log(chalk.bold('Opportunity Score Key:'));
  console.log(`  ${chalk.red.bold('HIGH')}    — competitor ranks well, you don't`);
  console.log(`  ${chalk.yellow('MEDIUM')}  — competitor ranks, you're absent`);
  console.log(`  ${chalk.dim('LOW')}     — neither ranks strongly`);
  console.log(`  ${chalk.blue('NICHE')}   — you rank, no competitor found`);
  console.log(`  ${chalk.green('LEADING')} — you outrank competitors`);
  console.log();

  if (options.export) {
    const exportRows = results.map(r => ({
      keyword: r.keyword,
      yourRank: r.yourRank,
      topCompetitor: r.topCompetitor,
      competitorRank: r.competitorRank,
      opportunity: r.opportunity,
    }));
    const file = await exportGap(keywords[0], exportRows);
    console.log(chalk.green(`Exported to: ${file}`));
  }
}
