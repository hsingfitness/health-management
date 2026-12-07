module.exports = {
  ci: {
    collect: {
      url: [
        "http://127.0.0.1:4173/health-management/",
        "http://127.0.0.1:4173/health-management/marketplace.html",
        "http://127.0.0.1:4173/health-management/health-services.html",
        "http://127.0.0.1:4173/health-management/education.html",
        "http://127.0.0.1:4173/health-management/contact.html"
      ],
      numberOfRuns: 3,
      settings: { formFactor: "mobile", throttlingMethod: "simulate" }
    },
    assert: {
      assertions: {
        "categories:performance": ["warn", { minScore: 0.55 }],
        "categories:accessibility": ["error", { minScore: 0.80 }],
        "categories:best-practices": ["warn", { minScore: 0.80 }],
        "categories:seo": ["warn", { minScore: 0.85 }],
        "largest-contentful-paint": ["warn", { maxNumericValue: 4000 }],
        "cumulative-layout-shift": ["warn", { maxNumericValue: 0.25 }],
        "total-blocking-time": ["warn", { maxNumericValue: 600 }]
      }
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci/mobile" }
  }
};
