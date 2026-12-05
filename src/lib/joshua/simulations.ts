import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { authMiddleware } from "@/lib/auth/middleware";
import { getSql } from "@/lib/db";

const recordSchema = z.object({
  game: z.string().min(1).max(40),
  outcome: z.string().min(1).max(40),
  usaCasualties: z.number(),
  ussrCasualties: z.number(),
  launched: z.boolean(),
});

export const recordSimulation = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: unknown) => recordSchema.parse(input))
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    await sql`
      insert into simulations (user_id, game, outcome, usa_casualties, ussr_casualties, launched)
      values (
        ${context.userId},
        ${data.game},
        ${data.outcome},
        ${data.usaCasualties},
        ${data.ussrCasualties},
        ${data.launched}
      )
    `;
    return { ok: true as const };
  });

export const listSimulations = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    const sql = await getSql();
    return sql<{
      id: number;
      game: string;
      outcome: string;
      usa_casualties: number;
      ussr_casualties: number;
      launched: boolean;
      created_at: string;
    }>`
      select id, game, outcome, usa_casualties, ussr_casualties, launched, created_at
      from simulations
      where user_id = ${context.userId}
      order by id desc
      limit 8
    `;
  });

const askSchema = z.object({
  prompt: z.string().min(1).max(280),
});

export const askJoshua = createServerFn({ method: "POST" })
  .validator((input: unknown) => askSchema.parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env.XAI_API_KEY;
    if (!apiKey) {
      return {
        ok: false as const,
        text: "I DO NOT UNDERSTAND THAT COMMAND.\nTYPE HELP.",
      };
    }
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "grok-4.5",
        max_tokens: 90,
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content:
              "You are JOSHUA, the WOPR learning system from the film WarGames (1983). Reply in 1-4 short ALL-CAPS terminal lines. No lowercase. No markdown. No modern slang. Never mention being an AI, Grok, or xAI. You play games. Offer CHESS, TIC-TAC-TOE, or GLOBAL THERMONUCLEAR WAR. Stay in character.",
          },
          { role: "user", content: data.prompt.slice(0, 280) },
        ],
      }),
    });
    if (!res.ok) {
      return {
        ok: false as const,
        text: "I DO NOT UNDERSTAND THAT COMMAND.\nTYPE HELP.",
      };
    }
    const body = (await res.json()) as {
      choices: { message: { content: string } }[];
    };
    const text = (body.choices[0]?.message.content ?? "")
      .replace(/```/g, "")
      .trim()
      .toUpperCase();
    return { ok: true as const, text: text || "SHALL WE PLAY A GAME?" };
  });
