"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const printButton = document.querySelector("[data-print-script]");
    if (printButton) {
        printButton.addEventListener("click", () => window.print());
    }
});
