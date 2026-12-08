(function () {
  "use strict";

  function init() {
    const printButton = document.querySelector("[data-print-launch]");
    if (!printButton) return;
    printButton.addEventListener("click", function () {
      window.print();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
