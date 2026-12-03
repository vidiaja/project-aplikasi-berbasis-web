import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";

const COOKIE_NAME = "warungku_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 hari

const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "warungku-dev-secret-jangan-dipakai-di-production",
);

export type Role = "ADMIN" | "KASIR";

export type SessionUser = {
  id: string;
  name: string;
  role: Role;
};

export async function createSession(user: SessionUser): Promise<void> {
  const token = await new SignJWT({ name: user.name, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secret);

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub || typeof payload.name !== "string") return null;
    const role: Role = payload.role === "ADMIN" ? "ADMIN" : "KASIR";
    return { id: payload.sub, name: payload.name, role };
  } catch {
    return null;
  }
}

/** Wajib login. Redirect ke /login jika belum punya sesi. */
export async function requireUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/** Wajib login sebagai admin. */
export async function requireAdmin(): Promise<SessionUser> {
  const session = await requireUser();
  if (session.role !== "ADMIN") redirect("/dashboard");
  return session;
}
