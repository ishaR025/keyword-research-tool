import { createObjectCsvWriter } from 'csv-writer';
import { mkdirSync } from 'fs';
import { join } from 'path';

function outputDir() {
  const dir = join(process.cwd(), 'output');
  mkdirSync(dir, { recursive: true });
  return dir;
}

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
}

export async function exportExpand(keyword, rows) {
  const file = join(outputDir(), `expand-${timestamp()}.csv`);
  const writer = createObjectCsvWriter({
    path: file,
    header: [
      { id: 'keyword', title: 'Keyword' },
      { id: 'source', title: 'Source' },
    ],
  });
  await writer.writeRecords(rows);
  return file;
}

export async function exportSerp(keyword, organic, paa) {
  const file = join(outputDir(), `serp-${timestamp()}.csv`);
  const writer = createObjectCsvWriter({
    path: file,
    header: [
      { id: 'rank', title: 'Rank' },
      { id: 'title', title: 'Title' },
      { id: 'url', title: 'URL' },
      { id: 'domain', title: 'Domain' },
      { id: 'snippet', title: 'Snippet' },
    ],
  });
  await writer.writeRecords(organic);
  return file;
}

export async function exportGap(keyword, rows) {
  const file = join(outputDir(), `gap-${timestamp()}.csv`);
  const writer = createObjectCsvWriter({
    path: file,
    header: [
      { id: 'keyword', title: 'Keyword' },
      { id: 'yourRank', title: 'Your Rank' },
      { id: 'topCompetitor', title: 'Top Competitor' },
      { id: 'competitorRank', title: 'Competitor Rank' },
      { id: 'opportunity', title: 'Opportunity Score' },
    ],
  });
  await writer.writeRecords(rows);
  return file;
}

export async function exportCluster(rows) {
  const file = join(outputDir(), `cluster-${timestamp()}.csv`);
  const writer = createObjectCsvWriter({
    path: file,
    header: [
      { id: 'keyword', title: 'Keyword' },
      { id: 'cluster', title: 'Cluster' },
      { id: 'intent', title: 'Intent' },
      { id: 'priority', title: 'Priority' },
      { id: 'funnel_stage', title: 'Funnel Stage' },
      { id: 'rationale', title: 'Rationale' },
    ],
  });
  await writer.writeRecords(rows);
  return file;
}
