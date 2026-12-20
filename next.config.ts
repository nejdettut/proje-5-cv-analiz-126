import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["unpdf", "pdf-lib", "@pdf-lib/fontkit", "bcryptjs"],
  outputFileTracingIncludes: {
    "/api/reports/[analysisId]/pdf": ["./public/fonts/**/*"],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "12mb",
    },
  },
};

export default nextConfig;
