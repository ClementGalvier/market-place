import { redirect } from "next/navigation";
import Header from "@/components/Header";
import { createClient } from "@/lib/supabase/server";
import AddItemForm from "./AddItemForm";

export default async function AddItemPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");

  return (
    <>
      <Header email={data.claims.user_metadata?.email as string | undefined} />
      <main className="container">
        <AddItemForm />
      </main>
    </>
  );
}
