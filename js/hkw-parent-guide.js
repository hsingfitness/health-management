document.addEventListener("DOMContentLoaded", () => {
  const printButton = document.getElementById("hkw-print-parent-guide");
  if (printButton) printButton.addEventListener("click", () => window.print());
});
