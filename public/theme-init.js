// Applies the chosen appearance before the first paint (no flash of the wrong theme).
// Kept as a separate file so the Content-Security-Policy can forbid inline scripts.
try {
  var theme = localStorage.getItem('zina.theme');
  if (theme === 'light' || theme === 'dark') {
    document.documentElement.dataset.theme = theme;
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
      meta.content = theme === 'dark' ? '#1f1915' : '#faf6f0';
    });
  }
} catch (error) {}
