// Animações (26/12/2026): barra de leitura, cabeçalho que encolhe, parallax leve, entrada escalonada e ícones que se desenham
(function () {
  try {
    var reduz = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var h = document.querySelector("header"), foto = document.querySelector(".hero .retratos");
    var barra = document.createElement("div"); barra.className = "prog"; barra.setAttribute("aria-hidden", "true"); document.body.appendChild(barra);
    var ocupado = false;
    function quadro() {
      ocupado = false;
      var y = window.pageYOffset || 0, tot = document.documentElement.scrollHeight - window.innerHeight;
      if (h) h.classList.toggle("enc", y > 40);
      barra.style.transform = "scaleX(" + (tot > 0 ? Math.min(1, y / tot) : 0) + ")";
      if (foto && !reduz) foto.style.setProperty("--py", Math.min(40, y * 0.05).toFixed(1) + "px");
    }
    window.addEventListener("scroll", function () { if (!ocupado) { ocupado = true; requestAnimationFrame(quadro); } }, { passive: true });
    quadro();
    if (!reduz) {
      document.querySelectorAll(".rev").forEach(function (el) {
        var i = Array.prototype.indexOf.call(el.parentNode.children, el);
        if (i > 0) {
          el.style.transitionDelay = Math.min(i, 6) * 70 + "ms";
          el.addEventListener("transitionend", function t(e) { if (e.propertyName === "opacity") { el.style.transitionDelay = ""; el.removeEventListener("transitionend", t); } });
        }
      });
      var tem = false;
      document.querySelectorAll(".area svg path,.area svg circle,.area svg rect,.area svg line,.area svg polyline,.area svg ellipse").forEach(function (p) { p.setAttribute("pathLength", "1"); tem = true; });
      if (tem) document.documentElement.classList.add("js-traco");
    }
  } catch (e) {}
})();
// WhatsApp nas páginas novas + aviso de cookies (23/12/2026)
(function () {
  var ZAP = "5575999129670", MSG = "Olá! Vim pelo site do escritório Silva & Santos e quero contar o meu caso.";
  document.querySelectorAll("[data-zap]").forEach(function (a) {
    if (a.href.indexOf("wa.me") > -1) return;
    // sem mensagem própria, o texto diz de qual página a pessoa veio (é a medição de origem do contato, sem cookie)
    var pagina = location.pathname.replace(/index\.html$/, "") === "/" ? "" : document.title.split("|")[0].split(" · ")[0].trim();
    a.href = "https://wa.me/" + ZAP + "?text=" + encodeURIComponent(a.dataset.msg || (pagina ? MSG + " (Página: " + pagina + ")" : MSG)); a.target = "_blank"; a.rel = "noopener";
  });
  var ok = false; try { ok = localStorage.getItem("ss-cookies") === "ok"; } catch (e) {}
  if (ok) return;
  var raiz = document.currentScript ? document.currentScript.src.replace(/js\/extra\.js.*$/, "") : "/";
  var d = document.createElement("div"); d.className = "cookies"; d.setAttribute("role", "region"); d.setAttribute("aria-label", "Aviso de cookies");
  d.innerHTML = '<p>Este site não usa cookies de publicidade nem de rastreamento. Guardamos no seu navegador só o necessário para o site funcionar e para lembrar este aviso. <a href="' + raiz + 'privacidade/">Política de privacidade</a></p><button type="button" title="Fecha este aviso">Entendi</button>';
  d.querySelector("button").addEventListener("click", function () { try { localStorage.setItem("ss-cookies", "ok"); } catch (e) {} d.remove(); });
  document.body.appendChild(d);
})();

/* menu no celular: desliza até a seção em 0,35 s (26/12/2026) */
(function () {
  if (!window.matchMedia || !matchMedia("(max-width:860px),(pointer:coarse)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    var h = a.getAttribute("href"), el = h.length > 1 && document.getElementById(h.slice(1));
    if (!el) return;
    e.preventDefault();
    var de = window.pageYOffset, t0 = null, sair = false;
    function parar() { sair = true; }
    window.addEventListener("touchstart", parar, {once: true, passive: true});
    function passo(t) {
      if (sair) return;
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / 350), p = 1 - Math.pow(1 - k, 3);
      var ate = el.getBoundingClientRect().top + window.pageYOffset - 84;
      window.scrollTo({top: de + (ate - de) * p, behavior: "instant"});
      if (k < 1) requestAnimationFrame(passo); else window.removeEventListener("touchstart", parar);
    }
    requestAnimationFrame(passo);
    if (history.pushState) history.pushState(null, "", h);
  });
})();
