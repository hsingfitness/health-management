(function () {
  "use strict";
  const statusBox = document.getElementById("hkw-admin-status");
  const form = document.getElementById("hkw-upload-form");
  const productSelect = document.getElementById("hkw-product");
  const typeSelect = document.getElementById("hkw-type");
  const fileInput = document.getElementById("hkw-file");
  const titleInput = document.getElementById("hkw-title");
  const descriptionInput = document.getElementById("hkw-description");
  const submitButton = document.getElementById("hkw-submit");

  function setStatus(message) { statusBox.textContent = message; }
  function getAuthHeaders() {
    const token = typeof getToken === "function" ? getToken() : null;
    if (!token) throw new Error("Please log in with an authorised catalogue administrator account.");
    return { Authorization: "Bearer " + token };
  }
  async function api(path, options = {}) {
    const response = await fetch(API_BASE + path, {
      ...options,
      headers: { ...getAuthHeaders(), ...(options.headers || {}) }
    });
    let data = {};
    try { data = await response.json(); } catch (_) {}
    if (!response.ok) throw new Error(data.detail || "The request could not be completed.");
    return data;
  }
  function uploadWithTus(file, upload, contentType) {
    return new Promise((resolve, reject) => {
      if (!window.tus || typeof window.tus.Upload !== "function") {
        reject(new Error("The resumable upload library could not be loaded. Refresh and try again."));
        return;
      }
      const tusUpload = new window.tus.Upload(file, {
        endpoint: upload.tus_endpoint,
        retryDelays: [0, 3000, 5000, 10000, 20000],
        headers: { "x-signature": upload.upload_token },
        uploadDataDuringCreation: true,
        removeFingerprintOnSuccess: true,
        chunkSize: 6 * 1024 * 1024,
        metadata: {
          bucketName: "hkw-private",
          objectName: upload.storage_path,
          contentType,
          cacheControl: "0"
        },
        onError: reject,
        onProgress: (bytesUploaded, bytesTotal) => {
          const percent = Math.round((bytesUploaded / bytesTotal) * 100);
          setStatus("Uploading privately… " + percent + "%");
        },
        onSuccess: resolve
      });
      tusUpload.start();
    });
  }

  function safeFilename(name) {
    return name.normalize("NFKD").replace(/[^A-Za-z0-9._ -]/g, "-").replace(/\s+/g, " ").slice(0, 180);
  }
  function mimeFor(file, extension) {
    if (extension === "pdf") return "application/pdf";
    if (extension === "mp4") return "video/mp4";
    if (extension === "webm") return "video/webm";
    if (extension === "mov") return "video/quicktime";
    return file.type || "application/octet-stream";
  }
  async function loadProducts() {
    const data = await api("/admin/products");
    const products = (Array.isArray(data) ? data : []).filter((p) =>
      ["digital_video", "digital_pdf", "digital_bundle"].includes(p.content_type)
    );
    productSelect.replaceChildren();
    const first = document.createElement("option");
    first.value = "";
    first.textContent = "Select a digital product";
    productSelect.appendChild(first);
    products.forEach((product) => {
      const option = document.createElement("option");
      option.value = product.id;
      option.textContent = product.name_i18n?.en || product.id;
      option.dataset.contentType = product.content_type;
      productSelect.appendChild(option);
    });
    if (!products.length) setStatus("No digital products exist yet. Create a digital_video, digital_pdf or digital_bundle product in the admin product catalogue first.");
  }
  function syncTypeOptions() {
    const option = productSelect.selectedOptions[0];
    const type = option?.dataset.contentType || "";
    Array.from(typeSelect.options).forEach((item) => {
      item.disabled = (type === "digital_pdf" && item.value !== "pdf") ||
        (type === "digital_video" && item.value !== "video");
    });
    if (type === "digital_pdf") typeSelect.value = "pdf";
    if (type === "digital_video") typeSelect.value = "video";
  }
  productSelect.addEventListener("change", syncTypeOptions);
  typeSelect.addEventListener("change", () => { fileInput.value = ""; });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const file = fileInput.files && fileInput.files[0];
    const productId = productSelect.value;
    const assetType = typeSelect.value;
    if (!file || !productId) return setStatus("Select a product and a file.");
    if (file.size > 500 * 1024 * 1024) return setStatus("This file exceeds the 500 MB storage limit.");
    const fileName = safeFilename(file.name);
    const extension = fileName.includes(".") ? fileName.split(".").pop().toLowerCase() : "";
    const isPdf = extension === "pdf";
    if ((assetType === "pdf" && !isPdf) || (assetType === "video" && !["mp4", "webm", "mov"].includes(extension))) {
      return setStatus("The selected file extension does not match the chosen resource type.");
    }

    submitButton.disabled = true;
    submitButton.textContent = "Uploading…";
    try {
      const upload = await api("/digital/admin/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: productId, asset_type: assetType, file_name: fileName })
      });
      await uploadWithTus(file, upload, mimeFor(file, extension));
      await api("/digital/admin/assets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          asset_type: assetType,
          title: titleInput.value.trim() || fileName,
          description: descriptionInput.value.trim(),
          storage_path: upload.storage_path,
          file_name: fileName,
          sort_order: 0
        })
      });
      setStatus("Upload complete. The resource is stored privately and is now attached to the selected product.");
      form.reset();
      syncTypeOptions();
    } catch (error) {
      setStatus(error.message);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Upload and register resource";
    }
  });

  document.addEventListener("DOMContentLoaded", async () => {
    const user = typeof getUser === "function" ? getUser() : null;
    const authorised = user && (user.role === "super_admin" || (user.permissions || {}).manage_products);
    if (!authorised || !isLoggedIn()) {
      setStatus("Administrator access is required. Please sign in with an account that has product-management permission.");
      return;
    }
    try {
      await loadProducts();
      if (productSelect.options.length > 1) {
        form.hidden = false;
        setStatus("Choose a digital product, then upload its PDF or video resource.");
      }
    } catch (error) {
      setStatus(error.message);
    }
  });
})();
