import { NextResponse, type NextRequest } from "next/server";

// Coinbase tokenized stocks are for persons outside the United States. Vercel sets x-vercel-ip-country on
// every request, so US traffic is refused for pages and for the relay API.
export function proxy(req: NextRequest) {
  if (req.headers.get("x-vercel-ip-country") !== "US") return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not available in the United States" }, { status: 451 });
  }
  return NextResponse.rewrite(new URL("/blocked", req.url), { status: 451 });
}

export const config = { matcher: ["/((?!_next/|favicon.ico).*)"] };
