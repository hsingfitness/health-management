(function () {
  "use strict";

  const statusBox = document.getElementById("learning-status");
  const itemsBox = document.getElementById("learning-items");
  const emptyBox = document.getElementById("learning-empty");

  function status(message) {
    statusBox.textContent = message;
    statusBox.hidden = !message;
  }

  function addText(parent, tag, text, className) {
    const node = document.createElement(tag);
    node.textContent = text || "";
    if (className) node.className = className;
    parent.appendChild(node);
    return node;
  }

  async function api(path, options = {}) {
    const token = typeof getToken === "function" ? getToken() : null;
    if (!token) {
      const redirect = encodeURIComponent("my-learning.html");
      window.location.href = "login.html?redirect=" + redirect;
      throw new Error("Please log in to view your purchase library.");
    }
    const response = await fetch(API_BASE + path, {
      ...options,
      headers: {
        Authorization: "Bearer " + token,
        ...(options.headers || {})
      }
    });
    let payload = {};
    try { payload = await response.json(); } catch (_) {}
    if (!response.ok) throw new Error(payload.detail || "The purchase library could not be loaded.");
    return payload;
  }

  async function openAsset(asset, container, button) {
    button.disabled = true;
    button.textContent = "Preparing…";
    try {
      const access = await api("/digital/assets/" + encodeURIComponent(asset.id) + "/access", { method: "POST" });
      if (asset.asset_type === "video") {
        const old = container.querySelector("video");
        if (old) old.remove();
        const player = document.createElement("video");
        player.className = "learning-player";
        player.controls = true;
        player.playsInline = true;
        player.preload = "metadata";
        player.src = access.signed_url;
        player.setAttribute("aria-label", asset.title);
        container.appendChild(player);
        player.focus();
        button.textContent = "Play video";
      } else {
        let link = Array.from(container.querySelectorAll(".learning-pdf-link")).find((item) => item.dataset.pdfAsset === asset.id);
        if (!link) {
          link = document.createElement("a");
          link.className = "learning-pdf-link";
          link.dataset.pdfAsset = asset.id;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.style.display = "block";
          link.style.marginTop = ".75rem";
          link.style.fontWeight = "700";
          container.appendChild(link);
        }
        link.href = access.signed_url;
        link.textContent = "Open PDF: " + asset.title + " (secure link expires in 5 minutes)";
        button.textContent = "Refresh PDF link";
      }
    } catch (error) {
      status(error.message);
      button.textContent = asset.asset_type === "video" ? "Play video" : "Open PDF";
    } finally {
      button.disabled = false;
    }
  }

  function renderProduct(product) {
    const card = document.createElement("article");
    card.className = "learning-card";
    addText(card, "h2", product.name);
    if (product.description) addText(card, "p", product.description);

    if (!product.assets || product.assets.length === 0) {
      addText(card, "p", "Your purchase is recorded. Your digital files are being prepared.");
      return card;
    }

    product.assets.forEach((asset) => {
      const row = document.createElement("div");
      row.className = "learning-asset";
      const label = document.createElement("div");
      addText(label, "strong", asset.title);
      addText(label, "small", asset.asset_type === "video" ? "Video product" : "PDF product");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "learning-action";
      button.textContent = asset.asset_type === "video" ? "Play video" : "Open PDF";
      button.addEventListener("click", () => openAsset(asset, card, button));
      row.append(label, button);
      card.appendChild(row);
    });
    return card;
  }

  async function init() {
    if (typeof isLoggedIn !== "function" || !isLoggedIn()) {
      window.location.href = "login.html?redirect=" + encodeURIComponent("my-learning.html");
      return;
    }
    try {
      let checkoutMessage = "";
      const params = new URLSearchParams(window.location.search);
      const orderId = params.get("order");
      if (orderId && /^[0-9a-f-]{36}$/i.test(orderId)) {
        try {
          const verification = await api("/payments/orders/" + encodeURIComponent(orderId) + "/verify");
          if (verification.status !== "paid") {
            checkoutMessage = "Your payment is still being confirmed. Your library will update once Stripe confirms the order.";
          }
        } catch (_) {
          checkoutMessage = "We could not refresh the order status yet. Your library will still show any confirmed purchases.";
        }
      }
      const data = await api("/digital/library");
      const products = Array.isArray(data.items) ? data.items : [];
      itemsBox.replaceChildren();
      products.forEach((product) => itemsBox.appendChild(renderProduct(product)));
      emptyBox.hidden = products.length > 0;
      status(products.length ? "These resources are linked to your account." : checkoutMessage);
    } catch (error) {
      status(error.message);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
