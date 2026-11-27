import { sessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const headers = new Headers({ Location: "/login" });
  headers.append("Set-Cookie", sessionCookie("", req, 0));
  return new Response(null, { status: 303, headers });
}
