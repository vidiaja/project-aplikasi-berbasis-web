import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Endpoint diagnostik untuk memastikan deploy Vercel memakai
 * schema PostgreSQL dan bisa terhubung ke database Neon.
 * Tidak menampilkan password.
 */
export async function GET() {
  const url = process.env.DATABASE_URL ?? "";
  let host = "";
  let protocol = "";
  try {
    const parsed = new URL(url);
    host = parsed.host;
    protocol = parsed.protocol.replace(":", "");
  } catch {
    host = "(tidak valid)";
  }

  let dbOk = false;
  let dbError: string | null = null;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbOk = true;
  } catch (error) {
    dbError = error instanceof Error ? error.message.split("\n").slice(0, 4).join(" ") : String(error);
  }

  return NextResponse.json({
    ok: dbOk,
    commit: process.env.VERCEL_GIT_COMMIT_SHA ?? "(lokal)",
    env: process.env.VERCEL_ENV ?? "(lokal)",
    hasDatabaseUrl: url.length > 0,
    databaseProtocol: protocol,
    databaseHost: host,
    hasAuthSecret: Boolean(process.env.AUTH_SECRET),
    dbOk,
    dbError,
  });
}
