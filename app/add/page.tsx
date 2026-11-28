"use client";

import Header from "@/components/Header";
import { useRequireUser } from "@/lib/useRequireUser";
import AddItemForm from "./AddItemForm";

export default function AddItemPage() {
  const { email, ready } = useRequireUser();
  if (!ready) return null; // checking session / redirecting to /login

  return (
    <>
      <Header email={email ?? undefined} />
      <main className="container">
        <AddItemForm />
      </main>
    </>
  );
}
