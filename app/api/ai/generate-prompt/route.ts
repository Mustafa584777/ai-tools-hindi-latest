import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = 'force-dynamic';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const FALLBACK_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
  "gemini-4-neon",
];

export async function POST(req: NextRequest) {
  try {
    const { prompt, mode, currentPrompt } = await req.json();
    if (!prompt && !currentPrompt) {
      return NextResponse.json({ error: 'Prompt or content required.' }, { status: 400 });
    }

    let instruction = "You are an expert AI prompt engineer. Generate a professional, highly optimized, production-ready AI prompt based on the user's request. Return ONLY the final prompt text or structured prompt.";
    let userMessage = prompt;

    if (mode === 'edit') {
      instruction = "You are an expert AI prompt editor. Refine, enhance, and optimize the existing prompt based on the user's edit instructions. Return ONLY the updated prompt.";
      userMessage = `Existing Prompt:\n${currentPrompt}\n\nEdit Instructions:\n${prompt}`;
    }

    let lastError: unknown = null;

    for (const model of FALLBACK_MODELS) {
      try {
        const interaction = await ai.interactions.create({
          model,
          input: userMessage,
          system_instruction: instruction,
          store: false,
        });

        const generatedText = interaction.output_text?.trim();
        if (generatedText) {
          return NextResponse.json({ prompt: generatedText, modelUsed: model });
        }
      } catch (err) {
        lastError = err;
      }
    }

    console.error('All fallback models failed:', lastError);
    return NextResponse.json(
      { error: 'This tool is currently in high demand please try again later.' },
      { status: 503 }
    );
  } catch (error: unknown) {
    console.error('Prompt generation API error:', error);
    return NextResponse.json(
      { error: 'This tool is currently in high demand please try again later.' },
      { status: 503 }
    );
  }
}
