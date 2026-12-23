// Calculadora de rescisão trabalhista (23/12/2026)
// Roda inteira no navegador: nenhum dado digitado é enviado ou guardado.
(function () {
  "use strict";
  var DIA = 86400000;
  var ZAP = "5575999129670";

  function utc(a, m, d) { return new Date(Date.UTC(a, m, d)); }
  function lerData(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    if (!m) return null;
    var d = utc(+m[1], +m[2] - 1, +m[3]);
    if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
    return d;
  }
  function somaDias(d, n) { return new Date(d.getTime() + n * DIA); }
  function ultimoDia(a, m) { return utc(a, m + 1, 0).getUTCDate(); }
  function somaMeses(d, n) {
    var r = utc(d.getUTCFullYear(), d.getUTCMonth() + n, 1);
    r.setUTCDate(Math.min(d.getUTCDate(), ultimoDia(r.getUTCFullYear(), r.getUTCMonth())));
    return r;
  }
  // meses inteiros entre o início e o fim (fim exclusivo, isto é, o dia seguinte ao último dia contado)
  function mesesInteiros(ini, fimExcl) {
    var n = (fimExcl.getUTCFullYear() - ini.getUTCFullYear()) * 12 + fimExcl.getUTCMonth() - ini.getUTCMonth();
    while (n > 0 && somaMeses(ini, n) > fimExcl) n--;
    return Math.max(n, 0);
  }
  // meses pela data de admissão, contando como mês a fração de 15 dias ou mais
  function mesesComFracao(ini, fimExcl) {
    var n = mesesInteiros(ini, fimExcl);
    var resto = Math.round((fimExcl - somaMeses(ini, n)) / DIA);
    return n + (resto >= 15 ? 1 : 0);
  }
  // 13º: cada mês do calendário com 15 dias ou mais de trabalho vale 1/12
  function avos13(ini, fimExcl) {
    var n = 0, c = utc(ini.getUTCFullYear(), ini.getUTCMonth(), 1);
    while (c < fimExcl) {
      var prox = utc(c.getUTCFullYear(), c.getUTCMonth() + 1, 1);
      var a = Math.max(c, ini), b = Math.min(prox, fimExcl);
      if (Math.round((b - a) / DIA) >= 15) n++;
      c = prox;
    }
    return n;
  }
  function cent(v) { return Math.round((v + Number.EPSILON) * 100) / 100; }
  function moeda(v) { return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); }
  function dataBR(d) {
    return ("0" + d.getUTCDate()).slice(-2) + "/" + ("0" + (d.getUTCMonth() + 1)).slice(-2) + "/" + d.getUTCFullYear();
  }
  // aceita 3000 | 3.000 | 3.000,50 | 3000,50 | 3000.50 | R$ 3.000,00
  function lerValor(s) {
    s = String(s == null ? "" : s).replace(/[R$\s\u00a0]/g, "");
    if (!s) return NaN;
    if (!/^[\d.,]+$/.test(s)) return NaN;
    if (s.indexOf(",") > -1) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    if ((s.match(/\./g) || []).length > 1) return NaN;
    return parseFloat(s);
  }

  var MOTIVOS = {
    sem_justa_causa: "Demissão sem justa causa",
    pedido: "Pedido de demissão",
    justa_causa: "Demissão por justa causa",
    acordo: "Acordo entre empregado e empresa (art. 484-A da CLT)",
    indireta: "Rescisão indireta"
  };

  /* dados: { salario:Number, admissao:Date, saida:Date, motivo, aviso:'trabalhado'|'indenizado'|'nao_cumprido',
              feriasVencidas:Boolean, fgts:Number|null } */
  function calcular(d) {
    var S = d.salario, A = d.admissao, D = d.saida, motivo = d.motivo, aviso = d.aviso;
    var fimD = somaDias(D, 1);
    var itens = [], notas = [];
    var comDireitos = motivo === "sem_justa_causa" || motivo === "indireta";
    var acordo = motivo === "acordo";
    if (motivo === "justa_causa") aviso = "nenhum";
    if (motivo === "pedido" && aviso === "indenizado") aviso = "trabalhado";
    if (motivo !== "pedido" && aviso === "nao_cumprido") aviso = "trabalhado";

    // saldo de salário
    var diasSaldo;
    var mesmoMes = A.getUTCFullYear() === D.getUTCFullYear() && A.getUTCMonth() === D.getUTCMonth();
    if (mesmoMes) diasSaldo = Math.min(30, D.getUTCDate() - A.getUTCDate() + 1);
    else if (D.getUTCDate() === ultimoDia(D.getUTCFullYear(), D.getUTCMonth())) diasSaldo = 30;
    else diasSaldo = D.getUTCDate();
    itens.push({ nome: "Saldo de salário", detalhe: diasSaldo + " de 30 dias do mês da saída", valor: cent(S / 30 * diasSaldo) });

    // aviso prévio (Lei 12.506/2011)
    var anos = Math.floor(mesesInteiros(A, fimD) / 12);
    var diasAviso = Math.min(90, 30 + 3 * anos);
    var diasPagos = 0, P = D;
    if (aviso === "indenizado" && (comDireitos || acordo)) {
      diasPagos = acordo ? diasAviso / 2 : diasAviso;
      P = somaDias(D, Math.floor(diasPagos));
      itens.push({
        nome: acordo ? "Aviso prévio indenizado (metade)" : "Aviso prévio indenizado",
        detalhe: (acordo ? "metade de " + diasAviso + " dias" : diasAviso + " dias") + " (30 + 3 por ano completo; " + anos + (anos === 1 ? " ano completo" : " anos completos") + ")",
        valor: cent(S / 30 * diasPagos)
      });
      notas.push("<b>Projeção do aviso.</b> O aviso indenizado conta como tempo de serviço. Por isso o 13º e as férias proporcionais foram calculados até " + dataBR(P) + ".");
    } else if (aviso === "trabalhado" && (comDireitos || acordo) && diasAviso > 30) {
      notas.push("<b>Aviso trabalhado.</b> Pelo seu tempo de casa, o aviso seria de " + diasAviso + " dias. A conta considerou que a data de saída informada já é o fim do aviso. Os dias acima de 30 podem ser devidos em dinheiro. Confira o seu caso.");
    }
    if (motivo === "pedido" && aviso === "nao_cumprido") {
      itens.push({ nome: "Desconto do aviso prévio não cumprido", detalhe: "a empresa pode descontar o salário de 30 dias (CLT, art. 487, § 2º)", valor: -cent(S) });
    }
    var fimP = somaDias(P, 1);

    // 13º proporcional
    if (motivo !== "justa_causa") {
      var ini13 = utc(D.getUTCFullYear(), 0, 1);
      if (A > ini13) ini13 = A;
      var a13 = avos13(ini13, fimP);
      if (a13 > 0) itens.push({ nome: "13º salário proporcional", detalhe: a13 + "/12 (mês com 15 dias ou mais de trabalho conta inteiro)", valor: cent(S * a13 / 12) });
    }

    // férias
    var totalAvos = mesesComFracao(A, fimP);
    var periodos = Math.floor(totalAvos / 12);
    var prop = totalAvos % 12;
    var vencidas = !!d.feriasVencidas;
    if (prop === 0 && periodos >= (vencidas ? 2 : 1)) prop = 12;
    if (vencidas) {
      itens.push({ nome: "Férias vencidas", detalhe: "um período completo de 30 dias", valor: cent(S) });
      itens.push({ nome: "1/3 sobre as férias vencidas", detalhe: "", valor: cent(S / 3) });
    }
    if (motivo !== "justa_causa" && prop > 0) {
      var fp = cent(S * prop / 12);
      itens.push({ nome: "Férias proporcionais", detalhe: prop + "/12", valor: fp });
      itens.push({ nome: "1/3 sobre as férias proporcionais", detalhe: "", valor: cent(fp / 3) });
    }

    // FGTS
    var fgtsEstimado = d.fgts == null || isNaN(d.fgts);
    var mesesFgts = mesesComFracao(A, fimD);
    var saldoFgts = fgtsEstimado ? cent(S * 0.08 * mesesFgts) : d.fgts;
    if (comDireitos || acordo) {
      var pct = acordo ? 20 : 40;
      itens.push({
        nome: "Multa de " + pct + "% do FGTS",
        detalhe: "sobre saldo " + (fgtsEstimado ? "estimado" : "informado") + " de " + moeda(saldoFgts),
        valor: cent(saldoFgts * pct / 100)
      });
    }
    if (fgtsEstimado) notas.push("<b>FGTS estimado.</b> Como o saldo não foi informado, usamos 8% do salário atual por mês trabalhado (" + mesesFgts + (mesesFgts === 1 ? " mês" : " meses") + "): " + moeda(saldoFgts) + ". O valor real está no extrato do aplicativo FGTS e pode ser bem diferente.");

    var saque, seguro;
    if (comDireitos) {
      saque = "Nesta modalidade você pode sacar o saldo do FGTS, além da multa de 40%. Quem optou pelo saque-aniversário segue regra diferente. Confira o seu caso.";
      seguro = "Você pode pedir o seguro-desemprego, se cumprir os requisitos de tempo de trabalho da Lei 7.998/90." + (motivo === "indireta" ? " Na rescisão indireta, isso depende de a Justiça reconhecer a falta da empresa." : "");
    } else if (acordo) {
      saque = "No acordo, você pode sacar até 80% do saldo do FGTS (CLT, art. 484-A, § 1º).";
      seguro = "O acordo não dá direito ao seguro-desemprego (CLT, art. 484-A, § 2º).";
    } else if (motivo === "pedido") {
      saque = "No pedido de demissão não há multa nem saque do FGTS por este motivo. O saldo continua na sua conta do fundo.";
      seguro = "O pedido de demissão não dá direito ao seguro-desemprego.";
    } else {
      saque = "Na justa causa não há multa nem saque do FGTS por este motivo. O saldo continua na sua conta do fundo.";
      seguro = "A justa causa não dá direito ao seguro-desemprego.";
      notas.push("<b>Justa causa.</b> A conta inclui só o saldo de salário e as férias vencidas com um terço. Se você discorda do motivo alegado pela empresa, a justa causa pode ser discutida na Justiça.");
    }

    var total = 0;
    itens.forEach(function (i) { total += i.valor; });
    return {
      motivo: motivo, motivoNome: MOTIVOS[motivo], itens: itens, total: cent(total), notas: notas,
      saque: saque, seguro: seguro, anos: anos, diasAviso: diasAviso, projecao: P,
      fgts: { saldo: saldoFgts, estimado: fgtsEstimado, meses: mesesFgts }
    };
  }

  window.RescisaoSS = { calcular: calcular, lerValor: lerValor, lerData: lerData };

  // ---------- tela ----------
  var form = document.getElementById("calc-form");
  if (!form) return;
  var el = function (id) { return document.getElementById(id); };
  var cSal = el("c-salario"), cAdm = el("c-admissao"), cSai = el("c-saida"), cMot = el("c-motivo"),
      cAvi = el("c-aviso"), cFer = el("c-ferias"), cFgts = el("c-fgts"), res = el("c-resultado");

  var OPCOES = {
    padrao: [["indenizado", "Indenizado (pago sem trabalhar)"], ["trabalhado", "Trabalhado"]],
    pedido: [["trabalhado", "Trabalhado ou dispensado pela empresa"], ["nao_cumprido", "Não cumprido (saí sem trabalhar)"]],
    justa_causa: [["nenhum", "Não há aviso prévio na justa causa"]]
  };
  function ajustarAviso() {
    var lista = OPCOES[cMot.value] || OPCOES.padrao, atual = cAvi.value;
    cAvi.innerHTML = "";
    lista.forEach(function (o) {
      var op = document.createElement("option"); op.value = o[0]; op.textContent = o[1]; cAvi.appendChild(op);
    });
    if (lista.some(function (o) { return o[0] === atual; })) cAvi.value = atual;
    cAvi.disabled = cMot.value === "justa_causa";
  }
  cMot.addEventListener("change", ajustarAviso);
  ajustarAviso();

  function erro(campo, msg) {
    var e = el(campo.id + "-erro");
    e.textContent = msg || "";
    if (msg) campo.setAttribute("aria-invalid", "true"); else campo.removeAttribute("aria-invalid");
    return !msg;
  }

  function validar() {
    var ok = true, primeiro = null;
    function marca(campo, msg) { if (!erro(campo, msg)) { ok = false; if (!primeiro) primeiro = campo; } }
    var S = lerValor(cSal.value);
    marca(cSal, cSal.value.trim() === "" ? "Informe o seu salário bruto mensal." : (isNaN(S) || S <= 0) ? "Digite só o valor do salário, por exemplo 3.000,00." : S > 1000000 ? "Confira o valor do salário: ele parece alto demais." : "");
    var A = lerData(cAdm.value), D = lerData(cSai.value);
    var limite = utc(new Date().getFullYear() + 2, 0, 1);
    marca(cAdm, !cAdm.value ? "Informe a data de admissão." : !A || A.getUTCFullYear() < 1950 ? "Data de admissão inválida. Confira dia, mês e ano." : "");
    marca(cSai, !cSai.value ? "Informe a data de saída." : !D || D >= limite ? "Data de saída inválida. Confira dia, mês e ano." : (A && D < A) ? "A data de saída não pode ser anterior à data de admissão." : "");
    var F = null;
    if (cFgts.value.trim() !== "") {
      F = lerValor(cFgts.value);
      marca(cFgts, isNaN(F) || F < 0 ? "Digite só o valor do saldo, por exemplo 9.500,00, ou deixe em branco." : "");
    } else erro(cFgts, "");
    var fer = cFer.value === "sim";
    if (ok && fer && mesesComFracao(A, somaDias(D, 1)) < 12) marca(cFer, "Com menos de um ano de contrato ainda não existem férias vencidas. Marque Não.");
    else erro(cFer, "");
    if (!ok) { primeiro.focus(); return null; }
    return { salario: S, admissao: A, saida: D, motivo: cMot.value, aviso: cAvi.value, feriasVencidas: fer, fgts: F };
  }

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

  function mostrar(r) {
    var h = '<h3 id="c-res-titulo" tabindex="-1">Estimativa da sua rescisão</h3>' +
      '<p><b>' + esc(r.motivoNome) + '</b></p>' +
      '<table><caption class="so-leitor" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Verbas estimadas da rescisão</caption>' +
      '<thead><tr><th scope="col">Verba</th><th scope="col" class="v">Valor bruto</th></tr></thead><tbody>';
    r.itens.forEach(function (i) {
      h += '<tr><th scope="row">' + esc(i.nome) + (i.detalhe ? '<small>' + esc(i.detalhe) + '</small>' : '') + '</th><td class="v">' + moeda(i.valor) + '</td></tr>';
    });
    h += '</tbody><tfoot><tr><th scope="row">Total bruto estimado</th><td class="v" id="c-total">' + moeda(r.total) + '</td></tr></tfoot></table>' +
      '<p class="alerta">Estimativa bruta, sem descontos de INSS e IR; não substitui o cálculo do seu caso.</p>' +
      '<ul class="notas"><li><b>Saque do FGTS.</b> ' + esc(r.saque) + '</li><li><b>Seguro-desemprego.</b> ' + esc(r.seguro) + '</li>';
    r.notas.forEach(function (n) { h += '<li>' + n + '</li>'; });
    h += '<li><b>O que ficou de fora.</b> Horas extras, adicionais, comissões, 13º e férias de anos anteriores em atraso, multas por atraso no acerto e descontos legais não entram nesta conta.</li></ul>';
    var msg = "Olá! Usei a calculadora de rescisão do site. Motivo: " + r.motivoNome + ". Total bruto estimado: " + moeda(r.total).replace(/\u00a0/g, " ") + ". Quero conferir o meu cálculo.";
    h += '<a class="bt zap" id="c-zap" target="_blank" rel="noopener" href="https://wa.me/' + ZAP + '?text=' + encodeURIComponent(msg) + '">Conferir meu cálculo no WhatsApp</a>';
    res.innerHTML = h;
    res.hidden = false;
    var t = el("c-res-titulo");
    t.focus({ preventScroll: true });
    if (res.scrollIntoView) res.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var d = validar();
    if (!d) { res.hidden = true; res.innerHTML = ""; return; }
    mostrar(calcular(d));
  });
})();
