(() => {
  const key = "owlwise:theme";
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');

  function applyTheme(value) {
    const theme = value === "light" ? "light" : "dark";
    root.dataset.theme = theme;
    themeColor.content = theme === "light" ? "#f3f7f5" : "#111a18";
    for (const input of document.querySelectorAll('.theme-switch input')) {
      input.checked = input.value === theme;
    }
  }

  // Aplica a preferência antes da primeira pintura, inclusive ao abrir offline.
  try {
    applyTheme(localStorage.getItem(key));
  } catch {
    applyTheme("dark");
  }

  document.addEventListener("DOMContentLoaded", () => {
    applyTheme(root.dataset.theme);
    document.querySelector(".theme-switch").addEventListener("change", (event) => {
      applyTheme(event.target.value);
      try {
        localStorage.setItem(key, root.dataset.theme);
      } catch {
        // Com o armazenamento bloqueado, o tema vale para a página atual.
      }
    });
  });

  window.addEventListener("storage", (event) => {
    if (event.key === key || event.key === null) applyTheme(event.newValue);
  });
})();
