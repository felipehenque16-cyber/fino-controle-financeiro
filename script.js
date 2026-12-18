const CHAVE = "controle-financeiro:transacoes";
const CHAVE_RENDA = "controle-financeiro:renda";
const CHAVE_CONFIG_CATEGORIAS = "controle-financeiro:config-categorias";
const CHAVE_CONTAS_FIXAS = "controle-financeiro:contas-fixas";
const CATEGORIAS_PADRAO = [
  "Alimentação",
  "Moradia",
  "Transporte",
  "Lazer",
  "Saúde",
  "Salário",
  "Outros",
];

const form = document.getElementById("form");
const lista = document.getElementById("lista");
const filtroMes = document.getElementById("filtroMes");
const campoData = document.getElementById("data");
const campoNumeroParcelas = document.getElementById("numeroParcelas");
const campoParcelamento = document.getElementById("installmentField");
const rotuloValor = document.getElementById("amountLabel");
const setup = document.getElementById("setup");
const principal = document.getElementById("principal");
const incomeStart = document.getElementById("incomeStart");
const monthActions = document.getElementById("monthActions");
const dashboardNavigation = document.getElementById("dashboardNavigation");
const rendaInput = document.getElementById("rendaInput");
const btnManterRenda = document.getElementById("btnManterRenda");
const rendaError = document.getElementById("rendaError");
const appError = document.getElementById("appError");
const dialogCategorias = document.getElementById("dialogCategorias");
const listaLimites = document.getElementById("listaLimites");
const novaCategoria = document.getElementById("novaCategoria");
const erroCategorias = document.getElementById("erroCategorias");
const selectCategoria = document.getElementById("categoria");
const categorySelectWrap = document.getElementById("categorySelectWrap");
const categoryPickerMark = document.getElementById("categoryPickerMark");
const selectBanco = document.getElementById("banco");
const bankSelectWrap = document.getElementById("bankSelectWrap");
const bankPickerMark = document.getElementById("bankPickerMark");
const bankPickerLabel = document.getElementById("bankPickerLabel");
const bankSelectTrigger = document.getElementById("bankSelectTrigger");
const bankOptionsList = document.getElementById("bankOptionsList");
let bankLogoSequence = 0;
const formContaFixa = document.getElementById("formContaFixa");
const listaContasFixas = document.getElementById("listaContasFixas");
const selectContaFixaCategoria = document.getElementById("contaFixaCategoria");
const campoContaFixaParcelas = document.getElementById("contaFixaParcelas");
const feedbackContasFixas = document.getElementById("contasFixasFeedback");

const campoOutroBanco = document.getElementById("campoOutroBanco");
const outroBancoInput = document.getElementById("outroBanco");

