import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '1mb' }));

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiClient;
}

const VALID_VERDICT_CUES = new Set([
  'supported',
  'needs_context',
  'disputed',
  'unverified',
]);

app.post('/api/analyze-claim', async (req: Request, res: Response) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const sourceUrl =
      typeof req.body?.sourceUrl === 'string' ? req.body.sourceUrl.trim() : '';

    if (title.length < 8) {
      res.status(400).json({
        error: 'Please enter a claim headline of at least 8 characters before running analysis.',
      });
      return;
    }

    if (sourceUrl) {
      try {
        const parsed = new URL(sourceUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          res.status(400).json({
            error: 'Source URL must begin with http:// or https://.',
          });
          return;
        }
      } catch {
        res.status(400).json({
          error: 'Please provide a valid source URL or leave the field blank.',
        });
        return;
      }
    }

    const ai = getAiClient();

    const promptParts = [
      `Analyze the following submitted news claim for a crowdsourced fact-checking newsroom.`,
      `Claim headline: ${title}`,
    ];
    if (description) {
      promptParts.push(`Additional context provided by submitter: ${description}`);
    }
    if (sourceUrl) {
      promptParts.push(`Submitted source URL (metadata reference only): ${sourceUrl}`);
    }
    promptParts.push(
      `Return a concise, objective editorial brief with: (1) a neutral 2-3 sentence summary explaining what is being asserted, (2) 3 to 5 concise topic tags in Title Case (1-2 words each), (3) a preliminary verdictCue strictly matching one of "supported", "needs_context", "disputed", or "unverified" (be conservative — use "needs_context" or "unverified" whenever hard primary evidence is absent or ambiguous), (4) a 1-2 sentence verdictReason explaining why that preliminary cue applies without claiming certainty, and (5) 3 specific, checkable verification questions a human fact-checker should investigate.`
    );

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a careful editorial fact-checking research assistant. Be strictly neutral, concise, and transparent about uncertainty. Never fabricate citations, dates, statistics, or URLs. Output valid JSON strictly adhering to the provided schema.',
      input: promptParts.join('\n\n'),
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: {
              type: 'string',
              description: 'Neutral 2-3 sentence summary of the claim and what it asserts.',
            },
            tags: {
              type: 'array',
              items: { type: 'string' },
              description: '3 to 5 concise Title Case topic tags (1-2 words each).',
            },
            verdictCue: {
              type: 'string',
              enum: ['supported', 'needs_context', 'disputed', 'unverified'],
              description: 'Preliminary editorial verdict cue based only on plausibility and framing.',
            },
            verdictReason: {
              type: 'string',
              description: '1-2 concise sentences explaining the preliminary verdict cue.',
            },
            keyQuestions: {
              type: 'array',
              items: { type: 'string' },
              description: '3 specific verification questions a fact-checker should check.',
            },
          },
          required: ['summary', 'tags', 'verdictCue', 'verdictReason', 'keyQuestions'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({
        error: 'The AI analysis service returned an empty response. Please try again.',
      });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      summary?: unknown;
      tags?: unknown;
      verdictCue?: unknown;
      verdictReason?: unknown;
      keyQuestions?: unknown;
    };

    const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
    const verdictReason =
      typeof parsed.verdictReason === 'string' ? parsed.verdictReason.trim() : '';
    const verdictCue =
      typeof parsed.verdictCue === 'string' && VALID_VERDICT_CUES.has(parsed.verdictCue)
        ? parsed.verdictCue
        : 'unverified';
    const tags = Array.isArray(parsed.tags)
      ? parsed.tags
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter((item) => item.length > 0 && item.length <= 28)
          .slice(0, 6)
      : [];
    const keyQuestions = Array.isArray(parsed.keyQuestions)
      ? parsed.keyQuestions
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter((item) => item.length > 0)
          .slice(0, 4)
      : [];

    if (!summary || !verdictReason) {
      res.status(502).json({
        error: 'The AI analysis returned an incomplete brief. Please retry.',
      });
      return;
    }

    res.json({
      summary,
      tags,
      verdictCue,
      verdictReason,
      keyQuestions,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error during analysis.';
    console.error('Error in /api/analyze-claim:', message);

    if (message.includes('GEMINI_API_KEY')) {
      res.status(503).json({
        error: 'AI analysis is unavailable because the API key is not configured in Settings > Secrets.',
      });
      return;
    }

    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'AI analysis rate limit reached. Please wait a moment and try again.',
      });
      return;
    }

    if (message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
      res.status(401).json({
        error: 'The configured Gemini API key could not be verified. Please check Settings > Secrets.',
      });
      return;
    }

    res.status(500).json({
      error: 'Unable to analyze this claim right now. Please try again in a moment.',
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VeriPress server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
