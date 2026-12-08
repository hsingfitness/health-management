module.exports = {
  ci: {
    collect: {
      url: [
        "http://127.0.0.1:4173/",
        "http://127.0.0.1:4173/marketplace.html",
        "http://127.0.0.1:4173/health-services.html",
        "http://127.0.0.1:4173/education.html",
        "http://127.0.0.1:4173/my-learning.html",
        "http://127.0.0.1:4173/education-membership.html",
        "http://127.0.0.1:4173/contact.html"
      ],
      numberOfRuns: 3,
      settings: { formFactor: "mobile", throttlingMethod: "simulate", chromeFlags: "--no-sandbox --disable-dev-shm-usage" }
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
