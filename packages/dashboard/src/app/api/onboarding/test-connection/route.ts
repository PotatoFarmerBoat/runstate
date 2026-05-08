import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { NextResponse } from "next/server";
import https from "https";

function testUnifiAuth(
  host: string,
  username: string,
  password: string
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    let url: URL;
    try {
      url = new URL("/api/auth/login", host);
    } catch {
      resolve({ success: false, error: "Invalid controller URL" });
      return;
    }

    const body = JSON.stringify({ username, password });
    const options: https.RequestOptions = {
      hostname: url.hostname,
      port: url.port ? parseInt(url.port) : 443,
      path: url.pathname,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(body),
      },
      rejectUnauthorized: false, // allow self-signed certs common on local controllers
      timeout: 8000,
    };

    const req = https.request(options, (res) => {
      if (res.statusCode === 200) {
        resolve({ success: true });
      } else if (res.statusCode === 401 || res.statusCode === 403) {
        resolve({ success: false, error: "Invalid username or password" });
      } else {
        resolve({ success: false, error: `Controller returned status ${res.statusCode}` });
      }
    });

    req.on("timeout", () => {
      req.destroy();
      resolve({ success: false, error: "Connection timed out — check the URL" });
    });

    req.on("error", (err) => {
      const msg = err.message;
      if (msg.includes("ECONNREFUSED")) {
        resolve({ success: false, error: "Connection refused — check the URL and port" });
      } else if (msg.includes("ENOTFOUND") || msg.includes("ENOENT")) {
        resolve({ success: false, error: "Could not reach controller — check the URL" });
      } else {
        resolve({ success: false, error: "Connection failed: " + msg });
      }
    });

    req.write(body);
    req.end();
  });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json()) as {
    host?: string;
    username?: string;
    password?: string;
  };

  const { host, username, password } = body;
  if (!host?.trim() || !username?.trim() || !password?.trim()) {
    return NextResponse.json({ error: "All fields are required" }, { status: 400 });
  }

  const result = await testUnifiAuth(
    host.trim().replace(/\/$/, ""),
    username.trim(),
    password.trim()
  );

  return NextResponse.json(result);
}
