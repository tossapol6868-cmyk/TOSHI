import 'dotenv/config';
import express from 'express';
import fs from 'node:fs/promises';
import path from 'path';
import { parseDbdCopiedText, type DbdEntityResult } from './src/utils/dbdParser.ts';

const isProduction = process.env.NODE_ENV === 'production';

function resolveCliArg(flag: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flag && args[i + 1]) {
      return args[i + 1];
    }
    if (args[i].startsWith(`${flag}=`)) {
      return args[i].slice(flag.length + 1);
    }
  }
  return undefined;
}

function resolvePort(): number {
  const cliPort = Number(resolveCliArg('--port'));
  if (Number.isFinite(cliPort) && cliPort > 0 && cliPort !== 8080) {
    return cliPort;
  }
  const envPort = Number(process.env.PORT);
  // Avoid colliding with the container's nginx reverse proxy on port 8080
  if (Number.isFinite(envPort) && envPort > 0 && envPort !== 8080) {
    return envPort;
  }
  return 3000;
}

function resolveHost(): string {
  return resolveCliArg('--host') || '0.0.0.0';
}

const PORT = resolvePort();
const HOST = resolveHost();

async function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  const { GoogleGenAI } = await import('@google/genai');
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractJsonArrayFromText(text: string): unknown[] {
  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { results?: unknown[] }).results)) {
      return (parsed as { results: unknown[] }).results;
    }
    if (parsed && typeof parsed === 'object') return [parsed];
  } catch {
    const arrayStart = candidate.indexOf('[');
    const arrayEnd = candidate.lastIndexOf(']');
    if (arrayStart !== -1 && arrayEnd > arrayStart) {
      try {
        const sliced = JSON.parse(candidate.slice(arrayStart, arrayEnd + 1));
        if (Array.isArray(sliced)) return sliced;
      } catch {
        return [];
      }
    }
  }
  return [];
}

function mapGeminiErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('400')) {
    return {
      status: 400,
      message: 'API Key ไม่ถูกต้องหรือยังไม่ได้เปิดใช้งาน กรุณาตรวจสอบ GEMINI_API_KEY ใน Settings > Secrets (หรือใช้ปุ่มเปิดเว็บ datawarehouse.dbd.go.th แล้ววางข้อมูลเพื่อกรอกอัตโนมัติ)',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'โควตาการค้นหาอัตโนมัติเต็มชั่วคราว กรุณาตรวจสอบการตั้งค่า API Key ใน Settings > Secrets หรือเปิดค้นหาโดยตรงจาก datawarehouse.dbd.go.th แล้ววางข้อมูลลงในระบบ',
    };
  }
  return {
    status: 500,
    message: 'ไม่สามารถค้นหาข้อมูลจากระบบค้นหาอัตโนมัติได้ในขณะนี้ กรุณาเปิดค้นหาที่ datawarehouse.dbd.go.th แล้วนำข้อมูลมาวางเพื่อกรอกอัตโนมัติ',
  };
}

const DATA_DIR = path.resolve(import.meta.dirname, 'data');
const COMPLAINTS_DATA_FILE = path.join(DATA_DIR, 'complaints.json');

async function readComplaintsFile(): Promise<{ exists: boolean; complaints: unknown[] }> {
  try {
    const raw = await fs.readFile(COMPLAINTS_DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return { exists: true, complaints: parsed };
    }
    if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { complaints?: unknown[] }).complaints)) {
      return { exists: true, complaints: (parsed as { complaints: unknown[] }).complaints };
    }
    return { exists: true, complaints: [] };
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return { exists: false, complaints: [] };
    }
    throw err;
  }
}

