import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import mammoth from 'mammoth';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const app = express();
app.use(express.json({ limit: '25mb' }));

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function convertToDirectUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const driveMatch =
    trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (trimmed.includes('drive.google.com') && driveMatch) {
    return `https://drive.usercontent.google.com/download?id=${driveMatch[1]}&export=download&confirm=t`;
  }
  if (trimmed.includes('github.com') && trimmed.includes('/blob/')) {
    return trimmed
      .replace('github.com', 'raw.githubusercontent.com')
      .replace('/blob/', '/');
  }
  if (trimmed.includes('dropbox.com')) {
    try {
      const u = new URL(trimmed);
      u.searchParams.set('dl', '1');
      return u.toString();
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

function validateSafeHttpsUrl(rawUrl: string): URL {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS URLs are allowed');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('172.')
  ) {
    throw new Error('Private host URLs are not allowed');
  }
  return parsed;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Server-side proxy for inspecting/fetching external JSON/CSV question banks
app.post('/api/external-bank/fetch', async (req, res) => {
  try {
    const rawUrl = String(req.body?.url || '').trim();
    if (!rawUrl) {
      res.status(400).json({ error: 'الرابط مطلوب' });
      return;
    }
    const directUrl = convertToDirectUrl(rawUrl);
    const parsed = validateSafeHttpsUrl(directUrl);

    const response = await fetch(parsed.toString(), {
      redirect: 'follow',
      headers: { Accept: 'application/json,text/csv,text/plain,*/*' },
    });

    if (!response.ok) {
      res.status(502).json({ error: `تعذر تحميل الملف (${response.status})` });
      return;
    }

    const contentType = response.headers.get('content-type') || '';
    const text = await response.text();
    if (text.length > 20 * 1024 * 1024) {
      res.status(413).json({ error: 'حجم الملف أكبر من الحد المسموح (20MB)' });
      return;
    }

    res.json({ directUrl, contentType, text });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'تعذر قراءة الرابط الخارجي',
    });
  }
});

// Word AI Vault: extract text from .docx and generate Iraqi curriculum verbal/theory questions via Gemini
app.post('/api/word-ai/extract', async (req, res) => {
  try {
    const { fileName, base64Data, subjectId, chapter, maxQuestions = 10 } = req.body || {};
    if (!base64Data || typeof base64Data !== 'string') {
      res.status(400).json({ error: 'بيانات ملف Word مطلوبة' });
      return;
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length > 15 * 1024 * 1024) {
      res.status(413).json({ error: 'حجم ملف Word يتجاوز 15MB' });
      return;
    }

    const extracted = await mammoth.extractRawText({ buffer });
    const rawText = (extracted.value || '').trim();
    if (!rawText || rawText.length < 30) {
      res.status(400).json({ error: 'لم يتم العثور على نص كافٍ داخل الملف' });
      return;
    }

    // Split text into rough chapter chunks if headings exist
    const chaptersFound = rawText
      .split(/\n+/)
      .filter((line) => /الفصل|الوحدة|الدرس|Unit|Chapter/i.test(line))
      .slice(0, 12);

    const snippet = rawText.slice(0, 18000);
    const ai = getGeminiClient();
    const targetCount = Math.min(Math.max(Number(maxQuestions) || 10, 3), 25);

    const systemInstruction = `أنت خبير تربوي في المنهج العراقي للصف الثالث متوسط.
استخرج أسئلة كلامية/نظرية فقط من النص المرفق بدون أي معادلات رياضية معقدة أو رسومات.
اختر أنواعاً مناسبة من: MCQ, TRUE_FALSE, DEFINE, EXPLAIN, ENUMERATE, LOCATION, FUNCTION, FILL_BLANK, COMPARE, SHORT_ANSWER.
يجب أن تكون جميع الأسئلة والأجوبة والشرح باللغة العربية الفصيحة الواضحة (أو الإنكليزية لمادة اللغة الإنكليزية فقط).
أعد الإجابة كمصفوفة JSON مطابقة للمخطط المطلوب فقط.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: `اسم الملف: ${fileName || 'ملف.docx'}
المادة: ${subjectId || 'arabic'}
الفصل الافتراضي: ${chapter || 'الفصل الأول'}
المطلوب: استخراج ${targetCount} سؤالاً كلامياً دقيقاً من النص التالي:

${snippet}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  type: {
                    type: 'string',
                    enum: [
                      'MCQ',
                      'TRUE_FALSE',
                      'DEFINE',
                      'EXPLAIN',
                      'ENUMERATE',
                      'LOCATION',
                      'FUNCTION',
                      'FILL_BLANK',
                      'COMPARE',
                      'SHORT_ANSWER',
                    ],
                  },
                  chapter: { type: 'string' },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  modelAnswer: { type: 'string' },
                  explanation: { type: 'string' },
                },
                required: ['type', 'prompt'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const jsonText = interaction.output_text?.trim() || '{"questions":[]}';
    const parsed = JSON.parse(jsonText);

    res.json({
      fileName,
      textLength: rawText.length,
      chaptersFound,
      questions: Array.isArray(parsed.questions) ? parsed.questions : [],
    });
  } catch (err) {
    console.error('Word AI Extract error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'فشل استخراج الأسئلة بالذكاء الاصطناعي',
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dukan server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
