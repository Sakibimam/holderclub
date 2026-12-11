import { NextResponse, type NextRequest } from "next/server";

// Coinbase tokenized stocks are for persons outside the United States. Vercel sets x-vercel-ip-country on
// every request, so US traffic is refused for pages and for the relay API.
// Pages a US visitor may read: the landing, the directory, how it works, and shared poll and note pages.
// Joining, pinning, voting, claiming and the relay stay closed.
const READ_ONLY = /^\/($|clubs$|how-it-works$|icon\.svg$|opengraph-image[^/]*$|photos\/[^/]+$|club\/\d+\/(poll|note)\/\d+(\/opengraph-image[^/]*)?$)/;

export function proxy(req: NextRequest) {
  if (req.headers.get("x-vercel-ip-country") !== "US" || READ_ONLY.test(req.nextUrl.pathname)) return NextResponse.next();
  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not available in the United States" }, { status: 451 });
  }
  return NextResponse.rewrite(new URL("/blocked", req.url), { status: 451 });
}

export const config = { matcher: ["/((?!_next/|favicon.ico).*)"] };
