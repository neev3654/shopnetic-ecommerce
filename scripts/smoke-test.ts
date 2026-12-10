interface CheckResult {
  name: string;
  expected: string;
  actual: string;
  pass: boolean;
  note?: string;
}

function extractCookiePair(setCookieHeader: string): string {
  return setCookieHeader.split(";")[0] ?? "";
}

function mergeCookies(existing: string[], incoming: string[]): string[] {
  const map = new Map<string, string>();
  for (const raw of [...existing, ...incoming]) {
    const pair = extractCookiePair(raw);
    const eqIndex = pair.indexOf("=");
    if (eqIndex > 0) {
      map.set(pair.slice(0, eqIndex), pair);
    }
  }
  return Array.from(map.values());
}

async function getAuthenticatedCookieHeader(
  baseUrl: string
): Promise<string | null> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    return null;
  }

  const csrfRes = await fetch(`${baseUrl}/api/auth/csrf`);
  if (!csrfRes.ok) {
    return null;
  }

  const csrfBody = (await csrfRes.json()) as { csrfToken?: string };
  if (!csrfBody.csrfToken) {
    return null;
  }

  let cookies = mergeCookies([], csrfRes.headers.getSetCookie());

  const form = new URLSearchParams({
    csrfToken: csrfBody.csrfToken,
    email,
    password,
    callbackUrl: baseUrl,
  });

  const loginRes = await fetch(`${baseUrl}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Cookie: cookies.join("; "),
    },
    body: form.toString(),
  });

  cookies = mergeCookies(cookies, loginRes.headers.getSetCookie());
  const hasSessionToken = cookies.some(
    (c) =>
      c.startsWith("authjs.session-token=") ||
      c.startsWith("__Secure-authjs.session-token=")
  );

  return hasSessionToken ? cookies.join("; ") : null;
}

async function main(): Promise<void> {
  const rawBaseUrl =
    process.argv[2] ||
    process.env.SMOKE_BASE_URL ||
    process.env.AUTH_URL ||
    "http://localhost:3000";
  const baseUrl = rawBaseUrl.replace(/\/+$/, "");

  const results: CheckResult[] = [];
  let sampleProductId = "";

  // 1. GET /api/products -> 200
  {
    const res = await fetch(`${baseUrl}/api/products`);
    let note = "";
    let ok = res.status === 200;
    if (ok) {
      const json = (await res.json()) as {
        items?: Array<{ _id?: string }>;
      };
      sampleProductId = json.items?.[0]?._id ?? "";
      if (!sampleProductId) {
        ok = false;
        note = "No products found (run npm run seed first)";
      } else {
        note = `items>=1 (sample id ${sampleProductId})`;
      }
    }
    results.push({
      name: "GET /api/products (public)",
      expected: "200",
      actual: String(res.status),
      pass: ok,
      note,
    });
  }

  // 2. GET /api/products/:id -> 200
  if (sampleProductId) {
    const res = await fetch(`${baseUrl}/api/products/${sampleProductId}`);
    results.push({
      name: "GET /api/products/[id] (single)",
      expected: "200",
      actual: String(res.status),
      pass: res.status === 200,
    });
  } else {
    results.push({
      name: "GET /api/products/[id] (single)",
      expected: "200",
      actual: "SKIPPED",
      pass: false,
      note: "Missing sample product ID",
    });
  }

  // 3. Bad ObjectId -> 400 or 404
  {
    const res = await fetch(`${baseUrl}/api/products/not-a-valid-id`);
    results.push({
      name: "GET /api/products/not-a-valid-id",
      expected: "400 or 404",
      actual: String(res.status),
      pass: res.status === 400 || res.status === 404,
    });
  }

  // 4. Product reviews -> 200
  if (sampleProductId) {
    const res = await fetch(
      `${baseUrl}/api/products/${sampleProductId}/reviews`
    );
    results.push({
      name: "GET /api/products/[id]/reviews",
      expected: "200",
      actual: String(res.status),
      pass: res.status === 200,
    });
  } else {
    results.push({
      name: "GET /api/products/[id]/reviews",
      expected: "200",
      actual: "SKIPPED",
      pass: false,
      note: "Missing sample product ID",
    });
  }

  // 5-8. Guest 401 checks
  const guest401Checks: Array<{
    name: string;
    path: string;
    init?: RequestInit;
  }> = [
    { name: "GET /api/cart (guest)", path: "/api/cart" },
    { name: "GET /api/orders (guest)", path: "/api/orders" },
    { name: "GET /api/admin/stats (guest)", path: "/api/admin/stats" },
    {
      name: "POST /api/products (guest)",
      path: "/api/products",
      init: {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Unauthorized" }),
      },
    },
  ];

  for (const check of guest401Checks) {
    const res = await fetch(`${baseUrl}${check.path}`, check.init);
    results.push({
      name: check.name,
      expected: "401",
      actual: String(res.status),
      pass: res.status === 401,
    });
  }

  // 9. Malformed JSON -> 400 (authenticates via seeded credentials, zero DB writes)
  {
    const cookieHeader = await getAuthenticatedCookieHeader(baseUrl);
    if (!cookieHeader) {
      results.push({
        name: "PUT /api/cart (malformed JSON)",
        expected: "400 (MALFORMED_JSON)",
        actual: "NO_SESSION",
        pass: false,
        note: "Could not obtain session using SEED_ADMIN_* env vars",
      });
    } else {
      const res = await fetch(`${baseUrl}/api/cart`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Cookie: cookieHeader,
        },
        body: "{bad json",
      });
      const body = (await res.json().catch(() => ({}))) as { code?: string };
      const pass = res.status === 400 && body.code === "MALFORMED_JSON";
      results.push({
        name: "PUT /api/cart (malformed JSON)",
        expected: "400 (MALFORMED_JSON)",
        actual: `${res.status} (${body.code ?? "no-code"})`,
        pass,
      });
    }
  }

  console.log(`\nSmoke test results against ${baseUrl}:\n`);
  console.table(
    results.map((r) => ({
      Status: r.pass ? "PASS" : "FAIL",
      Endpoint: r.name,
      Expected: r.expected,
      Actual: r.actual,
      Note: r.note ?? "",
    }))
  );

  const failed = results.filter((r) => !r.pass);
  if (failed.length > 0) {
    console.error(`${failed.length} smoke check(s) failed.`);
    process.exitCode = 1;
  } else {
    console.log(`All ${results.length} smoke checks passed.`);
  }
}

main().catch((error) => {
  console.error(
    "Smoke test failed (is the server running at the target URL?):",
    error instanceof Error ? error.message : error
  );
  process.exitCode = 1;
});
