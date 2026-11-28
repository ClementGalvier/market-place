import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export for Azure Static Web Apps: `next build` writes plain files to /out.
  // Server code lives in the Azure Function under /api instead.
  output: "export",
  // Emit /login/index.html instead of /login.html so every static host resolves /login.
  trailingSlash: true,
};

export default nextConfig;
