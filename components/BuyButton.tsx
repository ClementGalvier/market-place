"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function BuyButton({ itemId, initialSold }: { itemId: number; initialSold: boolean }) {
  const router = useRouter();
  const [sold, setSold] = useState(initialSold);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleBuy() {
    setLoading(true);
    setError("");

    const res = await fetch("/api/buy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId }),
    }).catch(() => null);

    const data = await res?.json().catch(() => null);
    setLoading(false);

    if (res?.ok) {
      setSold(true);
      router.refresh(); // re-fetch the listing so the card shows its sold state
      return;
    }

    if (res?.status === 409) {
      // Someone else got there first — it's sold either way.
      setSold(true);
      router.refresh();
    }
    setError(data?.error ?? "Something went wrong. Please try again.");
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
