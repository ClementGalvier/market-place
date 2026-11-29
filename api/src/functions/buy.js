import { app } from "@azure/functions";
import { createClient } from "@supabase/supabase-js";
import { createServerClient, parseCookieHeader } from "@supabase/ssr";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const json = (status, body) => ({ status, jsonBody: body });

// Build a Supabase client that acts as the calling user, so RLS still applies.
// Accepts either:
//   - "Authorization: Bearer <access_token>" (works from any domain), or
//   - the Supabase session cookies (works when served on the same domain as the site).
async function getUserClient(request) {
    // Azure Static Web Apps overwrites the Authorization header on its managed API
  // (it uses it for its own auth), so the client sends the Supabase token in a custom header.
  const customToken = (request.headers.get("x-supabase-auth") ?? "").trim();
  const authHeader = request.headers.get("authorization") ?? "";
  const token =
    customToken ||
    (authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "");

  if (token) {
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data } = await supabase.auth.getClaims(token);
    return { supabase, claims: data?.claims };
  }

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get("cookie") ?? "").map(({ name, value }) => ({
          name,
          value: value ?? "",
        }));
      },
      setAll() {
        // Read-only here: the Next.js proxy refreshes the session on page loads.
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  return { supabase, claims: data?.claims };
}

// POST /api/buy  { itemId }
// Marks an available item as sold to the logged-in user.
app.http("buy", {
  methods: ["POST"],
  authLevel: "anonymous", // auth is done via the Supabase session, not a function key
  route: "buy",
  handler: async (request, context) => {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      context.error("Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY");
      return json(500, { error: "Server is not configured." });
    }

    // 1. Who is buying?
    const { supabase, claims } = await getUserClient(request);
    if (!claims) {
      return json(401, { error: "Not logged in." });
    }
    // Anonymous sessions keep the typed email in user_metadata.
    const buyerEmail = claims.user_metadata?.email ?? claims.email;
    if (!buyerEmail) {
      return json(400, { error: "No email on your session." });
    }

    // 2. Which item?
    const body = await request.json().catch(() => null);
    const itemId = Number(body?.itemId);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      return json(400, { error: "Invalid itemId." });
    }

    // 3. Check current status.
    const { data: item, error: fetchError } = await supabase
      .from("items")
      .select("id, status")
      .eq("id", itemId)
      .maybeSingle();

    if (fetchError) {
      return json(500, { error: fetchError.message });
    }
    if (!item) {
      return json(404, { error: "Item not found." });
    }
    if (item.status !== "available") {
      return json(409, { error: "This item is already sold." });
    }

    // 4. Mark as sold. The extra .eq("status", "available") makes this atomic:
    // if someone else bought it a split second ago, zero rows are updated.
    const { data: updated, error: updateError } = await supabase
      .from("items")
      .update({ status: "sold", buyer_email: buyerEmail })
      .eq("id", itemId)
      .eq("status", "available")
      .select("id, status");

    if (updateError) {
      return json(500, { error: updateError.message });
    }
    if (!updated || updated.length === 0) {
      return json(409, { error: "This item is already sold." });
    }

    return json(200, { ok: true, item: updated[0] });
  },
});
