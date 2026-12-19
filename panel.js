(() => {
  // Presentation only. URLs and form IDs stay stable; no storage or sync changes.
  const titles = new Map([
    ["inicio", "Seu mês"],
    ["movimentacoes", "Extrato"],
    ["contas", "Contas fixas"],
    ["orcamento", "Orçamento"],
    ["nova-transacao", "Nova transação"]
  ]);
  const shell = document.getElementById("principal");
  const title = document.getElementById("dashboardTitle");
  const navigation = document.getElementById("dashboardNavigation");
  const form = document.querySelector('.month-actions [href="#nova-transacao"]');
  const accountDetails = document.getElementById("contas");
  const panels = [...shell.querySelectorAll("[data-screens]")];
  let current;
  function show(focus) {
    const hash = window.location.hash.slice(1);
    const next = !shell.hidden && titles.has(hash) ? hash : "inicio";
    if (next === current) return;
    current = next;
    document.body.dataset.owlView = next;
    title.textContent = titles.get(next);
    for (const panel of panels) panel.hidden = !panel.dataset.screens.split(" ").includes(next);
    if (next === "contas") accountDetails.open = true;
    form.hidden = next === "nova-transacao";
    for (const link of navigation.querySelectorAll("a")) {
      if (link.hash === "#" + next) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    }
    if (focus) requestAnimationFrame(() => {
      title.focus({preventScroll:true});
      window.scrollTo(0,0);
    });
  }
  window.addEventListener("hashchange", () => show(true));
  new MutationObserver(() => show(false)).observe(shell, {attributes:true,attributeFilter:["hidden"]});
  show(false);
})();
