import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // DB-dən asılı SSR səhifələr üçün klassik dinamik renderinq modeli
  cacheComponents: false,
  partialPrefetching: false,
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
