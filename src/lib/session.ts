// Робота з JWT-токеном сесії (бібліотека jose).
// Цей файл не звертається до бази, тому його можна використовувати і в proxy.ts.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "session";
export const SESSION_DAYS = 7;

export type SessionPayload = { userId: number };

function getKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET не задано");
  return new TextEncoder().encode(secret);
}

// Створює підписаний токен: {userId}, термін дії — 7 днів, алгоритм HS256
export async function encrypt(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(getKey());
}

// Перевіряє підпис і термін дії. Якщо токен підроблений або прострочений — повертає null
export async function decrypt(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getKey(), { algorithms: ["HS256"] });
    if (typeof payload.userId !== "number") return null;
    return { userId: payload.userId };
  } catch {
    return null;
  }
}
