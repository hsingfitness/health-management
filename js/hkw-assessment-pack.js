document.addEventListener("DOMContentLoaded", () => {
  const printButton = document.getElementById("hkw-print-assessment");
  if (printButton) printButton.addEventListener("click", () => window.print());
});
