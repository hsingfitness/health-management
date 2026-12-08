(function () {
  "use strict";

  var printButton = document.getElementById("hkw-print-worksheets");
  if (!printButton) return;

  printButton.addEventListener("click", function () {
    window.print();
  });
}());
