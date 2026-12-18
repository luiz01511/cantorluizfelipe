/* Pedido de orçamento curto: só nome e WhatsApp.
   Manda cópia por e-mail (FormSubmit) e abre o WhatsApp do Luiz com os dados (sem servidor). */
(function () {
  "use strict";

  var form = document.getElementById("form-orcamento");
  if (!form) return;

  // aqui o próprio formulário é o CTA; a barra fixa do celular só atrapalharia
  var barra = document.querySelector(".barra-mobile");
  if (barra) barra.remove();

  var etapas = form.querySelectorAll(".etapa[data-etapa]");
  var btn = document.getElementById("avancar");
  var erro = document.getElementById("erro");
  var CHAVE = "lf-orcamento";

  // formato vindo dos botões da página inicial (?formato=)
  var nomesFormato = { completo: "Show Completo", "ao-vivo": "Pagode Ao Vivo" };
  var formato = nomesFormato[new URLSearchParams(location.search).get("formato")] || "";

  // nome e telefone lembrados neste navegador
  try {
    var salvo = JSON.parse(localStorage.getItem(CHAVE) || "{}");
    if (salvo.nome) form.nome.value = salvo.nome;
    if (salvo.telefone) form.telefone.value = salvo.telefone;
  } catch (e) {}
  form.addEventListener("input", function () {
    try { localStorage.setItem(CHAVE, JSON.stringify({ nome: form.nome.value, telefone: form.telefone.value })); } catch (e) {}
  });

  // máscara de telefone
  form.telefone.addEventListener("input", function () {
    var d = this.value.replace(/\D/g, "").slice(0, 11);
    var r = d;
    if (d.length > 2) r = "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length > 7) r = "(" + d.slice(0, 2) + ") " + d.slice(2, d.length - 4) + "-" + d.slice(-4);
    this.value = r;
  });

  function dados() {
    return { nome: form.nome.value.trim(), telefone: form.telefone.value.trim() };
  }

  function marcarErro(campo, msg) {
    erro.textContent = msg;
    var c = campo.closest(".campo");
    if (c) c.classList.add("erro");
    campo.focus();
    return false;
  }

  function validar() {
    erro.textContent = "";
    form.querySelectorAll(".campo.erro").forEach(function (c) { c.classList.remove("erro"); });
    var d = dados();
    if (d.nome.length < 2) return marcarErro(form.nome, "Informe seu nome.");
    if (d.telefone.replace(/\D/g, "").length < 10) return marcarErro(form.telefone, "Informe um WhatsApp válido com DDD.");
    return true;
  }

  function mensagem() {
    // nome e telefone completos vão só no e-mail; aqui só o primeiro nome, para a conversa soar natural
    var primeiro = dados().nome.split(/\s+/)[0];
    var m = "Olá, Luiz Felipe! Aqui é " + primeiro + ". Conheci seu trabalho pela sua página, gostei muito e quero um orçamento ";
    return m + (formato ? "do " + formato + "." : "de show.");
  }

  // cópia do pedido por e-mail: o Luiz recebe o contato mesmo que a pessoa não envie a mensagem no WhatsApp
  function enviarEmail() {
    var email = (window.LF_CONFIG || {}).emailPedidos;
    if (!email) return;
    var d = dados();
    var corpo = {
      _subject: "Novo pedido de orçamento: " + d.nome,
      _template: "table",
      _captcha: "false",
      Nome: d.nome,
      WhatsApp: d.telefone,
      "Link para chamar": "https://wa.me/55" + d.telefone.replace(/\D/g, ""),
      Interesse: formato || "-",
      Origem: location.href,
    };
    try {
      fetch("https://formsubmit.co/ajax/" + encodeURIComponent(email), {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(corpo),
        keepalive: true,
      }).catch(function () {});
    } catch (e) {}
  }

  function enviar(e) {
    if (e) e.preventDefault();
    if (!validar()) return;
    var link = window.LF_linkWhats(mensagem());
    document.getElementById("link-final").href = link;
    etapas.forEach(function (el) { el.classList.toggle("ativa", el.getAttribute("data-etapa") === "ok"); });
    btn.style.display = "none";
    enviarEmail();
    window.open(link, "_blank", "noopener");
  }

  form.addEventListener("submit", enviar);
})();
