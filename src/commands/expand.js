import chalk from 'chalk';
import ora from 'ora';
import { table } from 'table';
import { autocompleteSearch, relatedSearch } from '../serpapi.js';
import { exportExpand } from '../export.js';

export async function expandCommand(keyword, options) {
  console.log(chalk.bold.cyan(`\n🔍 Expanding: "${keyword}"\n`));
  console.log(chalk.yellow('Using 2 SerpAPI requests.\n'));

  const spinner = ora('Fetching autocomplete suggestions...').start();

  let autocomplete, related;

  try {
    autocomplete = await autocompleteSearch(keyword);
    spinner.text = 'Fetching related searches...';
    related = await relatedSearch(keyword);
    spinner.succeed('Data fetched.');
  } catch (err) {
    spinner.fail('API request failed.');
    console.error(chalk.red(err.message));
    process.exit(1);
  }

  const suggestions = (autocomplete.suggestions || []).map(s => ({
    keyword: s.value,
    source: 'Autocomplete',
  }));

  const relatedSearches = (related.related_searches || []).map(r => ({
    keyword: r.query,
    source: 'Related Searches',
  }));

  const allRows = [...suggestions, ...relatedSearches];

  if (allRows.length === 0) {
    console.log(chalk.yellow('No suggestions found.'));
    return;
  }

  const tableData = [
    [chalk.bold('Keyword'), chalk.bold('Source')],
    ...allRows.map(r => [r.keyword, chalk.dim(r.source)]),
  ];

  console.log(table(tableData, {
    border: { topBody: '─', topJoin: '┬', topLeft: '╭', topRight: '╮',
               bottomBody: '─', bottomJoin: '┴', bottomLeft: '╰', bottomRight: '╯',
               bodyLeft: '│', bodyRight: '│', bodyJoin: '│',
               joinBody: '─', joinLeft: '├', joinRight: '┤', joinJoin: '┼' },
    columnDefault: { wrapWord: true, width: 50 },
  }));

  const paa = related.related_questions || [];
  if (paa.length > 0) {
    console.log(chalk.bold.magenta('People Also Ask:'));
    paa.forEach(q => console.log(chalk.dim('  •'), q.question));
    console.log();
  }

  console.log(chalk.green(`Total suggestions: ${allRows.length}`));

  if (options.export) {
    const file = await exportExpand(keyword, allRows);
    console.log(chalk.green(`\nExported to: ${file}`));
  }
}
