import { runResearch } from "@/lib/research/run";
import type { ResearchEvent } from "@/lib/research/types";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request) {
  let app = "";
  try {
    const body = (await request.json()) as { app?: unknown };
    if (typeof body.app === "string") app = body.app;
  } catch {
    app = "";
  }
  if (!app.trim()) {
    return Response.json({ error: "Pass { \"app\": \"<name or website>\" }" }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ResearchEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        await runResearch(app.slice(0, 200), send);
      } catch (error) {
        send({ type: "error", message: error instanceof Error ? error.message : "Research failed unexpectedly." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-store",
      "x-accel-buffering": "no",
    },
  });
}
