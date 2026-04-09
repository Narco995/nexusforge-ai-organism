import { NextRequest, NextResponse } from "next/server";
import { generateText } from "ai";
import { getModel } from "@/ai/model-router";
import { z } from "zod";

export const runtime = "nodejs";

// Transcribe voice input using LLM
const VoiceSchema = z.object({
  transcript: z.string().min(1),
  context: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = VoiceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request" },
        { status: 400 }
      );
    }

    // Use a fast model for voice command interpretation
    const model = getModel("gpt-4o-mini");

    const result = await generateText({
      model,
      messages: [
        {
          role: "system",
          content: `You are NexusForge AI voice assistant. Convert the user's spoken input into a clear, actionable software development instruction. 
If the speech is casual conversation, respond naturally.
If it's a development request, format it as a clear instruction.
Keep responses brief.`,
        },
        {
          role: "user",
          content: parsed.data.transcript,
        },
      ],
      maxTokens: 500,
    });

    return NextResponse.json({
      interpreted: result.text,
      original: parsed.data.transcript,
      tokensUsed: result.usage?.totalTokens ?? 0,
    });
  } catch (error) {
    console.error("[Voice Error]", error);
    return NextResponse.json({ error: "Voice processing failed" }, { status: 500 });
  }
}
