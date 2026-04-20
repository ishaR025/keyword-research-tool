# cuebo-kw

Keyword research CLI — expand, SERP analysis, gap analysis, and AI-powered clustering.

## Setup

```bash
cd cuebo-kw
npm install
cp .env.example .env
# Edit .env and add your API keys
chmod +x src/index.js
npm link   # or: node src/index.js <command>
```

## API Keys

| Key | Where to get it | Cost |
|-----|----------------|------|
| `SERPAPI_KEY` | [serpapi.com](https://serpapi.com) | Free tier: 100 req/month |
| `GEMINI_API_KEY` | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | Free tier |

Add them to a `.env` file in your project root:

```
SERPAPI_KEY=your_key_here
GEMINI_API_KEY=your_key_here
```

## Commands

### `expand <keyword>`

Fetch autocomplete suggestions and related searches for a keyword.  
**Uses 2 SerpAPI requests.**

```bash
cuebo-kw expand "content marketing"
cuebo-kw expand "seo tools" --export
```

### `serp <keyword>`

Analyze SERP features (Answer Box, PAA, Shopping, etc.) and top 10 organic results with dominant domain breakdown.  
**Uses 1 SerpAPI request.**

```bash
cuebo-kw serp "best crm software"
cuebo-kw serp "keyword research tool" --export
```

### `gap <your-domain> <keyword1> "keyword two" ...`

Compare your domain's rankings against competitors across multiple keywords with opportunity scoring.  
**Uses 1 SerpAPI request per keyword.**

```bash
cuebo-kw gap cuebo.ai "seo software" "keyword tool" "rank tracker"
cuebo-kw gap cuebo.ai "content marketing" --competitors ahrefs.com,semrush.com --export
```

Opportunity scores:
- **HIGH** — competitor ranks in top 5, you don't
- **MEDIUM** — competitor ranks, you're absent
- **LOW** — neither ranks strongly
- **NICHE** — you rank, no competitor found
- **LEADING** — you outrank competitors

### `cluster <keyword1> "keyword two" ... [--file keywords.txt]`

Group keywords by topic and search intent using Google Gemini AI.  
**Zero SerpAPI requests** — Gemini only.

```bash
cuebo-kw cluster "best crm" "crm software" "crm for startups" "buy crm" "crm pricing"
cuebo-kw cluster --file keywords.txt --export
cuebo-kw cluster "what is seo" "seo guide" "seo tools" "seo agency near me" --export
```

Intent types: `informational` / `commercial` / `transactional` / `navigational`

## Export

All commands support `--export` to save results as CSV in `./output/` with timestamped filenames:

```
output/expand-2026-04-20T10-30-00.csv
output/serp-2026-04-20T10-31-00.csv
output/gap-2026-04-20T10-32-00.csv
output/cluster-2026-04-20T10-33-00.csv
```

## SerpAPI Budget

The free tier gives 100 requests/month. Approximate costs per command:

| Command | Requests |
|---------|----------|
| `expand` | 2 |
| `serp` | 1 |
| `gap` | 1 per keyword |
| `cluster` | 0 |

Commands using more than 5 requests will warn you upfront.
