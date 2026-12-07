(function () {
  "use strict";
  var button = document.getElementById("hkw-print-teacher-guides");
  if (!button) return;
  button.addEventListener("click", function () {
    window.print();
  });
}());
