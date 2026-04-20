import { createRequire } from 'module';

const BASE = 'https://serpapi.com/search.json';

function getKey() {
  const key = process.env.SERPAPI_KEY;
  if (!key) {
    console.error('Error: SERPAPI_KEY environment variable is not set.');
    process.exit(1);
  }
  return key;
}

export async function serpSearch(params) {
  const key = getKey();
  const url = new URL(BASE);
  url.searchParams.set('api_key', key);
  url.searchParams.set('hl', 'en');
  url.searchParams.set('gl', 'us');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const res = await fetch(url.toString());
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`SerpAPI error ${res.status}: ${body}`);
  }
  return res.json();
}

export async function autocompleteSearch(keyword) {
  return serpSearch({ engine: 'google_autocomplete', q: keyword });
}

export async function relatedSearch(keyword) {
  return serpSearch({ engine: 'google', q: keyword, num: 10 });
}

export async function fullSerp(keyword) {
  return serpSearch({ engine: 'google', q: keyword, num: 10 });
}
