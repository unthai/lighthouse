import { json } from "@remix-run/node";
import type { LoaderFunctionArgs } from "@remix-run/node";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  if (request.method !== "GET") {
    return json({ status: "error", error: "Method not allowed" }, { status: 405 });
  }

  const checks: Record<string, "ok" | "error"> = {};

  // Database connectivity
  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = "ok";
  } catch {
    checks.database = "error";
  }

  // AI feature availability — does not reveal key names or presence to callers
  checks.ai_features = process.env.GEMINI_API_KEY ? "ok" : "error";

  const allOk = Object.values(checks).every((v) => v === "ok");

  return json(
    {
      status: allOk ? "healthy" : "degraded",
      checks,
      timestamp: new Date().toISOString(),
    },
    { status: allOk ? 200 : 503 },
  );
};
