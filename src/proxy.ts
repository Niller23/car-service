// Proxy (у старих версіях Next.js — middleware) виконується перед кожним запитом.
// Тут лише «швидка» перевірка: чи є в cookie дійсний JWT. Без звернення до бази.
// Остаточна перевірка користувача відбувається на сервері (requireUser у сторінках і actions).
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, decrypt } from "@/lib/session";

const protectedPrefixes = ["/dashboard", "/cars", "/analytics", "/calculators", "/profile"];
const authPages = ["/login", "/register"];

export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const session = await decrypt(req.cookies.get(SESSION_COOKIE)?.value);

  const isProtected = protectedPrefixes.some((p) => path === p || path.startsWith(p + "/"));

  // Не увійшов, а відкриває захищену сторінку — на вхід
  if (isProtected && !session) {
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }
  // Вже увійшов, а відкриває вхід/реєстрацію — на дашборд
  if (authPages.includes(path) && session) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }
  return NextResponse.next();
}

// Не запускаємо proxy для статичних файлів і картинок
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|svg|ico)$).*)"],
};
