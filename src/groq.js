import Groq from 'groq-sdk';

function getClient() {
  const key = process.env.GROQ_API_KEY;
  if (!key) {
    console.error('Error: GROQ_API_KEY environment variable is not set.');
    console.error('Get your free key at: https://console.groq.com/keys');
    process.exit(1);
  }
  return new Groq({ apiKey: key });
}

export async function clusterKeywords(keywords) {
  const groq = getClient();

  const prompt = `Keyword research expert for an AI sales roleplay product. Cluster these keywords by topic and intent.

Intent: informational|commercial|transactional|navigational
Funnel: tofu=awareness, mofu=consideration, bofu=decision
Priority: high=directly relevant to AI sales roleplay+strong commercial intent, medium=indirect, low=noise

Keywords: ${keywords.join(', ')}

JSON only, no markdown:
{"clusters":[{"name":"string","intent":"string","rationale":"string","keywords":[{"keyword":"string","priority":"high|medium|low","funnel_stage":"tofu|mofu|bofu"}]}]}`;

  const response = await groq.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.2,
    max_tokens: 3000,
  });

  const text = response.choices[0].message.content.trim();
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Groq did not return valid JSON');

  return JSON.parse(jsonMatch[0]);
}

export async function clusterKeywordsBatched(keywords, batchSize = 20) {
  const batches = [];
  for (let i = 0; i < keywords.length; i += batchSize) {
    batches.push(keywords.slice(i, i + batchSize));
  }

  const allClusters = [];
  for (let i = 0; i < batches.length; i++) {
    if (i > 0) await new Promise(r => setTimeout(r, 12000));
    const result = await clusterKeywords(batches[i]);
    allClusters.push(...(result.clusters || []));
  }

  // Merge clusters with the same name across batches
  const merged = {};
  for (const cluster of allClusters) {
    const key = cluster.name.toLowerCase();
    if (merged[key]) {
      merged[key].keywords.push(...cluster.keywords);
    } else {
      merged[key] = { ...cluster, keywords: [...cluster.keywords] };
    }
  }

  return { clusters: Object.values(merged) };
}
