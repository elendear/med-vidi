const config = {
  devIndicators: false,
  outputFileTracingExcludes: {
    "/api/local/speech/*": ["./.models/**/*"],
    "/api/local/engine": ["./.models/**/*"],
  },
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
    ];
  },
};
export default config;
