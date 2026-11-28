"use client";

// TEMPORARY: logs the current Supabase session (incl. access token) to the
// browser console for debugging. Remove this file and its usage in app/page.tsx.
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function DebugSession() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    createClient()
      .auth.getSession()
      .then((result) => console.log("[DebugSession] getSession():", result));
  }, []);

  return null;
}
