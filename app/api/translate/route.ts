import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const FAST_MODELS = [
  { model: 'gemini-3.5-flash-lite', thinking: 'minimal' as const },
  { model: 'gemini-helium', thinking: 'minimal' as const },
];

const SYSTEM_INSTRUCTION = `Translate each string in the JSON array from English/Hinglish into natural, conversational modern Devanagari Hindi script.

Rules:
- Sound like a friendly Indian tech writer, NOT a robotic translator or stiff textbook.
- Keep brand names, URLs, numbers, currency (₹, $), email addresses, and natural everyday tech terms (ChatGPT, Google Gemini, Instagram, WhatsApp, YouTube, PDF, 4K, HDR, app, photo, prompt, link, copy-paste) easy and natural.
- Never use archaic/heavy Sanskritized words (like "प्रतिलिपि-चिपकाएँ" or "अन्तर्जाल").
- If a string is already clean Devanagari Hindi, return it unchanged.
- Return ONLY a JSON array of strings with the EXACT same length and 1-to-1 order.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawTexts = body?.texts;

    if (!Array.isArray(rawTexts) || rawTexts.length === 0) {
      return NextResponse.json({ error: 'Valid texts array required.' }, { status: 400 });
    }

    if (rawTexts.length > 80) {
      return NextResponse.json({ error: 'Too many text segments in one batch.' }, { status: 400 });
    }

    const texts = rawTexts.map((t) => String(t ?? '').slice(0, 900));

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Translation service is not configured right now.' },
        { status: 503 }
      );
    }

    let lastErr: unknown = null;

    for (const cfg of FAST_MODELS) {
      try {
        const interaction = await ai.interactions.create({
          model: cfg.model,
          input: JSON.stringify(texts),
          system_instruction: SYSTEM_INSTRUCTION,
          generation_config: {
            thinking_level: cfg.thinking,
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          store: false,
        });

        const outputText = interaction.output_text?.trim();
        if (!outputText) continue;

        const parsed: unknown = JSON.parse(outputText);
        if (Array.isArray(parsed) && parsed.length === texts.length) {
          const translations = parsed.map((item, idx) =>
            typeof item === 'string' && item.trim() ? item : texts[idx]
          );
          return NextResponse.json({ translations });
        }
      } catch (err) {
        lastErr = err;
      }
    }

    console.error('Hindi translation API failed across fast models:', lastErr);
    return NextResponse.json(
      { error: 'Translation is busy right now. Please try again in a second.' },
      { status: 503 }
    );
  } catch (error: unknown) {
    console.error('Hindi translation API error:', error);
    return NextResponse.json(
      { error: 'Translation service error. Please try again.' },
      { status: 503 }
    );
  }
}
