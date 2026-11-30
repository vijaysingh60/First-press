import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Minimal single-password editor login for the MVP. Replace with real
 * accounts (Auth.js / Clerk) once there is more than one editor.
 */
const COOKIE = "fp_admin";

function secret() {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) throw new Error("ADMIN_PASSWORD is not set (see .env.example)");
  return pw;
}

function token() {
  return createHmac("sha256", secret()).update("firstpress-admin-v1").digest("hex");
}

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export async function isAdmin() {
  const value = (await cookies()).get(COOKIE)?.value;
  return !!value && !!process.env.ADMIN_PASSWORD && safeEqual(value, token());
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function logIn(password: string) {
  if (!safeEqual(password, secret())) return false;
  (await cookies()).set(COOKIE, token(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
  return true;
}

export async function logOut() {
  (await cookies()).delete(COOKIE);
}