function bankLogoSvg(bank) {
  const key = String(bank || "").trim().toLocaleLowerCase("pt-BR");
  const suffix = ++bankLogoSequence;
  if (["cea pay", "c&a pay", "cea", "c&a"].includes(key)) {
    return '<img class="bank-logo-image" src="./icons/cea-pay.png?v=2" alt="" aria-hidden="true">';
  }
  if (key === "itaú" || key === "itau") {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="5" fill="#ec7000"/><rect x="4" y="5" width="16" height="14" rx="4" fill="#0a1e6e"/><text x="12" y="14.5" text-anchor="middle" fill="#fff" font-size="6.5" font-weight="700" font-family="Arial,sans-serif">itaú</text></svg>';
  }
  if (key === "iti") {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="itiGradient${suffix}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff2e79"/><stop offset="1" stop-color="#ff7a00"/></linearGradient></defs><rect width="24" height="24" rx="5" fill="#fff5f8" stroke="#ffd6e5"/><circle cx="7" cy="6.5" r="1.5" fill="url(#itiGradient${suffix})"/><rect x="5.5" y="9" width="3" height="9.5" rx="1.5" fill="url(#itiGradient${suffix})"/><path d="M12 6.5h2.8v2.7h2.4v2.5h-2.4v4.2c0 1 .5 1.4 1.4 1.4h1v2.3h-1.6c-2.4 0-3.6-1.2-3.6-3.5V6.5z" fill="url(#itiGradient${suffix})"/><circle cx="19" cy="6.5" r="1.5" fill="url(#itiGradient${suffix})"/><rect x="17.5" y="9" width="3" height="9.5" rx="1.5" fill="url(#itiGradient${suffix})"/></svg>`;
  }
  if (key === "magalu") {
    return `<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="magaluBar${suffix}" x1="0" x2="1"><stop stop-color="#facc15"/><stop offset=".35" stop-color="#ec4899"/><stop offset=".7" stop-color="#0086ff"/><stop offset="1" stop-color="#22c55e"/></linearGradient></defs><rect width="24" height="24" rx="5" fill="#f0f8ff" stroke="#d6ecff"/><text x="12" y="13.5" text-anchor="middle" fill="#0086ff" font-size="5.6" font-weight="800" font-family="Arial,sans-serif">magalu</text><rect x="3.5" y="16" width="17" height="1.8" rx=".9" fill="url(#magaluBar${suffix})"/></svg>`;
  }
  return "";
}

function categoryIconSvg(category) {
  const key = String(category || "").trim().toLocaleLowerCase("pt-BR");
  if (key !== "aluguel" && key !== "moradia") return "";
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 9-7 9 7"/><path d="M5.5 9v11h13V9M9 20v-6h6v6"/></svg>';
}

function updateCategoryPickerMark() {
  const icon = categoryIconSvg(selectCategoria.value);
  categoryPickerMark.innerHTML = icon;
  categoryPickerMark.hidden = !icon;
  categorySelectWrap.classList.toggle("has-category-mark", Boolean(icon));
}

selectCategoria.addEventListener("change", updateCategoryPickerMark);

function updateBankPickerMark() {
  const logo = bankLogoSvg(selectBanco.value);
  bankPickerMark.innerHTML = logo;
  bankPickerMark.hidden = !logo;
  bankSelectWrap.classList.toggle("has-bank-mark", Boolean(logo));
  bankPickerLabel.textContent = selectBanco.selectedOptions[0]?.textContent || "Não informar";
  bankOptionsList.querySelectorAll("[data-bank-value]").forEach((option) => {
    const isSelected = option.dataset.bankValue === selectBanco.value;
    option.setAttribute("aria-selected", String(isSelected));
    option.querySelector(".bank-option-mark").innerHTML = bankLogoSvg(option.dataset.bankValue);
  });
}

bankSelectTrigger.addEventListener("click", () => {
  const isOpen = bankSelectTrigger.getAttribute("aria-expanded") === "true";
  bankOptionsList.hidden = isOpen;
  bankSelectTrigger.setAttribute("aria-expanded", String(!isOpen));
});

bankOptionsList.addEventListener("click", (event) => {
  const option = event.target.closest("[data-bank-value]");
  if (!option) return;
  selectBanco.value = option.dataset.bankValue;
  selectBanco.dispatchEvent(new Event("change", { bubbles: true }));
  bankOptionsList.hidden = true;
  bankSelectTrigger.setAttribute("aria-expanded", "false");
  bankSelectTrigger.focus();
});

document.addEventListener("click", (event) => {
  if (bankSelectWrap.contains(event.target)) return;
  bankOptionsList.hidden = true;
  bankSelectTrigger.setAttribute("aria-expanded", "false");
});

bankSelectTrigger.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  bankOptionsList.hidden = true;
  bankSelectTrigger.setAttribute("aria-expanded", "false");
});

selectBanco.addEventListener("change", () => {
  const outro = selectBanco.value === "Outro";
  campoOutroBanco.hidden = !outro;
  outroBancoInput.required = outro;
  if (!outro) outroBancoInput.value = "";
  updateBankPickerMark();
});

const tipoSelect = document.getElementById("tipo");
function atualizarParcelamento() {
  const receita = tipoSelect.value === "receita";
  campoParcelamento.hidden = receita;
  campoNumeroParcelas.disabled = receita;
  if (receita) campoNumeroParcelas.value = "";
  const quantidade = Number(campoNumeroParcelas.value || 1);
  rotuloValor.textContent = receita ? "Valor da receita" : quantidade > 1 ? "Valor total da compra" : "Valor";
}
campoNumeroParcelas.addEventListener("input", atualizarParcelamento);
atualizarParcelamento();

document.querySelectorAll(".type-option").forEach((botao) => {
  botao.addEventListener("click", () => {
    tipoSelect.value = botao.dataset.type;
    document.querySelectorAll(".type-option").forEach((item) => {
      const ativo = item === botao;
      item.classList.toggle("is-active", ativo);
      item.setAttribute("aria-pressed", String(ativo));
    });
    atualizarParcelamento();
  });
});

const dateTrigger = document.getElementById("datePickerTrigger");
const calendarPopover = document.getElementById("calendarPopover");
const calendarTitle = document.getElementById("calendarMonthTitle");
const calendarDays = document.getElementById("calendarDays");
const selectedDateLabel = document.getElementById("selectedDateLabel");
let calendarMonth = new Date();
calendarMonth.setDate(1);
const dataLocalISO = (date) => date.getFullYear() + "-" + String(date.getMonth()+1).padStart(2,"0") + "-" + String(date.getDate()).padStart(2,"0");
const dataLegivel = (iso) => {
  if (!iso) return "Selecionar data";
  const [ano,mes,dia] = iso.split("-").map(Number);
  return new Date(ano,mes-1,dia).toLocaleDateString("pt-BR",{day:"2-digit",month:"long",year:"numeric"});
};
function renderCalendario() {
  const ano=calendarMonth.getFullYear(), mes=calendarMonth.getMonth();
  calendarTitle.textContent=calendarMonth.toLocaleDateString("pt-BR",{month:"long",year:"numeric"});
  calendarDays.replaceChildren();
  const primeiro=new Date(ano,mes,1);
  const inicio=(primeiro.getDay()+6)%7;
  const total=new Date(ano,mes+1,0).getDate();
  const anterior=new Date(ano,mes,0).getDate();
  const selecionada=campoData.value;
  const hojeISO=dataLocalISO(new Date());
  for(let i=0;i<42;i++){
    const numero=i-inicio+1;
    const data=new Date(ano,mes,numero);
    const iso=dataLocalISO(data);
    const dia=document.createElement("button");
    dia.type="button";
    dia.className="calendar-day";
    dia.textContent=String(numero<=0?anterior+numero:numero>total?numero-total:numero);
    if(numero<=0||numero>total) dia.classList.add("is-outside");
    if(iso===selecionada) dia.classList.add("is-selected");
    if(iso===hojeISO) dia.classList.add("is-today");
    dia.dataset.calendarDate=iso;
    dia.setAttribute("aria-label",data.toLocaleDateString("pt-BR",{dateStyle:"full"}));
    if(iso===selecionada) dia.setAttribute("aria-pressed","true");
    calendarDays.append(dia);
  }
}
function abrirCalendario() {
  const [ano,mes]=campoData.value?campoData.value.split("-").map(Number):[new Date().getFullYear(),new Date().getMonth()+1];
  calendarMonth=new Date(ano,mes-1,1);
  renderCalendario();
  calendarPopover.hidden=false;
  dateTrigger.setAttribute("aria-expanded","true");
}
function fecharCalendario() {
  calendarPopover.hidden=true;
  dateTrigger.setAttribute("aria-expanded","false");
}
dateTrigger.addEventListener("click",()=>calendarPopover.hidden?abrirCalendario():fecharCalendario());
calendarPopover.addEventListener("click",(event)=>{
  const shift=event.target.closest("[data-calendar-shift]");
  const day=event.target.closest("[data-calendar-date]");
  const quick=event.target.closest("[data-calendar-quick]");
  if(shift){calendarMonth.setMonth(calendarMonth.getMonth()+Number(shift.dataset.calendarShift));renderCalendario();return;}
  if(day){campoData.value=day.dataset.calendarDate;selectedDateLabel.textContent=dataLegivel(campoData.value);campoData.dispatchEvent(new Event("change",{bubbles:true}));fecharCalendario();return;}
  if(quick){
    const date=new Date();if(quick.dataset.calendarQuick==="yesterday")date.setDate(date.getDate()-1);
    campoData.value=dataLocalISO(date);selectedDateLabel.textContent=dataLegivel(campoData.value);
    calendarMonth=new Date(date.getFullYear(),date.getMonth(),1);renderCalendario();fecharCalendario();
  }
});
document.addEventListener("click",(event)=>{
  if(!event.target.closest(".date-picker-wrap")&&!calendarPopover.hidden) fecharCalendario();
});
campoData.addEventListener("change",()=>{selectedDateLabel.textContent=dataLegivel(campoData.value);if(!calendarPopover.hidden)renderCalendario();});

const moeda = (n) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const GIF_FEEDBACK = {"normal":"https://media.tenor.com/_m6ggi9FSEUAAAAM/really-seriously.gif","alto":"https://media.tumblr.com/tumblr_m5h0f2Mga01r36t23.gif","positivo":"https://www.cuponomia.com.br/blog/wp-content/uploads/2016/05/gif_julius2.gif"};
let timerFeedbackGif = null;
function mostrarFeedbackTransacao(transacao) {
  const painel = document.getElementById("feedbackGif");
  const imagem = document.getElementById("feedbackGifImage");
  const mensagem = document.getElementById("feedbackGifMessage");
  if (!painel || !imagem || !mensagem) return;
  const mes = transacao.data.slice(0, 7);
  const itensMes = transacoes.filter((item) => item.data.startsWith(mes));
  const extras = itensMes.filter((item) => item.tipo === "receita").reduce((soma, item) => soma + Number(item.valor || 0), 0);
  const despesas = itensMes.filter((item) => item.tipo === "despesa").reduce((soma, item) => soma + Number(item.valor || 0), 0);
  const saldoFinal = renda + extras - despesas;
  const valorAlto = transacao.tipo === "despesa" && (transacao.valor >= 1000 || (transacao.valor >= 300 && transacao.valor >= renda * 0.25));
  let url = GIF_FEEDBACK.normal;
  let texto = "Anotado! Cada detalhe ajuda a cuidar melhor do seu dinheiro.";
  if (valorAlto) { url = GIF_FEEDBACK.alto; texto = "Opa! Esse valor merece uma olhada no orçamento."; }
  else if (saldoFinal >= 0) { url = GIF_FEEDBACK.positivo; texto = "Fechando no positivo! Continue acompanhando seu orçamento."; }
  if (timerFeedbackGif) window.clearTimeout(timerFeedbackGif);
  imagem.alt = texto; imagem.src = url; mensagem.textContent = texto;
  painel.hidden = false; painel.classList.remove("is-visible");
  requestAnimationFrame(() => painel.classList.add("is-visible"));
  timerFeedbackGif = window.setTimeout(fecharFeedbackGif, 4300);
}
function fecharFeedbackGif() {
  const painel = document.getElementById("feedbackGif");
  if (!painel) return;
  painel.classList.remove("is-visible");
  window.setTimeout(() => { painel.hidden = true; }, 220);
  if (timerFeedbackGif) window.clearTimeout(timerFeedbackGif);
  timerFeedbackGif = null;
}


function carregarTransacoes() {
  try {
    const salvas = JSON.parse(localStorage.getItem(CHAVE)) || [];
    return Array.isArray(salvas) ? salvas : [];
  } catch {
    return [];
  }
}

function carregarContasFixas() {
  try {
    const salvas = JSON.parse(localStorage.getItem(CHAVE_CONTAS_FIXAS)) || [];
    return Array.isArray(salvas) ? salvas.filter((item) =>
      item && item.id != null && typeof item.descricao === "string" &&
      Number(item.valor) > 0 && Number(item.dia) >= 1 && Number(item.dia) <= 31
    ) : [];
  } catch {
    return [];
  }
}

function carregarRenda() {
  const valor = parseFloat(localStorage.getItem(CHAVE_RENDA));
  return valor > 0 ? valor : 0;
}

function carregarConfigCategorias() {
  try {
    const config = JSON.parse(localStorage.getItem(CHAVE_CONFIG_CATEGORIAS)) || {};
    const salvas = Array.isArray(config.categorias) ? config.categorias : [];
    const nomes = [...CATEGORIAS_PADRAO, ...salvas]
      .filter((nome) => typeof nome === "string" && nome.trim())
      .map((nome) => nome.trim());
    const categoriasUnicas = [...new Map(nomes.map((nome) => [nome.toLocaleLowerCase("pt-BR"), nome])).values()];
    const limitesSalvos =
      config.limites && typeof config.limites === "object" && !Array.isArray(config.limites)
        ? config.limites
        : {};
    const limitesValidos = {};

    Object.entries(limitesSalvos).forEach(([categoria, valor]) => {
      const limite = Number(valor);
      if (categoriasUnicas.includes(categoria) && Number.isFinite(limite) && limite > 0) {
        limitesValidos[categoria] = limite;
      }
    });

    return { categorias: categoriasUnicas, limites: limitesValidos };
  } catch {
    return { categorias: [...CATEGORIAS_PADRAO], limites: {} };
  }
}

const configLegada = carregarConfigCategorias();
const armazenamento = window.owlwiseCreateStorage(localStorage, {
  transactions: carregarTransacoes(),
  profile: {
    income: carregarRenda(), categories: configLegada.categorias,
    limits: configLegada.limites, fixedBills: carregarContasFixas(),
  },
}, {
  transactions: [],
  profile: { income: 0, categories: CATEGORIAS_PADRAO, limits: {}, fixedBills: [] },
});
window.owlwiseStorage = armazenamento;
let contaLocal = armazenamento.account();
const dadosLocais = armazenamento.read(contaLocal);
let transacoes = dadosLocais.transactions;
let { income: renda, categories: categorias, limits: limites, fixedBills: contasFixas } = dadosLocais.profile;

function salvarAlteracao(alteracao) {
  armazenamento.save(contaLocal, alteracao);
  window.owlwiseCloud?.schedule();
  if (contaLocal && !navigator.onLine) {
    document.getElementById("cloudStatus").textContent = "Sem conexão · alterações salvas neste aparelho";
  }
}
let categoriasRascunho = [];
let limitesRascunho = {};

function renderOpcoesCategoria() {
  const selecionada = selectCategoria.value;
  selectCategoria.innerHTML = "";
  categorias.forEach((categoria) => {
    const option = document.createElement("option");
    option.value = categoria;
    option.textContent = categoria;
    selectCategoria.append(option);
  });
  if (categorias.includes(selecionada)) selectCategoria.value = selecionada;
  updateCategoryPickerMark();
}

function renderListaLimites() {
  listaLimites.innerHTML = "";
  categoriasRascunho.forEach((categoria, index) => {
    const linha = document.createElement("div");
    linha.className = "budget-setting";

    const label = document.createElement("label");
    label.htmlFor = `limite-categoria-${index}`;
    const icone = categoryIconSvg(categoria);
    if (icone) {
      const marca = document.createElement("span");
      marca.className = "category-house-icon";
      marca.innerHTML = icone;
      label.append(marca);
    }
    label.append(document.createTextNode(categoria));

    const valor = document.createElement("div");
    valor.className = "budget-amount";
    const simbolo = document.createElement("span");
    simbolo.textContent = "R$";

    const input = document.createElement("input");
    input.id = `limite-categoria-${index}`;
    input.type = "number";
    input.min = "0";
    input.step = "0.01";
    input.placeholder = "Sem limite";
    input.value = limitesRascunho[categoria] || "";
    input.dataset.categoria = categoria;
    input.setAttribute("aria-label", `Limite mensal para ${categoria}`);

    valor.append(simbolo, input);
    linha.append(label, valor);
    listaLimites.append(linha);
  });
}

function abrirConfigCategorias() {
  categoriasRascunho = [...categorias];
  limitesRascunho = { ...limites };
  novaCategoria.value = "";
  limparErro(erroCategorias);
  renderListaLimites();
  dialogCategorias.showModal();
}

document.getElementById("btnCategorias").addEventListener("click", abrirConfigCategorias);
document.getElementById("btnCancelarCategorias").addEventListener("click", () => dialogCategorias.close());
document.getElementById("btnAdicionarCategoria").addEventListener("click", () => {
  const nome = novaCategoria.value.trim();
  if (!nome) {
    mostrarErro(erroCategorias, "Digite o nome da categoria.");
    novaCategoria.focus();
    return;
  }

  const duplicada = categoriasRascunho.some(
    (categoria) => categoria.toLocaleLowerCase("pt-BR") === nome.toLocaleLowerCase("pt-BR"),
  );
  if (duplicada) {
    mostrarErro(erroCategorias, "Essa categoria já existe.");
    novaCategoria.focus();
    return;
  }

  categoriasRascunho.push(nome);
  novaCategoria.value = "";
  limparErro(erroCategorias);
  renderListaLimites();
});

document.getElementById("formCategorias").addEventListener("submit", (e) => {
  e.preventDefault();
  const novosLimites = {};
  const campos = listaLimites.querySelectorAll("input[data-categoria]");

  for (const campo of campos) {
    const texto = campo.value.trim();
    if (!texto) continue;
    const valor = Number(texto);
    if (!Number.isFinite(valor) || valor < 0) {
      mostrarErro(erroCategorias, `Informe um limite válido para ${campo.dataset.categoria}.`);
      campo.focus();
      return;
    }
    if (valor > 0) novosLimites[campo.dataset.categoria] = valor;
  }

  const novaConfig = { categorias: categoriasRascunho, limites: novosLimites };
  try {
    salvarAlteracao({ profile: { categories: novaConfig.categorias, limits: novaConfig.limites } });
    categorias = categoriasRascunho;
    limites = novosLimites;
    renderOpcoesCategoria();
    limparErro(erroCategorias);
    render();
    dialogCategorias.close();
  } catch (error) {
    console.error("Não foi possível salvar as categorias neste aparelho.", error);
    mostrarErro(erroCategorias, "Não foi possível salvar. Verifique o espaço disponível no navegador.");
  }
});

renderOpcoesCategoria();

const reactionDialog = document.getElementById("reactionDialog");
const reactionGif = document.getElementById("reactionGif");
const reactionTitle = document.getElementById("reactionTitle");
const reactionDescription = document.getElementById("reactionDescription");

function mostrarReacao(src, titulo, descricao, alt) {
  reactionGif.src = src;
  reactionGif.alt = alt;
  reactionTitle.textContent = titulo;
  reactionDescription.textContent = descricao;
  if (!reactionDialog.open) reactionDialog.showModal();
}

function fecharReacao() {
  if (reactionDialog.open) reactionDialog.close();
}

document.getElementById("closeReaction").addEventListener("click", fecharReacao);
document.getElementById("confirmReaction").addEventListener("click", fecharReacao);
reactionDialog.addEventListener("click", (event) => {
  if (event.target === reactionDialog) fecharReacao();
});
reactionDialog.addEventListener("close", () => reactionGif.removeAttribute("src"));

function limparErro(elemento) {
  elemento.textContent = "";
  elemento.hidden = true;
}

function mostrarErro(elemento, texto) {
  elemento.textContent = texto;
  elemento.hidden = false;
}

function abrirModalRenda() {
  const configurado = renda > 0;
  document.getElementById("rendaTitulo").textContent = configurado
    ? "Sua renda mudou?"
    : "Qual é a sua renda mensal?";
  document.getElementById("rendaDescricao").textContent = configurado
    ? "Atualize o valor quando precisar ou siga usando a renda salva."
    : "Informe quanto você recebe por mês para começar a acompanhar seu saldo.";
  btnManterRenda.hidden = !configurado;
  rendaInput.value = "";
  limparErro(rendaError);
  setup.showModal();
  rendaInput.focus();
}

document.getElementById("formRenda").addEventListener("submit", (e) => {
  e.preventDefault();
  const valor = parseFloat(rendaInput.value);
  if (!(valor > 0)) return;

  try {
    salvarAlteracao({ profile: { income: valor } });
    renda = valor;
    render();
    setup.close();
  } catch (error) {
    console.error("Não foi possível salvar a renda neste aparelho.", error);
    mostrarErro(rendaError, "Não foi possível salvar neste aparelho. Verifique o espaço disponível no navegador.");
  }
});

document.getElementById("btnRenda").addEventListener("click", abrirModalRenda);
document.getElementById("btnIniciarRenda").addEventListener("click", abrirModalRenda);
btnManterRenda.addEventListener("click", () => setup.close());

document.getElementById("feedbackGif")?.querySelector(".gif-feedback-close")?.addEventListener("click", fecharFeedbackGif);
document.getElementById("feedbackGif")?.addEventListener("click", (event) => {
  if (event.target.id === "feedbackGif") fecharFeedbackGif();
});

// Data de hoje e mês atual como padrão
const hoje = dataLocalISO(new Date());
campoData.value = hoje;
updateBankPickerMark();
selectedDateLabel.textContent = dataLegivel(hoje);
filtroMes.value = hoje.slice(0, 7);

// ---------- Ações ----------
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const transacao = {
    id: crypto.randomUUID(),
    descricao: document.getElementById("descricao").value.trim(),
    valor: parseFloat(document.getElementById("valor").value),
    tipo: document.getElementById("tipo").value,
    categoria: document.getElementById("categoria").value,
    banco: selectBanco.value === "Outro" ? outroBancoInput.value.trim() : selectBanco.value,
    data: campoData.value,
  };
  const parcelasTotal = transacao.tipo === "despesa" ? Number(campoNumeroParcelas.value || 1) : 1;
  if (!Number.isFinite(transacao.valor) || transacao.valor <= 0 || !Number.isInteger(parcelasTotal) || parcelasTotal < 1 || parcelasTotal > 360) return;
  const mesLancamento = transacao.data.slice(0, 7);
  const transacoesNovas = parcelasTotal === 1
    ? [transacao]
    : (() => {
        const [anoInicial, mesInicial, diaInicial] = transacao.data.split("-").map(Number);
        const totalCentavos = Math.round(transacao.valor * 100);
        const centavosBase = Math.floor(totalCentavos / parcelasTotal);
        const centavosExtras = totalCentavos % parcelasTotal;
        return Array.from({ length: parcelasTotal }, (_, indice) => {
          const mesParcela = new Date(anoInicial, mesInicial - 1 + indice, 1);
          const ultimoDia = new Date(mesParcela.getFullYear(), mesParcela.getMonth() + 1, 0).getDate();
          const dataParcela = new Date(mesParcela.getFullYear(), mesParcela.getMonth(), Math.min(diaInicial, ultimoDia));
          const dataIso = dataParcela.getFullYear() + "-" + String(dataParcela.getMonth() + 1).padStart(2, "0") + "-" + String(dataParcela.getDate()).padStart(2, "0");
          const valorParcela = centavosBase + (indice < centavosExtras ? 1 : 0);
          return {
            ...transacao,
            id: transacao.id + "-" + (indice + 1),
            descricao: transacao.descricao + " (" + (indice + 1) + "/" + parcelasTotal + ")",
            valor: valorParcela / 100,
            data: dataIso,
            parcelamentoId: transacao.id,
            parcelaAtual: indice + 1,
            parcelasTotal,
          };
        });
      })();
  const transacoesAntes = transacoes;
  transacoes = [...transacoes, ...transacoesNovas];

  try {
    salvarAlteracao({ added: transacoesNovas });
    form.reset();
    campoData.value = hoje;
    filtroMes.value = mesLancamento;
    updateBankPickerMark();
    selectedDateLabel.textContent = dataLegivel(hoje);
    document.querySelectorAll(".type-option").forEach((botao) => {
      const ativo = botao.dataset.type === tipoSelect.value;
      botao.classList.toggle("is-active", ativo);
      botao.setAttribute("aria-pressed", String(ativo));
    });
    atualizarParcelamento();
    campoOutroBanco.hidden = true;
    outroBancoInput.required = false;
    limparErro(appError);
    render();

    const doMes = transacoes.filter((item) => item.data.startsWith(mesLancamento));
    const saldoDepois = renda
      + doMes.filter((item) => item.tipo === "receita").reduce((s, item) => s + Number(item.valor || 0), 0)
      - doMes.filter((item) => item.tipo === "despesa").reduce((s, item) => s + Number(item.valor || 0), 0);

    const avisoParcelas = parcelasTotal > 1
      ? " Foram registradas " + parcelasTotal + " parcelas mensais, uma em cada mês. Use o filtro de mês para consultar cada lançamento."
      : "";
    if (transacao.valor >= 1000) {
      mostrarReacao("https://media.tumblr.com/tumblr_m5h0f2Mga01r36t23.gif", "Valor alto registrado", "Opa! Esse valor merece uma conferida no orçamento." + avisoParcelas, "Reação ao registrar um lançamento de R$ 1.000,00 ou mais.");
    } else if (saldoDepois > 0) {
      mostrarReacao("https://www.cuponomia.com.br/blog/wp-content/uploads/2016/05/gif_julius2.gif", "Saldo no positivo!", "Aí sim! Seu saldo voltou para o positivo." + avisoParcelas, "Seu saldo passou de zero para um valor positivo.");
    } else {
      mostrarReacao("https://media.tenor.com/_m6ggi9FSEUAAAAM/really-seriously.gif", "Lançamento registrado!", parcelasTotal > 1 ? "A compra foi dividida em " + parcelasTotal + " parcelas mensais, já distribuídas pelos meses correspondentes." : "Pronto! Mais uma movimentação anotada.", "Confirmação de lançamento salvo.");
    }

  } catch (error) {
    transacoes = transacoesAntes;
    console.error("Não foi possível salvar a transação neste aparelho.", error);
    mostrarErro(appError, "Não foi possível salvar neste aparelho. Verifique o espaço disponível no navegador.");
  }
});

lista.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-id]");
  if (!btn) return;
  const removidas = transacoes;
  transacoes = transacoes.filter((t) => String(t.id) !== btn.dataset.id);

  try {
    salvarAlteracao({ removed: [btn.dataset.id] });
    limparErro(appError);
    render();
  } catch (error) {
    transacoes = removidas;
    console.error("Não foi possível remover a transação deste aparelho.", error);
    mostrarErro(appError, "Não foi possível remover a transação. Tente novamente.");
  }
});

filtroMes.addEventListener("change", render);

function atualizarNavegacao() {
  const links = [...dashboardNavigation.querySelectorAll("a")];
  const atual = links.find((link) => link.hash === window.location.hash) || links[0];
  links.forEach((link) => link.removeAttribute("aria-current"));
  atual.setAttribute("aria-current", "location");
}
window.addEventListener("hashchange", atualizarNavegacao);
atualizarNavegacao();

// ---------- Renderização ----------
function render() {
  const configurado = renda > 0;
  principal.hidden = !configurado;
  incomeStart.hidden = configurado;
  monthActions.hidden = !configurado;
  dashboardNavigation.hidden = !configurado;
  if (!configurado) return;

  if (!filtroMes.value) filtroMes.value = hoje.slice(0, 7);
  const mes = filtroMes.value;
  const visiveis = transacoes
    .filter((t) => t.data.startsWith(mes))
    .sort((a, b) => b.data.localeCompare(a.data));

  renderTotais(visiveis);
  renderGastosPorSemana(visiveis, mes);
  renderVisaoMes(visiveis);
  renderGuiaOrcamento(visiveis);
  renderContasFixas();
  renderLista(visiveis);
  renderCategorias(visiveis);
}

window.owlwiseReadLocal = () => ({
  transactions: transacoes,
  profile: { income: renda, categories: categorias, limits: limites, fixedBills: contasFixas },
});
window.owlwiseSelectAccount = (uid) => {
  armazenamento.select(uid, contaLocal);
  contaLocal = uid;
  window.owlwiseRefreshLocal();
};
window.owlwiseRefreshLocal = () => {
  const configurado = renda > 0;
  const { transactions, profile } = armazenamento.read(contaLocal);
  transacoes = transactions;
  renda = Number(profile.income) || 0;
  categorias = Array.isArray(profile.categories) ? profile.categories : [...CATEGORIAS_PADRAO];
  limites = profile.limits && typeof profile.limits === "object" ? profile.limits : {};
  contasFixas = Array.isArray(profile.fixedBills) ? profile.fixedBills : [];
  renderOpcoesCategoria();
  render();
  if (!configurado && renda > 0 && setup.open) setup.close();
};
window.addEventListener("storage", (event) => {
  if (armazenamento.observes(event.key, contaLocal)) window.owlwiseRefreshLocal();
});

function renderGastosPorSemana(itens, mes) {
  const [ano, numeroMes] = mes.split("-").map(Number);
  const ultimoDia = new Date(ano, numeroMes, 0).getDate();
  const totais = Array.from({ length: Math.ceil(ultimoDia / 7) }, () => 0);

  for (const item of itens) {
    if (item.tipo !== "despesa") continue;
    const dia = Number(item.data.slice(8));
    if (dia >= 1 && dia <= ultimoDia) totais[Math.floor((dia - 1) / 7)] += Number(item.valor) || 0;
  }

  const maiorGasto = Math.max(1, ...totais);
  const semanas = totais.map((total, indice) => {
    const inicio = indice * 7 + 1;
    const fim = Math.min(inicio + 6, ultimoDia);
    const periodo = inicio === fim ? String(inicio) : `${inicio}–${fim}`;
    const coluna = document.createElement("li");
    coluna.title = `Dias ${periodo} · ${moeda(total)}`;

    const trilho = document.createElement("span");
    trilho.className = "expense-trend-track";
    trilho.setAttribute("aria-hidden", "true");
    const barra = document.createElement("span");
    barra.style.setProperty("--expense-level", String(total / maiorGasto));
    trilho.append(barra);

    const rotulo = document.createElement("span");
    rotulo.textContent = periodo;
    const valor = document.createElement("span");
    valor.className = "sr-only";
    valor.textContent = moeda(total);
    coluna.append(trilho, rotulo, valor);
    return coluna;
  });
  document.getElementById("expenseTrend").replaceChildren(...semanas);
}

function renderVisaoMes(itens) {
  const extras = itens.filter((t) => t.tipo === "receita").reduce((s, t) => s + Number(t.valor || 0), 0);
  const despesas = itens.filter((t) => t.tipo === "despesa").reduce((s, t) => s + Number(t.valor || 0), 0);
  const saldo = renda + extras - despesas;
  const porCategoria = {};
  itens.filter((t) => t.tipo === "despesa").forEach((t) => {
    porCategoria[t.categoria] = (porCategoria[t.categoria] || 0) + Number(t.valor || 0);
  });
  const maior = Object.entries(porCategoria).sort((a, b) => b[1] - a[1])[0];
  const [ano, mes] = filtroMes.value.split("-").map(Number);
  const diasNoMes = new Date(ano, mes, 0).getDate();
  const hojeLocal = new Date();
  const mesmoMes = hojeLocal.getFullYear() === ano && hojeLocal.getMonth() + 1 === mes;
  const diasConsiderados = mesmoMes ? Math.max(1, hojeLocal.getDate()) : diasNoMes;
  document.getElementById("insightTopCategory").textContent = maior ? maior[0] : "Sem despesas";
  document.getElementById("insightDailyAverage").textContent = moeda(despesas / diasConsiderados);
  const mensagem = document.getElementById("insightMessage");
  if (despesas === 0) mensagem.textContent = "Ainda não há despesas registradas. Comece lançando suas contas e gastos do dia a dia.";
  else if (saldo < 0) mensagem.textContent = "Os gastos registrados superaram a renda considerada. Revise os lançamentos e priorize o que é essencial.";
  else if (despesas / Math.max(1, renda + extras) >= 0.75) mensagem.textContent = "Boa parte da renda já foi utilizada. Confira as contas que ainda faltam entrar no planejamento.";
  else mensagem.textContent = "Seu orçamento registrado ainda tem margem. Lembre de incluir as contas fixas para ter uma visão mais completa.";
}

function renderContasFixas() {
  const mes = filtroMes.value;
  const nomes = categorias;
  const anterior = selectContaFixaCategoria.value;
  selectContaFixaCategoria.replaceChildren();
  nomes.forEach((nome) => {
    const option = document.createElement("option");
    option.value = nome;
    option.textContent = nome;
    selectContaFixaCategoria.append(option);
  });
  if (nomes.includes(anterior)) selectContaFixaCategoria.value = anterior;
  listaContasFixas.replaceChildren();
  document.getElementById("contasFixasCount").textContent = contasFixas.length + (contasFixas.length === 1 ? " conta" : " contas");
  if (!contasFixas.length) {
    const vazio = document.createElement("p");
    vazio.className = "recurring-empty";
    vazio.textContent = "Nenhuma conta cadastrada ainda. Adicione uma conta acima para facilitar seus próximos lançamentos.";
    listaContasFixas.append(vazio);
    return;
  }
  contasFixas.forEach((conta) => {
    const linha = document.createElement("article");
    linha.className = "recurring-item";
    const lancamentosConta = transacoes.filter((t) => String(t.recorrenciaId) === String(conta.id));
    const lancamentoMes = lancamentosConta.find((t) => t.recorrenciaMes === mes);
    const totalParcelas = Number(conta.parcelasTotal);
    const temLimiteParcelas = Number.isInteger(totalParcelas) && totalParcelas > 0;
    const parcelasLancadas = lancamentosConta.length;
    const parcelasConcluidas = temLimiteParcelas && parcelasLancadas >= totalParcelas;
    const info = document.createElement("div");
    info.className = "recurring-item-info";
    const nome = document.createElement("strong");
    nome.textContent = conta.descricao;
    const detalhe = document.createElement("small");
    detalhe.textContent = conta.categoria + " · vence dia " + conta.dia + (temLimiteParcelas ? " · " + Math.min(parcelasLancadas, totalParcelas) + " de " + totalParcelas + " parcelas" : "");
    info.append(nome, detalhe);
    const valor = document.createElement("strong");
    valor.className = "recurring-value";
    valor.textContent = moeda(conta.valor);
    const acoes = document.createElement("div");
    acoes.className = "recurring-item-actions";
    const lancada = Boolean(lancamentoMes);
    const lancar = document.createElement("button");
    lancar.type = "button";
    lancar.className = "recurring-launch";
    lancar.dataset.lancarConta = conta.id;
    lancar.disabled = lancada || parcelasConcluidas;
    lancar.textContent = parcelasConcluidas ? "Parcelas concluídas" : lancada ? "Lançada neste mês" : "Lançar no mês";
    const excluir = document.createElement("button");
    excluir.type = "button";
    excluir.className = "recurring-delete";
    excluir.dataset.excluirConta = conta.id;
    excluir.setAttribute("aria-label", "Excluir " + conta.descricao);
    excluir.textContent = "×";
    acoes.append(lancar, excluir);
    linha.append(info, valor, acoes);
    listaContasFixas.append(linha);
  });
}

formContaFixa.addEventListener("submit", (e) => {
  e.preventDefault();
  const descricao = document.getElementById("contaFixaNome").value.trim();
  const valor = Number(document.getElementById("contaFixaValor").value);
  const dia = Number(document.getElementById("contaFixaDia").value);
  const categoria = selectContaFixaCategoria.value;
  const parcelasRaw = campoContaFixaParcelas.value.trim();
  const parcelasTotal = parcelasRaw ? Number(parcelasRaw) : null;
  if (!descricao || !Number.isFinite(valor) || valor <= 0 || !Number.isInteger(dia) || dia < 1 || dia > 31 || (parcelasTotal !== null && (!Number.isInteger(parcelasTotal) || parcelasTotal < 1 || parcelasTotal > 360))) return;
  const nova = { id: crypto.randomUUID(), descricao, valor, dia, categoria, ...(parcelasTotal !== null ? { parcelasTotal } : {}) };
  contasFixas = [...contasFixas, nova];
  try {
    salvarAlteracao({ profile: { fixedBills: contasFixas } });
    formContaFixa.reset();
    document.getElementById("contaFixaDia").value = "10";
    feedbackContasFixas.hidden = true;
    renderContasFixas();
  } catch (error) {
    contasFixas = contasFixas.filter((item) => item.id !== nova.id);
    feedbackContasFixas.textContent = "Não foi possível salvar esta conta neste aparelho.";
    feedbackContasFixas.hidden = false;
  }
});

listaContasFixas.addEventListener("click", (e) => {
  const excluir = e.target.closest("[data-excluir-conta]");
  const lancar = e.target.closest("[data-lancar-conta]");
  if (excluir) {
    const anterior = contasFixas;
    contasFixas = contasFixas.filter((item) => String(item.id) !== excluir.dataset.excluirConta);
    try { salvarAlteracao({ profile: { fixedBills: contasFixas } }); renderContasFixas(); }
    catch { contasFixas = anterior; renderContasFixas(); }
    return;
  }
  if (lancar && !lancar.disabled) {
    const conta = contasFixas.find((item) => String(item.id) === lancar.dataset.lancarConta);
    if (!conta) return;
    const [ano, mes] = filtroMes.value.split("-").map(Number);
    const dia = Math.min(conta.dia, new Date(ano, mes, 0).getDate());
    const data = ano + "-" + String(mes).padStart(2, "0") + "-" + String(dia).padStart(2, "0");
    const nova = { id: crypto.randomUUID(), descricao: conta.descricao, valor: Number(conta.valor), tipo: "despesa", categoria: conta.categoria, banco: "", data, recorrenciaId: conta.id, recorrenciaMes: filtroMes.value };
    transacoes = [...transacoes, nova];
    try {
      salvarAlteracao({ added: [nova] });
      limparErro(appError);
      render();
      mostrarReacao(
        GIF_FEEDBACK.normal,
        "Conta recorrente lançada!",
        conta.descricao + " foi adicionada às movimentações de " + filtroMes.value + ".",
        "Reação ao lançar uma conta recorrente."
      );
    } catch (error) {
      transacoes = transacoes.filter((item) => item.id !== nova.id);
      mostrarErro(appError, "Não foi possível lançar esta conta. Tente novamente.");
    }
  }
});

function renderGuiaOrcamento(itens) {
  const totalRenda = renda + itens
    .filter((t) => t.tipo === "receita")
    .reduce((acc, t) => acc + t.valor, 0);

  const faixas = [
    ["budgetEssentials", 0.55, 0.70],
    ["budgetLifestyle", 0.10, 0.15],
    ["budgetReserve", 0.05, 0.10],
    ["budgetPriorities", 0.05, 0.15],
  ];

  faixas.forEach(([id, minimo, maximo]) => {
    const elemento = document.getElementById(id);
    if (!elemento) return;
    elemento.textContent = totalRenda > 0
      ? `${moeda(totalRenda * minimo)} a ${moeda(totalRenda * maximo)}`
      : "Informe sua renda";
  });

  const despesas = itens
    .filter((t) => t.tipo === "despesa")
    .reduce((acc, t) => acc + t.valor, 0);
  const percentual = totalRenda > 0 ? (despesas / totalRenda) * 100 : 0;
  const status = document.getElementById("budgetMonthStatus");
  const detalhe = document.getElementById("budgetMonthDetail");

  if (despesas === 0) {
    status.textContent = "Ainda não há despesas registradas neste mês.";
    detalhe.textContent = "Adicione seus gastos para acompanhar quanto da renda já está comprometido. Lembre-se de lançar também as contas fixas.";
  } else if (percentual > 100) {
    status.textContent = "Os gastos registrados já passaram da renda do mês.";
    detalhe.textContent = `${moeda(despesas)} em despesas, o equivalente a ${percentual.toFixed(0)}% da renda considerada. Revise os lançamentos e priorize as contas essenciais.`;
  } else if (percentual > 75) {
    status.textContent = "Boa parte da renda já está comprometida.";
    detalhe.textContent = `${moeda(despesas)} em despesas (${percentual.toFixed(0)}% da renda). Antes de assumir novos gastos, confira as contas que ainda faltam vencer.`;
  } else {
    status.textContent = "Você ainda tem margem no orçamento registrado.";
    detalhe.textContent = `${moeda(despesas)} em despesas (${percentual.toFixed(0)}% da renda). Separe primeiro o valor das contas que ainda não foram lançadas.`;
  }
}

function renderTotais(itens) {
  const extras = itens
    .filter((t) => t.tipo === "receita")
    .reduce((acc, t) => acc + t.valor, 0);
  const despesas = itens
    .filter((t) => t.tipo === "despesa")
    .reduce((acc, t) => acc + t.valor, 0);
  const total = renda + extras;
  const saldo = total - despesas;

  document.getElementById("receitas").textContent = moeda(total);
  document.getElementById("despesas").textContent = moeda(despesas);
  const elSaldo = document.getElementById("saldo");
  elSaldo.textContent = moeda(saldo);
  elSaldo.className = saldo >= 0 ? "verde" : "vermelho";

  const pct = (despesas / total) * 100;
  document.getElementById("usoTexto").textContent =
    `${pct.toFixed(0)}% da renda usada`;
  const barra = document.getElementById("usoBarra");
  barra.style.width = Math.min(pct, 100) + "%";
  barra.classList.toggle("estourou", pct > 100);
}

function renderLista(itens) {
  lista.innerHTML = "";
  if (itens.length === 0) {
    const vazio = document.createElement("li");
    vazio.className = "vazio";
    vazio.textContent = "Nenhuma transação neste período.";
    lista.append(vazio);
    return;
  }
  itens.forEach((t) => {
    const li = document.createElement("li");

    const info = document.createElement("div");
    info.className = "info";
    const nome = document.createElement("span");
    nome.textContent = t.descricao;
    const logoBanco = bankLogoSvg(t.banco);
    const detalhe = document.createElement("small");
    detalhe.className = "transaction-details";
    const [a, m, d] = t.data.split("-");
    const categoriaData = document.createElement("span");
    categoriaData.className = "transaction-detail-text";
    const categoryIcon = categoryIconSvg(t.categoria);
    if (categoryIcon) {
      const mark = document.createElement("span");
      mark.className = "category-house-icon";
      mark.innerHTML = categoryIcon;
      categoriaData.append(mark);
    }
    const categoryLabel = document.createElement("span");
    categoryLabel.textContent = [t.categoria, `${d}/${m}/${a}`].filter(Boolean).join(" · ");
    categoriaData.append(categoryLabel);
    detalhe.append(categoriaData);
    if (t.banco) {
      const bancoInfo = document.createElement("span");
      bancoInfo.className = "transaction-bank";
      if (logoBanco) {
        const marca = document.createElement("span");
        marca.className = "bank-mark";
        marca.setAttribute("role", "img");
        marca.setAttribute("aria-label", t.banco);
        marca.innerHTML = logoBanco;
        bancoInfo.append(marca);
      }
      const nomeBanco = document.createElement("span");
      nomeBanco.textContent = t.banco;
      bancoInfo.append(nomeBanco);
      detalhe.append(bancoInfo);
    }
    info.append(nome, detalhe);
    const valor = document.createElement("span");
    valor.className = "valor " + (t.tipo === "receita" ? "verde" : "vermelho");
    valor.textContent = (t.tipo === "receita" ? "+ " : "- ") + moeda(t.valor);

    const remover = document.createElement("button");
    remover.className = "remover";
    remover.dataset.id = t.id;
    remover.setAttribute("aria-label", "Remover transação");
    remover.textContent = "×";

    li.append(info, valor, remover);
    lista.append(li);
  });
}

function renderCategorias(itens) {
  const box = document.getElementById("categorias");
  box.innerHTML = "";
  const gastos = itens.filter((t) => t.tipo === "despesa");
  const porCategoria = {};
  gastos.forEach((t) => {
    porCategoria[t.categoria] = (porCategoria[t.categoria] || 0) + t.valor;
  });

  const visiveis = categorias.filter(
    (categoria) => (limites[categoria] || 0) > 0 || (porCategoria[categoria] || 0) > 0,
  );
  if (visiveis.length === 0) {
    const p = document.createElement("p");
    p.className = "vazio";
    p.textContent = "Defina limites pelo botão acima para acompanhar os gastos por categoria.";
    box.append(p);
    return;
  }

  visiveis.forEach((categoria) => {
    const gasto = porCategoria[categoria] || 0;
    const limite = limites[categoria] || 0;
    const pct = limite > 0 ? (gasto / limite) * 100 : 0;
    const div = document.createElement("div");
    div.className = "barra";

    const txt = document.createElement("div");
    txt.className = "barra-txt";
    const esq = document.createElement("span");
    const categoryIcon = categoryIconSvg(categoria);
    if (categoryIcon) {
      const mark = document.createElement("span");
      mark.className = "category-house-icon";
      mark.innerHTML = categoryIcon;
      esq.append(mark);
    }
    esq.append(document.createTextNode(categoria));
    const dir = document.createElement("span");
    dir.textContent =
      limite > 0
        ? `${moeda(gasto)} / ${moeda(limite)} (${pct.toFixed(0)}%)`
        : `${moeda(gasto)} · limite não definido`;
    txt.append(esq, dir);

    const fundo = document.createElement("div");
    fundo.className = "barra-fundo";
    const fill = document.createElement("div");
    fill.className = "barra-fill";
    fill.style.width = Math.min(pct, 100) + "%";
    fill.classList.toggle("estourou", limite > 0 && pct > 100);
    fundo.append(fill);

    div.append(txt, fundo);
    box.append(div);
  });
}

render();

// The local copy and queue are available even when Firebase cannot load offline.
const carregarNuvem = () => import("./cloud.js?v=2").catch((error) => {
  console.error("Falha ao carregar o backup OwlWise", error);
  document.getElementById("cloudStatus").textContent = "Backup indisponível · dados salvos neste aparelho";
});
if (navigator.onLine) carregarNuvem();
else {
  const entrar = document.getElementById("googleSignIn");
  entrar.disabled = true;
  if (contaLocal) document.getElementById("cloudStatus").textContent = "Sem conexão · alterações salvas neste aparelho";
  window.addEventListener("online", () => {
    entrar.disabled = false;
    carregarNuvem();
  }, { once: true });
}
