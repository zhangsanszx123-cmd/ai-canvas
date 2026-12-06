import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingIncludes: {
    "/*": [
      "./docs/skills/brand-identity-suite/SKILL.md",
      "./docs/skills/ecommerce-product-suite/SKILL.md",
      "./docs/skills/creative-poster-series/SKILL.md",
    ],
  },
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
