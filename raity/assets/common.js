/* RAITY · utilidades compartidas */
(function () {
  "use strict";
  var CFG = window.RAITY_CONFIG;
  var LOGO = '<svg viewBox="0 0 120 104" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M14 40 C 12 76, 36 94, 60 94 C 84 94, 108 76, 106 40" stroke="#F5CF86" stroke-width="9"/><path d="M22 62 C 32 80, 50 86, 72 84" stroke="#6E9FA8" stroke-width="7.5"/><path d="M52 89 C 74 89, 92 80, 99 64" stroke="#E3A487" stroke-width="7.5"/></g><path transform="translate(0 5)" d="M60 18 L84 38 Q86 40 86 43 L86 70 Q86 73 83 73 L37 73 Q34 73 34 70 L34 43 Q34 40 36 38 Z" fill="#6E9FA8"/><rect x="53" y="56" width="14" height="22" rx="4" fill="#F5CF86"/></svg>';
  var IC = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>'
  };

  function waLink(texto) {
    var n = (CFG.whatsappNumero || "").replace(/\D/g, "");
    var t = encodeURIComponent(texto || "Hola Raity, quiero averiguar por un crédito hipotecario.");
    return n ? "https://wa.me/" + n + "?text=" + t : "https://wa.me/?text=" + t;
  }

  // casos en este dispositivo
  var KEY = "raity_casos_v1";
  function casos() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function guardarCasos(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} }
  function upsertCaso(c) { var l = casos(); var i = l.findIndex(function (x) { return x.id === c.id; }); if (i >= 0) l[i] = Object.assign({}, l[i], c); else l.unshift(c); guardarCasos(l); return c; }
  function getCaso(id) { return casos().find(function (x) { return x.id === id; }); }
  function nuevoId() {
    var d = new Date(), a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    for (var i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)];
    return "RA-" + String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0") + "-" + s;
  }
  function enviarPlanilla(tipo, data) {
    if (!CFG.appsScriptUrl) return Promise.resolve({ ok: false, skipped: true });
    return fetch(CFG.appsScriptUrl, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ tipo: tipo, data: data }) })
      .then(function () { return { ok: true }; }).catch(function () { return { ok: false }; });
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // header
  function header() {
    document.querySelectorAll("[data-logo]").forEach(function (el) { el.innerHTML = LOGO; });
    document.querySelectorAll("[data-ic]").forEach(function (el) { el.innerHTML = IC[el.getAttribute("data-ic")] || ""; });
    document.querySelectorAll("[data-wa]").forEach(function (el) { el.href = waLink(el.getAttribute("data-wa") || ""); el.target = "_blank"; el.rel = "noopener"; });
    var top = document.querySelector(".top");
    if (top) { var f = function () { top.classList.toggle("scrolled", window.scrollY > 4); }; window.addEventListener("scroll", f, { passive: true }); f(); }
  }
  document.addEventListener("DOMContentLoaded", header);

  window.Raity = { CFG: CFG, LOGO: LOGO, IC: IC, waLink: waLink, casos: casos, guardarCasos: guardarCasos, upsertCaso: upsertCaso, getCaso: getCaso, nuevoId: nuevoId, enviarPlanilla: enviarPlanilla, esc: esc };
})();
