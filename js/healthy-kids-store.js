(function () {
  "use strict";
  const statusBox = document.getElementById("hkw-store-status");
  const productsBox = document.getElementById("hkw-store-products");
  const formatter = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });

  function setStatus(message) { statusBox.textContent = message; }
  function add(parent, tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text || "";
    if (className) node.className = className;
    parent.appendChild(node);
    return node;
  }

  function renderProduct(product) {
    const card = document.createElement("article");
    card.className = "hkw-card";
    add(card, "span", product.content_type === "digital_video" ? "ANIMATION VIDEO" :
      product.content_type === "digital_pdf" ? "PDF RESOURCE" : "VIDEO + PDF BUNDLE", "unit");
    add(card, "h2", product.name);
    if (product.description) add(card, "p", product.description);
    add(card, "p", formatter.format(Number(product.price)), "hkw-price");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "hkw-filter";
    button.textContent = "Buy now";
    button.addEventListener("click", () => startCheckout(product, button));
    card.appendChild(button);
    return card;
  }

  async function startCheckout(product, button) {
    if (typeof isLoggedIn !== "function" || !isLoggedIn()) {
      window.location.href = "login.html?redirect=" + encodeURIComponent("healthy-kids-world-store.html");
      return;
    }
    button.disabled = true;
    button.textContent = "Opening secure checkout…";
    try {
      const response = await fetch(API_BASE + "/payments/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + getToken(),
          "Idempotency-Key": "hkw-" + product.id + "-" + crypto.randomUUID()
        },
        body: JSON.stringify({
          type: "marketplace",
          items: [{ product_id: product.id, quantity: 1 }],
          success_path: "/my-learning.html?checkout=success",
          cancel_path: "/healthy-kids-world-store.html?checkout=canceled"
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Checkout could not be started.");
      if (!data.checkout_url) throw new Error("The payment provider did not return a checkout link.");
      window.location.assign(data.checkout_url);
    } catch (error) {
      setStatus(error.message);
      button.disabled = false;
      button.textContent = "Try again";
    }
  }

  async function init() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "canceled") setStatus("Checkout was canceled. No payment was taken.");
    try {
      const response = await fetch(API_BASE + "/products?lang=en");
      if (!response.ok) throw new Error("The product catalogue is temporarily unavailable.");
      const products = await response.json();
      const digital = (Array.isArray(products) ? products : []).filter((product) =>
        product.category === "healthy-kids-world" &&
        ["digital_video", "digital_pdf", "digital_bundle"].includes(product.content_type)
      );
      productsBox.replaceChildren();
      digital.forEach((product) => productsBox.appendChild(renderProduct(product)));
      if (!digital.length) {
        setStatus("No Healthy Kids World products are on sale yet. Resources will appear here after the files, AUD prices and checkout settings have been configured.");
      } else {
        setStatus("Select a resource to purchase. You will need to sign in so it can be added to your learning library.");
      }
    } catch (error) {
      setStatus(error.message);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
