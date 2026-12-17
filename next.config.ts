import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ZCode Sites / Docker üsruk daşıma üçün öz-özünə kifayət server çıxışı
  // (.next/standalone/server.js + minimal node_modules)
  output: "standalone",
  // DB-dən asılı SSR səhifələr üçün klassik dinamik renderinq modeli
  cacheComponents: false,
  partialPrefetching: false,
  // Prisma sorğu mühərriki (.so) NFT izləməsinə dinamik yükləndiyi üçün düşür —
  // əl ilə treisə daxil et (linux x86-64 üçün debian-openssl-3.0.x mühərriki)
  outputFileTracingIncludes: {
    "/*": ["node_modules/.prisma/**/*"],
  },
  // Dev-tools üzən göstəricisini söndür (hero dizaynını örtür)
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
