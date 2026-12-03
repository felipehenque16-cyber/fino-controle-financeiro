(() => {
  const panel = document.getElementById("coachPanel");
  const launcher = document.getElementById("coachLauncher");
  const closeButton = document.getElementById("coachClose");
  const messages = document.getElementById("coachMessages");
  const form = document.getElementById("coachForm");
  const input = document.getElementById("coachInput");
  if (!panel || !launcher || !messages || !form || !input) return;

  const currency = (amount) => Number(amount || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  const monthKey = () => {
    const selected = document.getElementById("filtroMes")?.value;
    if (selected) return selected;
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  };
  const monthName = (key) => {
    const [year, month] = key.split("-").map(Number);
    return new Date(year, month - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  };
  const readFinance = () => {
    const snapshot = window.owlwiseReadLocal?.() || {};
    const profile = snapshot.profile || {};
    const month = monthKey();
    const allTransactions = Array.isArray(snapshot.transactions) ? snapshot.transactions : [];
    const transactions = allTransactions.filter((item) => typeof item.data === "string" && item.data.startsWith(month));
    const expenses = transactions.filter((item) => item.tipo === "despesa");
    const incomeExtras = transactions.filter((item) => item.tipo === "receita");
    const expenseTotal = expenses.reduce((sum, item) => sum + Number(item.valor || 0), 0);
    const extraIncome = incomeExtras.reduce((sum, item) => sum + Number(item.valor || 0), 0);
    const income = Number(profile.income || localStorage.getItem("controle-financeiro:renda") || 0);
    const categoryTotals = {};
    expenses.forEach((item) => {
      const category = String(item.categoria || "Outros");
      categoryTotals[category] = (categoryTotals[category] || 0) + Number(item.valor || 0);
    });
    const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0] || null;
    const fixedBills = Array.isArray(profile.fixedBills) ? profile.fixedBills : [];
    return {
      month,
      transactions,
      expenseTotal,
      extraIncome,
      income,
      balance: income + extraIncome - expenseTotal,
      topCategory,
      fixedBills,
    };
  };

  const addMessage = (text, sender) => {
    const row = document.createElement("div");
    row.className = `coach-message coach-message-${sender}`;
    const bubble = document.createElement("p");
    bubble.textContent = text;
    row.append(bubble);
    messages.append(row);
    messages.scrollTop = messages.scrollHeight;
  };

  const answer = (question) => {
    const query = question.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
    const data = readFinance();
    const labelMonth = monthName(data.month);

    if (/maior|categoria|gast|onde/.test(query)) {
      if (!data.topCategory) return `Ainda não há despesas em ${labelMonth}. Quando você registrar alguns gastos, posso apontar qual categoria concentrou mais valor.`;
      const [category, total] = data.topCategory;
      return `Em ${labelMonth}, sua maior categoria de despesa é ${category}, com ${currency(total)} registrados. Uma boa revisão é conferir os lançamentos dessa categoria e identificar algum gasto que possa ser reduzido sem apertar o que é essencial.`;
    }

    if (/econom|guardar|poupar|dica|reduz|cortar|objetiv/.test(query)) {
      if (!data.topCategory) return "Uma forma leve de começar é escolher uma meta pequena e possível para guardar no início do mês. Depois registre as despesas por algumas semanas para descobrir onde um ajuste cabe melhor.";
      const [category, total] = data.topCategory;
      const suggestion = data.balance < 0
        ? "Como o saldo calculado está negativo, priorize revisar despesas recorrentes e essenciais antes de assumir uma meta de poupança."
        : `Como ${category} é sua maior categoria (${currency(total)}), experimente definir um limite realista para ela e revisar esse total no meio do mês.`;
      return `${suggestion} Comece com uma mudança pequena que você consiga manter; os registros podem não incluir todas as despesas.`;
    }

    if (/conta|recorrent|parcela|fixa/.test(query)) {
      if (!data.fixedBills.length) return "Não encontrei contas recorrentes cadastradas. Você pode adicioná-las na seção Contas recorrentes para planejar os vencimentos.";
      const planned = data.fixedBills.reduce((sum, bill) => sum + Number(bill.valor || 0), 0);
      return `Você tem ${data.fixedBills.length} conta${data.fixedBills.length === 1 ? "" : "s"} recorrente${data.fixedBills.length === 1 ? "" : "s"} cadastrada${data.fixedBills.length === 1 ? "" : "s"}, somando ${currency(planned)} por mês conforme os valores informados. Confira os vencimentos e parcelas na seção Contas recorrentes.`;
    }

    if (/saldo|resumo|mes|receita|despesa|andamento/.test(query)) {
      if (data.transactions.length === 0 && data.income === 0) return `Ainda não há movimentações registradas em ${labelMonth}. Depois de lançar receitas e despesas, posso resumir o período para você.`;
      const balanceText = data.balance < 0
        ? `O saldo calculado está ${currency(Math.abs(data.balance))} abaixo de zero.`
        : `O saldo calculado é ${currency(data.balance)}.`;
      const categoryText = data.topCategory ? ` A maior categoria é ${data.topCategory[0]} (${currency(data.topCategory[1])}).` : "";
      return `Em ${labelMonth}, você registrou ${currency(data.expenseTotal)} em despesas e ${currency(data.extraIncome)} em receitas extras. Considerando a renda mensal cadastrada de ${currency(data.income)}, ${balanceText}${categoryText} Confira os lançamentos para garantir que o resumo esteja completo.`;
    }

    return "Posso mostrar o resumo do mês, apontar sua maior categoria, falar das contas recorrentes ou sugerir um próximo passo para economizar. O que você quer consultar?";
  };

  const close = () => {
    panel.hidden = true;
    document.querySelector(".owlwise-coach")?.classList.remove("is-open");
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus();
  };
  const open = () => {
    panel.hidden = false;
    document.querySelector(".owlwise-coach")?.classList.add("is-open");
    launcher.setAttribute("aria-expanded", "true");
    if (!messages.childElementCount) {
      addMessage("Oi! Posso resumir seu mês, localizar a maior categoria de gastos ou ajudar você a pensar em um ajuste possível.", "assistant");
    }
    input.focus();
  };
  const send = (value) => {
    const question = value.trim();
    if (!question) return;
    addMessage(question, "user");
    input.value = "";
    window.setTimeout(() => addMessage(answer(question), "assistant"), 120);
  };

  launcher.addEventListener("click", () => panel.hidden ? open() : close());
  closeButton?.addEventListener("click", close);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    send(input.value);
  });
  panel.querySelectorAll("[data-coach-prompt]").forEach((button) => {
    button.addEventListener("click", () => send(button.dataset.coachPrompt || ""));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) close();
  });
})();

