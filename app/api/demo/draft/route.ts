import { generate, visits } from "../../../../server/draft";
import { z } from "zod";
export async function POST(req: Request) {
  const input = z
    .strictObject({ visitId: z.string(), requestId: z.uuid() })
    .safeParse(await req.json().catch(() => null));
  const v = visits.find((v) => v.id === input.data?.visitId);
  if (!input.success || !v) return new Response(null, { status: 400 });
  try {
    if (v.initial === "failed")
      await new Promise((resolve) => setTimeout(resolve, 950));
    return Response.json({ ...input.data, draft: await generate(v) });
  } catch {
    return new Response(null, { status: 502 });
  }
}
