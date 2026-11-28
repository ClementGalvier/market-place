"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

// Calls the Azure Function at /api/buy (deployed alongside the static site).
export default function BuyButton({
  itemId,
  sold,
  onSold,
}: {
  itemId: number;
  sold: boolean;
  onSold: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleBuy() {
    setLoading(true);
    setError("");

    // Send the access token explicitly so the Function knows who is buying,
    // whether or not the Supabase cookies reach it.
    const { data } = await createClient().auth.getSession();
    const token = data.session?.access_token;

    const res = await fetch("/api/buy", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ itemId }),
    }).catch(() => null);

    const body = await res?.json().catch(() => null);
    setLoading(false);

    if (res?.ok) {
      onSold();
      return;
    }
    if (res?.status === 409) onSold(); // someone else got there first — it's sold either way
    setError(body?.error ?? "Something went wrong. Please try again.");
  }

  return (
    <div className="buy">
      {sold ? (
        <span className="sold-badge">Sold</span>
      ) : (
        <button type="button" className="btn btn-primary btn-buy" onClick={handleBuy} disabled={loading}>
          {loading ? "Buying…" : "Buy"}
        </button>
      )}
      {error && <p className="buy-error">{error}</p>}
    </div>
  );
}
