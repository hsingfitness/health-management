const http = require("node:http");

const categories = [
  { id: "nutrition", name: "Nutrition", icon: "🥗", sort_order: 1 },
  { id: "devices", name: "Devices", icon: "⌚", sort_order: 2 }
];

const products = [
  {
    id: "lighthouse-sample-food",
    name: "Performance Audit Sample Food",
    description: "Synthetic catalogue entry used only by automated visual and loading audits.",
    price: 24.5,
    category: "nutrition",
    icon: "🥗",
    badges: ["Popular"],
    stripe_payment_link: null,
    is_active: true,
    sort_order: 1,
    content_type: "physical"
  },
  {
    id: "lighthouse-sample-device",
    name: "Performance Audit Sample Device",
    description: "Synthetic catalogue entry used only by automated visual and loading audits.",
    price: 49,
    category: "devices",
    icon: "⌚",
    badges: ["New"],
    stripe_payment_link: null,
    is_active: true,
    sort_order: 2,
    content_type: "physical"
  }
];

const server = http.createServer((request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  response.setHeader("Cache-Control", "no-store");
  if (request.method === "OPTIONS") {
    response.writeHead(204).end();
    return;
  }
  const url = new URL(request.url, "http://127.0.0.1:4174");
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  if (request.method === "GET" && url.pathname === "/api/categories") {
    response.writeHead(200).end(JSON.stringify(categories));
    return;
  }
  if (request.method === "GET" && url.pathname === "/api/products") {
    response.writeHead(200).end(JSON.stringify(products));
    return;
  }
  response.writeHead(404).end(JSON.stringify({ detail: "Not found" }));
});

server.listen(4174, "127.0.0.1");
