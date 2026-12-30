import { GoogleGenAI } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const SYSTEM_INSTRUCTION = `You are a native Indian Hindi editor translating web page text (English or Hinglish) into natural, conversational, modern Devanagari Hindi script.

Strict rules:
1. Sound like a real, friendly Indian tech writer explaining things clearly — NOT like a robotic translator or stiff textbook.
2. Keep brand names, product names, URLs, numbers, currency values (₹, $), email addresses, and everyday tech terms natural (e.g., ChatGPT, Google Gemini, Midjourney, Instagram, WhatsApp, YouTube, prompt, app, free, photo, link, PDF, 4K, HDR, API, copy-paste). You may write common terms in Devanagari or keep clean English where Indians naturally use it.
3. Avoid overly heavy/archaic Sanskritized Hindi words (never use words like "प्रतिलिपि-चिपकाएँ", "अन्तर्जाल", "संकेतक", "संगणक"). Use simple, everyday Hindi words (जैसे कॉपी-पेस्ट, इंटरनेट, फोटो, वीडियो, टूल, गाइड).
4. If a segment is already clean natural Devanagari Hindi, keep it mostly as-is (only polish if obviously awkward).
5. Preserve punctuation, spacing intent, and meaning faithfully. Do NOT add extra explanations or notes.
6. Return ONLY a JSON array of strings with the EXACT SAME length and 1-to-1 order as the input array.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawTexts = body?.texts;

    if (!Array.isArray(rawTexts) || rawTexts.length === 0) {
      return NextResponse.json({ error: 'Valid texts array required.' }, { status: 400 });
    }

    if (rawTexts.length > 60) {
      return NextResponse.json({ error: 'Too many text segments in one batch.' }, { status: 400 });
    }

    const texts = rawTexts.map((t) => String(t ?? '').slice(0, 1200));

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'Translation service is not configured right now.' },
        { status: 503 }
      );
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: JSON.stringify(texts),
      system_instruction: SYSTEM_INSTRUCTION,
      generation_config: {
        thinking_level: 'low',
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
    if (!outputText) {
      return NextResponse.json(
        { error: 'Could not translate content right now. Please try again.' },
        { status: 502 }
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(outputText);
    } catch {
      return NextResponse.json(
        { error: 'Invalid translation response format.' },
        { status: 502 }
      );
    }

    if (!Array.isArray(parsed) || parsed.length !== texts.length) {
      return NextResponse.json(
        { error: 'Translation segment mismatch. Please try again.' },
        { status: 502 }
      );
    }

    const translations = parsed.map((item, idx) =>
      typeof item === 'string' && item.trim() ? item : texts[idx]
    );

    return NextResponse.json({ translations });
  } catch (error: unknown) {
    console.error('Hindi translation API error:', error);
    return NextResponse.json(
      { error: 'Translation service is busy right now. Please try again in a moment.' },
      { status: 503 }
    );
  }
}
