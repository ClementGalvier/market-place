"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Static-export replacement for the old proxy.ts redirect:
// reads the session in the browser and sends signed-out visitors to /login.
// Data is still protected by Supabase RLS — this only handles navigation.
export function useRequireUser() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    createClient()
      .auth.getSession()
      .then(({ data }) => {
        const user = data.session?.user;
        if (!user) {
          router.replace("/login");
          return;
        }
        setEmail((user.user_metadata?.email as string | undefined) ?? user.email ?? null);
        setReady(true);
      });
  }, [router]);

  return { email, ready };
}
