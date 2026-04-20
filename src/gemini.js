import { GoogleGenerativeAI } from '@google/generative-ai';

function getClient() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    console.error('Error: GEMINI_API_KEY environment variable is not set.');
    console.error('Get your free key at: https://aistudio.google.com/apikey');
    process.exit(1);
  }
  return new GoogleGenerativeAI(key);
}

export async function clusterKeywords(keywords) {
  const genAI = getClient();
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `You are a keyword research expert. Group the following keywords by topic and search intent.

Search intent types:
- informational: user wants to learn something
- commercial: user is researching before buying
- transactional: user wants to take action / buy
- navigational: user is looking for a specific site/page

Keywords:
${keywords.map((k, i) => `${i + 1}. ${k}`).join('\n')}

Respond ONLY with valid JSON in this exact format, no markdown, no explanation:
{
  "clusters": [
    {
      "name": "cluster topic name",
      "intent": "informational|commercial|transactional|navigational",
      "rationale": "one sentence explaining why these keywords share this intent",
      "keywords": ["keyword1", "keyword2"]
    }
  ]
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text().trim();

  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Gemini did not return valid JSON');

  return JSON.parse(jsonMatch[0]);
}
