// WhatsApp nas páginas novas + aviso de cookies (23/12/2026)
(function () {
  var ZAP = "5575999129670", MSG = "Olá! Vim pelo site do escritório Silva & Santos e quero contar o meu caso.";
  document.querySelectorAll("[data-zap]").forEach(function (a) {
    if (a.href.indexOf("wa.me") > -1) return;
    a.href = "https://wa.me/" + ZAP + "?text=" + encodeURIComponent(a.dataset.msg || MSG); a.target = "_blank"; a.rel = "noopener";
  });
  var ok = false; try { ok = localStorage.getItem("ss-cookies") === "ok"; } catch (e) {}
  if (ok) return;
  var raiz = document.currentScript ? document.currentScript.src.replace(/js\/extra\.js.*$/, "") : "/";
  var d = document.createElement("div"); d.className = "cookies"; d.setAttribute("role", "region"); d.setAttribute("aria-label", "Aviso de cookies");
  d.innerHTML = '<p>Este site não usa cookies de publicidade nem de rastreamento. Guardamos no seu navegador só o necessário para o site funcionar e para lembrar este aviso. <a href="' + raiz + 'privacidade/">Política de privacidade</a></p><button type="button" title="Fecha este aviso">Entendi</button>';
  d.querySelector("button").addEventListener("click", function () { try { localStorage.setItem("ss-cookies", "ok"); } catch (e) {} d.remove(); });
  document.body.appendChild(d);
})();
