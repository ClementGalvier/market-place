"use client";

import { useEffect, useState } from "react";
import Header from "@/components/Header";
import DebugSession from "@/components/DebugSession"; // TEMPORARY
import BuyButton from "@/components/BuyButton";
import { createClient } from "@/lib/supabase/client";
import { useRequireUser } from "@/lib/useRequireUser";

type Item = {
  id: number;
  what: string;
  price: number;
  category: string | null;
  image_urls: string[] | null;
  status: string;
};

function formatPrice(price: number) {
  return `S$${Number(price).toLocaleString("en-SG", { maximumFractionDigits: 2 })}`;
}

export default function ListingPage() {
  const { email, ready } = useRequireUser();
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready) return;
    createClient()
      .from("items")
      .select("id, what, price, category, image_urls, status")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setItems((data ?? []) as Item[]);
      });
  }, [ready]);

  function markSold(id: number) {
    setItems((prev) => prev?.map((it) => (it.id === id ? { ...it, status: "sold" } : it)) ?? null);
  }

  if (!ready) return null; // checking session / redirecting to /login

  return (
    <>
      <DebugSession /> {/* TEMPORARY: remove after debugging */}
      <Header email={email ?? undefined} />
      <main className="container">
        <h1 className="page-title">Latest listings</h1>

        {error && <p className="error">Could not load items: {error}</p>}

        {!error && items === null && <p className="empty">Loading…</p>}

        {!error && items?.length === 0 && (
          <p className="empty">No items yet. Be the first to sell something.</p>
        )}

        <div className="grid">
          {items?.map((item) => {
            const cover = item.image_urls?.[0];
            const isSold = item.status === "sold";
            return (
              <article key={item.id} className={`card${isSold ? " card-sold" : ""}`}>
                <div className="card-image">
                  {isSold && <span className="card-sold-label">SOLD</span>}
                  {cover ? (
                    // Plain <img>: Supabase public URLs, no next/image domain config needed.
                    <img src={cover} alt={item.what} loading="lazy" />
                  ) : (
                    <div className="card-image-empty">No photo</div>
                  )}
                </div>
                <div className="card-body">
                  <p className="card-price">{formatPrice(item.price)}</p>
                  <h2 className="card-title">{item.what}</h2>
                  {item.category && <span className="tag">{item.category}</span>}
                  <BuyButton itemId={item.id} sold={isSold} onSold={() => markSold(item.id)} />
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </>
  );
}
