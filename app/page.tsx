import { redirect } from "next/navigation";
import Header from "@/components/Header";
import { createClient } from "@/lib/supabase/server";

type Item = {
  id: string;
  what: string;
  price: number;
  category: string | null;
  image_urls: string[] | null;
};

function formatPrice(price: number) {
  return `S$${Number(price).toLocaleString("en-SG", { maximumFractionDigits: 2 })}`;
}

export default async function ListingPage() {
  const supabase = await createClient();

  const { data: claimsData } = await supabase.auth.getClaims();
  if (!claimsData?.claims) redirect("/login");
  const email = claimsData.claims.user_metadata?.email as string | undefined;

  const { data, error } = await supabase
    .from("items")
    .select("id, what, price, category, image_urls")
    .order("created_at", { ascending: false });
  const items = (data ?? []) as Item[];

  return (
    <>
      <Header email={email} />
      <main className="container">
        <h1 className="page-title">Latest listings</h1>

        {error && <p className="error">Could not load items: {error.message}</p>}

        {!error && items.length === 0 && (
          <p className="empty">No items yet. Be the first to sell something.</p>
        )}

        <div className="grid">
          {items.map((item) => {
            const cover = item.image_urls?.[0];
            return (
              <article key={item.id} className="card">
                <div className="card-image">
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
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </>
  );
}