async function writeComplaintsFile(complaints: unknown[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${COMPLAINTS_DATA_FILE}.tmp`;
  const payload = JSON.stringify({ updatedAt: new Date().toISOString(), complaints }, null, 2);
  await fs.writeFile(tempFile, payload, 'utf-8');
  await fs.rename(tempFile, COMPLAINTS_DATA_FILE);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  // Persistent complaints database API (never generates mock data)
  app.get('/api/complaints', async (_req, res) => {
    try {
      const data = await readComplaintsFile();
      res.json(data);
    } catch (err) {
      console.error('Failed to read complaints database:', err);
      res.status(500).json({ error: 'ไม่สามารถอ่านข้อมูลจากฐานข้อมูลเซิร์ฟเวอร์ได้' });
    }
  });

  app.put('/api/complaints', async (req, res) => {
    try {
      const complaints = req.body?.complaints;
      if (!Array.isArray(complaints)) {
        res.status(400).json({ error: 'รูปแบบข้อมูลไม่ถูกต้อง (ต้องเป็นรายการคำร้องเรียน)' });
        return;
      }
      await writeComplaintsFile(complaints);
      res.json({ ok: true, count: complaints.length, updatedAt: new Date().toISOString() });
    } catch (err) {
      console.error('Failed to save complaints database:', err);
      res.status(500).json({ error: 'ไม่สามารถบันทึกข้อมูลลงฐานข้อมูลเซิร์ฟเวอร์ได้' });
    }
  });

  // Search business establishment referencing DBD DataWarehouse via Gemini Google Search grounding
  app.post('/api/dbd/search', async (req, res) => {
    try {
      const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
      if (!query || query.length < 2) {
        res.status(400).json({ error: 'กรุณาระบุชื่อบริษัท/สถานประกอบการ หรือเลขทะเบียนนิติบุคคล 13 หลักอย่างน้อย 2 ตัวอักษร' });
        return;
      }

      const ai = await createGeminiClient();
      if (!ai) {
        res.status(503).json({
          code: 'NO_API_KEY',
          error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ใน Settings > Secrets สำหรับระบบค้นหาอัตโนมัติ ท่านสามารถคลิกเปิดเว็บ datawarehouse.dbd.go.th เพื่อค้นหาโดยตรง แล้วคัดลอกข้อมูลมาวางในช่อง "วางข้อความจากเว็บ DBD" เพื่อกรอกอัตโนมัติได้ทันที',
        });
        return;
      }

      const { ThinkingLevel } = await import('@google/genai');

      const prompt = [
        `ค้นหาข้อมูลนิติบุคคล/สถานประกอบการของประเทศไทยจากฐานข้อมูลกรมพัฒนาธุรกิจการค้า (datawarehouse.dbd.go.th) และแหล่งข้อมูลทะเบียนนิติบุคคลไทยที่เป็นปัจจุบัน สำหรับคำค้น: "${query}"`,
        `กรุณาตอบกลับเป็น JSON array เท่านั้น (ไม่ต้องมีคำอธิบายอื่น) โดยแต่ละรายการมีโครงสร้างดังนี้:`,
        `[`,
        `  {`,
        `    "companyName": "ชื่อนิติบุคคลภาษาไทยที่ถูกต้องครบถ้วน เช่น บริษัท ... จำกัด",`,
        `    "juristicId": "เลขทะเบียนนิติบุคคล 13 หลัก (ถ้ามี)",`,
        `    "businessType": "ประเภทธุรกิจ / หมวดธุรกิจ (TSIC) เป็นภาษาไทย",`,
        `    "address": "ที่ตั้งสำนักงานใหญ่เต็มรูปแบบ (เลขที่ หมู่ ซอย ถนน แขวง/ตำบล เขต/อำเภอ จังหวัด รหัสไปรษณีย์)",`,
        `    "phone": "เบอร์โทรศัพท์ติดต่อ (ถ้าพบ)",`,
        `    "status": "สถานะนิติบุคคล เช่น ยังดำเนินกิจการอยู่ หรือ เลิก",`,
        `    "registeredCapital": "ทุนจดทะเบียน (ถ้าพบ)"`,
        `  }`,
        `]`,
        `หมายเหตุสำคัญ:`,
        `- ห้ามแต่งหรือเดาเลขทะเบียนนิติบุคคลหรือที่อยู่ขึ้นมาเอง หากไม่พบข้อมูลจริงจากผลการค้นหา ให้ส่งคืน []`,
        `- แสดงผลสูงสุด 5 รายการที่ตรงกับคำค้นมากที่สุด`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources = chunks
        .map((c) => c.web)
        .filter((w): w is { uri?: string; title?: string } => Boolean(w?.uri))
        .map((w) => ({
          uri: w.uri as string,
          title: w.title || w.uri || 'แหล่งอ้างอิง DBD',
        }));

      const rawResults = extractJsonArrayFromText(response.text ?? '[]');
      const results: DbdEntityResult[] = rawResults
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => {
          const matchingSource =
            sources.find((s) => s.uri.includes('dbd.go.th')) ||
            sources[idx] ||
            sources[0];

          return {
            companyName: String(item.companyName || '').trim(),
            juristicId: item.juristicId ? String(item.juristicId).trim() : undefined,
            businessType: item.businessType ? String(item.businessType).trim() : undefined,
            address: item.address ? String(item.address).trim() : undefined,
            phone: item.phone ? String(item.phone).trim() : undefined,
            status: item.status ? String(item.status).trim() : undefined,
            registeredCapital: item.registeredCapital ? String(item.registeredCapital).trim() : undefined,
            sourceUrl: matchingSource?.uri || 'https://datawarehouse.dbd.go.th/',
            sourceTitle: matchingSource?.title || 'DBD DataWarehouse+',
          };
        })
        .filter((r) => Boolean(r.companyName));

      res.json({
        results,
        sources,
      });
    } catch (err) {
      const mapped = mapGeminiErrorMessage(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Parse raw copied text from https://datawarehouse.dbd.go.th/
  app.post('/api/dbd/parse', async (req, res) => {
    try {
      const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText.trim() : '';
      if (!rawText) {
        res.status(400).json({ error: 'กรุณาวางข้อความที่คัดลอกจากหน้าเว็บ datawarehouse.dbd.go.th' });
        return;
      }

      const deterministic = parseDbdCopiedText(rawText);
      if (deterministic && deterministic.companyName && (deterministic.address || deterministic.businessType || deterministic.juristicId)) {
        res.json({ result: deterministic, method: 'deterministic' });
        return;
      }

      const ai = await createGeminiClient();
      if (!ai) {
        if (deterministic) {
          res.json({ result: deterministic, method: 'deterministic' });
          return;
        }
        res.status(422).json({
          error: 'ไม่พบรูปแบบข้อมูลนิติบุคคลที่ชัดเจนในข้อความ กรุณาคัดลอกส่วนหัวและรายละเอียดของบริษัทจากหน้าเว็บ datawarehouse.dbd.go.th ให้ครบถ้วน',
        });
        return;
      }

      const { Type } = await import('@google/genai');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `สกัดข้อมูลสถานประกอบการ/นิติบุคคลจากข้อความที่คัดลอกมาจากเว็บไซต์กรมพัฒนาธุรกิจการค้า (DBD DataWarehouse) ต่อไปนี้:\n\n${rawText}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              companyName: { type: Type.STRING, description: 'ชื่อนิติบุคคล / ชื่อบริษัท' },
              juristicId: { type: Type.STRING, description: 'เลขทะเบียนนิติบุคคล 13 หลัก' },
              businessType: { type: Type.STRING, description: 'ประเภทธุรกิจ / หมวดธุรกิจ' },
              address: { type: Type.STRING, description: 'ที่ตั้งสำนักงานใหญ่' },
              phone: { type: Type.STRING, description: 'เบอร์โทรศัพท์ (ถ้ามี)' },
              status: { type: Type.STRING, description: 'สถานะนิติบุคคล' },
              registeredCapital: { type: Type.STRING, description: 'ทุนจดทะเบียน (ถ้ามี)' },
            },
            required: ['companyName'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as DbdEntityResult;
      res.json({
        result: {
          ...parsed,
          sourceUrl: 'https://datawarehouse.dbd.go.th/',
          sourceTitle: 'ข้อมูลที่สกัดจากข้อความ DBD DataWarehouse+',
        },
        method: 'gemini',
      });
    } catch (err) {
      const mapped = mapGeminiErrorMessage(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (!isProduction) {
    // Initialize Vite asynchronously after binding PORT so port 3000 opens immediately
    const viteReady = (async () => {
      const { createServer: createViteServer } = await import('vite');
      return createViteServer({
        server: {
          middlewareMode: true,
          hmr: false,
          watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
        },
        appType: 'spa',
      });
    })();

    viteReady.catch((err) => {
      console.error('Failed to initialize Vite dev server:', err);
      process.exit(1);
    });

    app.use(async (req, res, next) => {
      try {
        const vite = await viteReady;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
