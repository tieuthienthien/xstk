/* Hiển thị công thức toán: tìm \( … \) trong #app và dựng bằng KaTeX, tự chạy lại mỗi khi giao diện đổi. */
(function () {
  var app = document.getElementById('app');
  if (!app || !window.renderMathInElement) return;
  var opts = {
    delimiters: [{ left: '\\(', right: '\\)', display: false }],
    throwOnError: false, strict: false, trust: false,
    ignoredTags: ['script', 'style', 'textarea', 'input', 'code', 'pre'],
    ignoredClasses: ['katex', 'nomath']
  };
  var busy = false, t = 0;
  function run() {
    t = 0; busy = true;
    try { window.renderMathInElement(app, opts); } catch (e) { }
    busy = false;
  }
  var mo = new MutationObserver(function () {
    if (busy) return;
    if (!t) t = setTimeout(run, 16);
  });
  mo.observe(app, { childList: true, subtree: true, characterData: true });
  run();
})();
