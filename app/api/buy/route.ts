import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// POST /api/buy  { itemId }
// Marks an available item as sold to the logged-in user.
export async function POST(request: NextRequest) {
  const supabase = await createClient();

  // 1. Who is buying?
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (!claims) {
    return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  }
  // Anonymous sessions keep the typed email in user_metadata.
  const buyerEmail = (claims.user_metadata?.email as string | undefined) ?? claims.email;
  if (!buyerEmail) {
    return NextResponse.json({ error: "No email on your session." }, { status: 400 });
  }

  // 2. Which item?
  const body = await request.json().catch(() => null);
  const itemId = Number(body?.itemId);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return NextResponse.json({ error: "Invalid itemId." }, { status: 400 });
  }

  // 3. Check current status.
  const { data: item, error: fetchError } = await supabase
    .from("items")
    .select("id, status")
    .eq("id", itemId)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 500 });
  }
  if (!item) {
    return NextResponse.json({ error: "Item not found." }, { status: 404 });
  }
  if (item.status !== "available") {
    return NextResponse.json({ error: "This item is already sold." }, { status: 409 });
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
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }
  if (!updated || updated.length === 0) {
    return NextResponse.json({ error: "This item is already sold." }, { status: 409 });
  }

  return NextResponse.json({ ok: true, item: updated[0] });
}
