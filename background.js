(function () {
  'use strict';

  const BG_IMAGE = 'IMG_2702.webp';

  const style = document.createElement('style');
  style.textContent =
    "body {" +
      "background: linear-gradient(180deg, rgba(10, 14, 39, 0.65) 0%, rgba(10, 14, 39, 0.82) 100%), url('" + BG_IMAGE + "') center center / cover no-repeat fixed !important;" +
    "}" +
    ".card {" +
      "background: rgba(20, 26, 61, 0.82) !important;" +
      "backdrop-filter: blur(6px);" +
      "-webkit-backdrop-filter: blur(6px);" +
    "}";
  document.head.appendChild(style);
})();
