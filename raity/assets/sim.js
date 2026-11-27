/* RAITY · Simulador de precalificación */
(function () {
  "use strict";
  var C = RaityCalc, CFG = RAITY_CONFIG, R = window.Raity, P0 = CFG.parametros;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var DRAFT = "raity_borrador_v1";
  var paso = 0, ULT = 6, perfilActual = null, resActual = null;
  var params = { uva: P0.uva, dolar: P0.dolar, gastosEscritura: P0.gastosEscritura, inflacion: P0.inflacionAnualSupuesta, salarios: P0.salariosAnualSupuesto };

  var TIPOS = [["dependencia", "Relación de dependencia"], ["monotributo", "Monotributo"], ["autonomo", "Responsable inscripto / autónomo"], ["jubilado", "Jubilado/a o pensionado/a"], ["informal", "Trabajo sin registrar"]];
  var ANTIG = [["<1", "Menos de 1 año"], ["1-2", "De 1 a 2 años"], [">2", "Más de 2 años"]];
  var BANCOS_TXT = { ninguna: "Sin cuenta sueldo", bancor: "Bancor", nacion: "Banco Nación", bbva: "BBVA", santander: "Santander", macro: "Banco Macro", ciudad: "Banco Ciudad", corrientes: "Banco de Corrientes", otro: "Otro banco" };
  var TIPOPROP = { usada: "usada", estrenar: "a estrenar", pozo: "desde el pozo", construccion: "construcción" };

  // ---------- dinero
  function num(v) { return +(String(v || "").replace(/\D/g, "")) || 0; }
  function fmtIn(el) { var n = num(el.value); el.value = n ? C.fmtNum(n) : ""; }
  function bindMoney(root) {
    $$("[data-money]", root).forEach(function (el) {
      if (el._b) return; el._b = 1;
      el.addEventListener("input", function () { var pos = el.value.length - el.selectionStart; fmtIn(el); try { var p = Math.max(0, el.value.length - pos); el.setSelectionRange(p, p); } catch (e) {} guardarBorrador(); actualizarMini(); });
    });
  }

  // ---------- personas (ingresos)
  function renderPersonas() {
    var compra = val("compra"), n = compra === "solo" ? 1 : 2, cont = $("#personas"), prev = leerIngresos();
    var html = "";
    for (var k = 0; k < n; k++) {
      var t = k === 0 ? (n === 1 ? "Tus ingresos" : "Vos") : (compra === "pareja" ? "Tu pareja" : "Tu familiar o codeudor");
      html += '<div class="persona" data-k="' + k + '"><h3>' + t + '</h3>' +
        '<fieldset><legend>¿Cómo trabaja' + (k === 0 ? "s" : "") + '?</legend><div class="opts">' +
        TIPOS.map(function (x, i) { return '<label class="opt"' + (i === 2 ? ' style="grid-column:1/-1"' : "") + '><input type="radio" name="tipo' + k + '" value="' + x[0] + '"' + (i === 0 ? " checked" : "") + '><span>' + x[1] + '</span></label>'; }).join("") +
        '</div></fieldset>' +
        '<fieldset class="fAnt"><legend>¿Hace cuánto?</legend><div class="opts c3">' +
        ANTIG.map(function (x, i) { return '<label class="opt"><input type="radio" name="ant' + k + '" value="' + x[0] + '"' + (i === 2 ? " checked" : "") + '><span>' + x[1] + '</span></label>'; }).join("") +
        '</div></fieldset>' +
        '<div class="f" data-req="neto' + k + '" style="margin-bottom:0"><label for="neto' + k + '">Ingreso neto por mes</label><div class="money"><span>$</span><input type="text" inputmode="numeric" id="neto' + k + '" data-money placeholder="Ej.: 1.500.000"></div><div class="hint">Lo que cobrás en mano (el recibo “neto”, o lo que te queda como independiente).</div><div class="err">Contanos un monto aproximado.</div></div></div>';
    }
    cont.innerHTML = html;
    prev.forEach(function (p, k) { if (k >= n) return; setRadio("tipo" + k, p.tipo); setRadio("ant" + k, p.antig); if (p.neto) $("#neto" + k).value = C.fmtNum(p.neto); });
    bindMoney(cont);
    $$("input", cont).forEach(function (el) { el.addEventListener("change", function () { toggleAnt(); guardarBorrador(); }); });
    toggleAnt();
  }
  function toggleAnt() { $$(".persona").forEach(function (p) { var k = p.getAttribute("data-k"); var t = val("tipo" + k); $(".fAnt", p).hidden = (t === "jubilado"); }); }
  function leerIngresos() {
    return $$(".persona").map(function (p) { var k = p.getAttribute("data-k"); var t = val("tipo" + k); return { tipo: t, antig: t === "jubilado" ? ">2" : val("ant" + k), neto: num(($("#neto" + k) || {}).value) }; });
  }

  function val(name) { var el = $('input[name="' + name + '"]:checked'); return el ? el.value : null; }
  function setRadio(name, v) { var el = $('input[name="' + name + '"][value="' + v + '"]'); if (el) el.checked = true; }

  // ---------- perfil
  function leerPerfil() {
    var compra = val("compra");
    var edades = [num($("#edad1").value)]; if (compra !== "solo") edades.push(num($("#edad2").value));
    var mon = val("monProp"), vp = num($("#valorProp").value);
    params.dolar = num($("#dolar").value) || P0.dolar;
    return {
      provincia: $("#provincia").value, ciudad: $("#ciudad").value.trim(),
      primeraVivienda: val("primera") === "si", tipoPropiedad: val("tipoProp"),
      compra: compra, edades: edades, personasCargo: +val("cargo"), ffaa: $("#ffaa").checked,
      ingresos: leerIngresos(), cuentaSueldo: $("#cuentaSueldo").value,
      ahorrosPesos: num($("#ahPesos").value), ahorrosUSD: num($("#ahUSD").value),
      deudasCuotas: num($("#deudas").value), atrasos: val("atrasos"),
      monProp: mon, valorPropiedadOriginal: vp || null,
      valorPropiedad: vp ? (mon === "usd" ? vp * params.dolar : vp) : null,
      zona: $("#zona").value.trim(),
      parametros: { uva: params.uva, dolar: params.dolar, gastosEscritura: params.gastosEscritura }
    };
  }

  // ---------- borrador
  function guardarBorrador() {
    try {
      var d = {}; $$("#f input, #f select").forEach(function (el) {
        if (!el.id && !el.name) return;
        if (el.type === "radio") { if (el.checked) d["r:" + el.name] = el.value; }
        else if (el.type === "checkbox") d["c:" + el.id] = el.checked;
        else if (el.id) d[el.id] = el.value;
      });
      d._paso = paso > ULT ? ULT : paso; d._params = params;
      localStorage.setItem(DRAFT, JSON.stringify(d));
    } catch (e) {}
  }
  function cargarBorrador() {
    var d; try { d = JSON.parse(localStorage.getItem(DRAFT) || "null"); } catch (e) {} if (!d) return false;
    Object.keys(d).forEach(function (k) {
      if (k.indexOf("r:") === 0) { if (k.indexOf("r:tipo") === 0 || k.indexOf("r:ant") === 0) return; setRadio(k.slice(2), d[k]); }
    });
    onCompra();
    Object.keys(d).forEach(function (k) {
      if (k[0] === "_") return;
      if (k.indexOf("r:") === 0) setRadio(k.slice(2), d[k]);
      else if (k.indexOf("c:") === 0) { var c = document.getElementById(k.slice(2)); if (c) c.checked = d[k]; }
      else { var el = document.getElementById(k); if (el && el.type !== "radio") el.value = d[k]; }
    });
    if (d._params) Object.assign(params, d._params);
    toggleAnt(); onMonProp(); actualizarMini();
    return d._paso || 0;
  }

  // ---------- UI helpers
  function onCompra() { var s = val("compra") === "solo"; $("#fEdad2").hidden = s; renderPersonas(); }
  function onMonProp() { var u = val("monProp") === "usd"; $("#mProp").classList.toggle("usd", u); $("#mPropS").textContent = u ? "US$" : "$"; }
  function actualizarMini() {
    var d = num($("#dolar").value) || P0.dolar, t = num($("#ahPesos").value) + num($("#ahUSD").value) * d;
    $("#sumAh").textContent = "Total para usar: " + C.fmtARS(t) + (num($("#ahUSD").value) ? " (≈ " + C.fmtUSD(t / d) + ")" : "");
  }
  function casita(n, luz) { $$("#casita .pz").forEach(function (g) { g.classList.toggle("on", +g.getAttribute("data-p") <= n); }); $("#luz").classList.toggle("on", !!luz); }

  function validar(s) {
    var ok = true, first = null;
    function mark(sel, bad) { var f = $('[data-req="' + sel + '"]'); if (!f) return; f.classList.toggle("invalid", bad); if (bad) { ok = false; first = first || f; } }
    if (s === 1) mark("provincia", !$("#provincia").value);
    if (s === 2) { var e1 = num($("#edad1").value); mark("edad1", !(e1 >= 18 && e1 <= 80)); if (val("compra") !== "solo") { var e2 = num($("#edad2").value); mark("edad2", !(e2 >= 18 && e2 <= 80)); } }
    if (s === 3) $$(".persona").forEach(function (p) { var k = p.getAttribute("data-k"); mark("neto" + k, !num($("#neto" + k).value)); });
    if (s === 8) {
      mark("nombre", $("#nombre").value.trim().length < 2);
      mark("tel", $("#tel").value.replace(/\D/g, "").length < 8);
      mark("consent1", !$("#c1").checked); mark("consent2", !$("#c2").checked);
    }
    if (first) { var i = $("input,select", first); if (i) i.focus(); first.scrollIntoView({ block: "center", behavior: "smooth" }); }
    return ok;
  }

  function ir(n) {
    paso = n;
    $$(".paso").forEach(function (s) { s.classList.toggle("on", +s.getAttribute("data-s") === n); });
    var enPasos = n >= 1 && n <= ULT;
    $("#progWrap").hidden = !enPasos;
    if (enPasos) { $$(".prog span").forEach(function (s, i) { s.classList.toggle("on", i < n); }); $("#progTxt").textContent = "Paso " + n + " de " + ULT; $("#progTime").textContent = n < ULT ? "≈ " + Math.max(1, Math.round((ULT - n) * 0.7)) + " min" : "último paso"; }
    casita(Math.min(n, 6), n >= 7);
    $("#casita").style.display = n >= 8 ? "none" : "";
    $("#navbar").hidden = n === 0;
    var next = $("#bNext");
    if (n >= 1 && n < ULT) next.textContent = "Siguiente";
    if (n === ULT) next.textContent = "Ver mi resultado";
    if (n === 7) next.textContent = "Guardar y enviar mi caso";
    if (n === 8) next.textContent = "Guardar mi caso";
    $("#navbar").hidden = n === 0 || n === 9;
    if (n === 7) calcular();
    window.scrollTo({ top: 0, behavior: "smooth" });
    guardarBorrador();
    if (history.replaceState) history.replaceState(null, "", n ? "#p" + n : location.pathname);
  }

  // ---------- resultado
  function calcular() { perfilActual = leerPerfil(); resActual = C.evaluar(perfilActual, CFG); renderResultado(perfilActual, resActual); }

  function alertaHTML(a) { return '<div class="alerta ' + a.nivel + '">' + R.IC[a.nivel === "info" ? "info" : "warn"] + '<div>' + R.esc(a.texto) + '</div></div>'; }

  function resumenCaso(p, r) {
    var m = r.mejor, o = {};
    o.veredicto = r.veredicto; o.ingresoFormal = r.ingresoFormal; o.ahorros = r.ahorros;
    if (m) { o.mejorBanco = m.nombre; o.tasa = m.tasa ? m.tasa.etiqueta : ""; o.plazo = m.plazo; o.prestamoMax = Math.round(m.prestamoMax); o.cuotaMax = Math.round(m.cuotaMax); o.valorMax = Math.round(m.valorMax); o.valorMaxUSD = Math.round(m.valorMax / r.parametros.dolar); }
    if (p.valorPropiedad && m && m.objetivo) { var bo = mejorObjetivo(r); o.objetivo = { valor: p.valorPropiedad, llega: bo.objetivo.llega, banco: bo.nombre, cuota: Math.round(bo.objetivo.cuota), faltaAhorro: Math.round(bo.objetivo.faltaAhorro), faltaIngreso: bo.objetivo.faltaIngreso == null ? null : Math.round(bo.objetivo.faltaIngreso) }; }
    o.bancos = r.bancos.filter(function (b) { return b.estado !== "no_aplica" && b.id !== "iaf"; }).map(function (b) { return { banco: b.corto, tasa: b.tasa ? b.tasa.tna : null, plazo: b.plazo, prestamo: Math.round(b.prestamoMax), valorMax: Math.round(b.valorMax) }; });
    o.uva = r.parametros.uva; o.dolar = r.parametros.dolar;
    return o;
  }
  function mejorObjetivo(r) {
    var l = r.aplicables.filter(function (b) { return b.objetivo; });
    var ok = l.filter(function (b) { return b.objetivo.llega; });
    if (ok.length) return ok.sort(function (a, b) { return a.objetivo.cuota - b.objetivo.cuota; })[0];
    return l.sort(function (a, b) { return a.objetivo.faltaAhorro - b.objetivo.faltaAhorro; })[0] || r.mejor;
  }

  function renderResultado(p, r) {
    var D = r.parametros.dolar, m = r.mejor, h = "", V = p.valorPropiedad;
    var nombre = $("#nombre").value.trim();
    var usd = function (x) { return C.fmtUSD(x / D); };
    // encabezado
    if (r.veredicto === "llega" && V) {
      var bo = mejorObjetivo(r);
      h += '<div class="res-head"><span class="estado ok">' + R.IC.check.replace("<svg", '<svg width="14" height="14"') + ' Tu estimación</span><h2>¡Buenas noticias' + (nombre ? ", " + R.esc(nombre) : "") + '! La casa que buscás entra</h2>' +
        '<div class="res-big">' + C.fmtM(V) + '</div><div class="res-usd">' + usd(V) + ' · con ' + R.esc(bo.nombre) + '</div></div>';
      h += kpis([["Préstamo que necesitás", C.fmtM(bo.objetivo.prestamoNecesario), Math.round(bo.objetivo.prestamoNecesario / r.parametros.uva).toLocaleString("es-AR") + " UVA"], ["Cuota inicial", C.fmtARS(bo.objetivo.cuota), C.fmtPct(bo.objetivo.cuota / r.ingresoFormal) + " de tu ingreso"], ["Entrada + gastos", C.fmtM(V * (1 + r.gastosAhorro) - bo.objetivo.prestamoNecesario), "Anticipo y ~" + Math.round(r.gastosAhorro * 100) + "% de escritura"], ["Plazo y tasa", bo.plazo + " años", bo.tasa ? bo.tasa.etiqueta.split(" ")[0] + " + UVA" : ""]]);
      h += barraAhorro(r.ahorros, V * (1 + r.gastosAhorro) - bo.objetivo.prestamoNecesario);
    } else if (r.veredicto === "llega") {
      h += '<div class="res-head"><span class="estado ok">' + R.IC.check.replace("<svg", '<svg width="14" height="14"') + ' Tu estimación</span><h2>¡Buenas noticias' + (nombre ? ", " + R.esc(nombre) : "") + '! Podrías buscar una casa de hasta</h2>' +
        '<div class="res-big">' + C.fmtM(m.valorMax) + '</div><div class="res-usd">' + usd(m.valorMax) + ' · con ' + R.esc(m.nombre) + '</div></div>';
      var ent = m.valorMax * (1 + r.gastosAhorro) - m.prestamoParaValorMax;
      h += kpis([["Préstamo máximo", C.fmtM(m.prestamoMax), Math.round(m.prestamoMaxUVA).toLocaleString("es-AR") + " UVA"], ["Cuota inicial máxima", C.fmtARS(m.cuotaParaValorMax || m.cuotaMax), Math.round(m.ratio * 100) + "% de tu ingreso, menos deudas"], ["Entrada + gastos", C.fmtM(ent), "Sale de tus ahorros"], ["Plazo y tasa", m.plazo + " años", m.tasa ? m.tasa.etiqueta.split(" ")[0] + " + UVA" : ""]]);
      h += '<p class="fine" style="text-align:center;margin-top:-6px">Lo que te limita hoy: <b>' + ({ ingresos: "tus ingresos (la cuota máxima)", ahorros: "tus ahorros para la entrada", tope: "el tope del banco" }[m.limite]) + '</b>.</p>';
    } else {
      h += '<div class="res-head"><span class="estado camino">Tu estimación</span><h2>Hoy no llegás, pero hay camino</h2><p class="fine" style="font-size:.95rem">Te decimos exactamente qué falta. Con estos números armamos tu plan.</p></div>';
    }
    // brechas
    var gaps = brechas(p, r);
    if (gaps) h += gaps;
    // alertas
    if (r.alertas.length) h += '<div class="blk"><h3>Para tener en cuenta</h3>' + r.alertas.map(alertaHTML).join("") + '</div>';
    // bancos
    h += '<div class="blk"><h3>Comparación de bancos para tu perfil</h3><p class="fine">Ordenados de mejor a peor para vos. Datos relevados el ' + CFG.fechaRelevamiento + '.</p>';
    var apl = r.bancos.filter(function (b) { return b.estado === "califica" || b.estado === "con_observaciones" || b.estado === "consultar"; });
    var no = r.bancos.filter(function (b) { return b.estado === "no_aplica"; });
    h += apl.map(function (b, i) { return bancoHTML(b, i === 0 && b.estado !== "consultar", r, V); }).join("") || '<p>Con los datos de hoy ningún banco aplica. Mirá abajo los motivos.</p>';
    if (no.length) h += '<details><summary class="toggle-more">Ver los ' + no.length + ' que hoy no aplican y por qué</summary>' + no.map(function (b) { return bancoHTML(b, false, r, V); }).join("") + '</details>';
    h += '</div>';
    // UVA
    if (m && (m.cuotaParaValorMax || m.cuotaMax) && r.ingresoFormal > 0) h += uvaHTML(r, V ? (mejorObjetivo(r).objetivo.cuota || m.cuotaMax) : (m.cuotaParaValorMax || m.cuotaMax));
    // supuestos
    h += '<div class="blk no-print"><h3>Supuestos de la cuenta</h3><p class="fine">Podés cambiarlos y recalcular.</p>' +
      '<div class="param"><span>Valor UVA<br><small class="fine">Dato al ' + P0.uvaFecha + ' (' + P0.uvaFuente + ') · verificar</small></span><input type="text" inputmode="decimal" id="pUva" value="' + C.fmtNum(params.uva, 2) + '"></div>' +
      '<div class="param"><span>Dólar<br><small class="fine">' + P0.dolarFuente + ', ' + P0.dolarFecha + '</small></span><input type="text" inputmode="numeric" id="pDol" value="' + C.fmtNum(params.dolar) + '"></div>' +
      '<div class="param"><span>Gastos de escritura, impuestos y tasación</span><input type="text" inputmode="decimal" id="pGas" value="' + C.fmtNum(params.gastosEscritura * 100, 1) + '%"></div>' +
      '<button type="button" class="btn btn-s btn-block" id="bRecalc">Recalcular</button></div>';
    h += '<div class="stack no-print" style="margin-bottom:12px"><button type="button" class="btn btn-s" id="bPrintRes">Descargar o imprimir (PDF)</button><button type="button" class="btn btn-s" id="bEdit">Cambiar mis datos</button></div>';
    h += '<p class="legal">Esta estimación es orientativa y no es una aprobación: cada banco analiza tu caso y decide. Supone cuota de hasta 25% del ingreso neto formal (menos tus cuotas actuales), sistema francés, tasa fija + UVA y que el crédito termine antes de los ' + P0.edadMaxFinCredito + ' años. Las tasas cambian seguido.</p>';
    $("#resultado").innerHTML = h;
    bindResultado(r);
  }

  function kpis(l) { return '<div class="kpis">' + l.map(function (k) { return '<div class="kpi"><span>' + k[0] + '</span><b>' + k[1] + '</b><small>' + (k[2] || "") + '</small></div>'; }).join("") + '</div>'; }
  function barraAhorro(ah, nec) {
    var pc = nec > 0 ? Math.min(1, ah / nec) : 1;
    return '<div class="blk"><b style="color:var(--petroleo)">Tus ahorros cubren el ' + Math.round(pc * 100) + '% de lo que necesitás de entrada</b><div class="bar"><i style="width:' + (pc * 100) + '%"></i></div><span class="fine">Tenés ' + C.fmtM(ah) + ' · necesitás ' + C.fmtM(Math.max(0, nec)) + ' (anticipo + ~5% de gastos)</span></div>';
  }

  function brechas(p, r) {
    var m = r.mejor, V = p.valorPropiedad, D = r.parametros.dolar, out = [];
    if (p.atrasos === "actuales") out.push('<div class="g"><b>1. Regularizar los atrasos</b><br>Es lo primero: mientras haya atrasos actuales, ningún banco aprueba. Te ayudamos a armar un plan para ponerte al día.</div>');
    if (r.ingresoFormal <= 0 && r.ingresoInformal > 0) {
      var p2 = JSON.parse(JSON.stringify(p)); p2.ingresos.forEach(function (x) { if (x.tipo === "informal") { x.tipo = "monotributo"; x.antig = ">2"; } }); p2.atrasos = "no";
      var r2 = C.evaluar(p2, CFG), m2 = r2.mejor;
      if (m2) out.push('<div class="g"><b>Formalizar tus ingresos</b><br>Si los ' + C.fmtARS(r.ingresoInformal) + ' que cobrás hoy estuvieran registrados (por ejemplo con monotributo), podrías llegar a una casa de <b>' + C.fmtM(m2.valorMax) + '</b> (' + C.fmtUSD(m2.valorMax / D) + ') con ' + m2.nombre + '. Los bancos suelen pedir 2 años de antigüedad.</div>');
    } else if (r.ingresoFormal <= 0) out.push('<div class="g"><b>Sumar un ingreso registrado</b><br>Sin un ingreso que el banco pueda verificar no hay crédito. Se puede sumar a un cotitular o codeudor.</div>');
    if (V && m) {
      var bo = mejorObjetivo(r), o = bo.objetivo;
      if (!o.llega) {
        if (o.superaTope) out.push('<div class="g"><b>La propiedad supera el tope de ' + bo.nombre + '</b><br>Probá con otro banco o una propiedad de menor valor.</div>');
        out.push('<div class="g">Para la casa de <b>' + C.fmtM(V) + '</b> (' + C.fmtUSD(V / D) + ') te faltan <b>' + C.fmtM(o.faltaAhorro) + '</b> de ahorro (' + C.fmtUSD(o.faltaAhorro / D) + ') con ' + bo.nombre + '.</div>');
        if (o.faltaIngreso != null && o.faltaIngreso > 0) out.push('<div class="g">O, con los ahorros que tenés, un ingreso del hogar <b>' + C.fmtARS(o.faltaIngreso) + ' más por mes</b> (' + C.fmtARS(r.ingresoFormal + o.faltaIngreso) + ' en total). Sumar a un cotitular puede cerrar esa diferencia.</div>');
        else if (o.ahorroMinimo) out.push('<div class="g">Aunque suba tu ingreso, ' + bo.nombre + ' financia hasta ' + Math.round(bo.financiacion * 100) + '%: vas a necesitar al menos <b>' + C.fmtM(o.ahorroMinimo) + '</b> (' + C.fmtUSD(o.ahorroMinimo / D) + ') entre anticipo y gastos.</div>');
        if (m.valorMax > 0 && r.ingresoFormal > 0) out.push('<div class="g">O buscar una propiedad de hasta <b>' + C.fmtM(m.valorMax) + '</b> (' + C.fmtUSD(m.valorMax / D) + '): esa sí entra hoy con ' + m.nombre + '.</div>');
      }
    } else if (m && r.veredicto !== "llega" && r.ingresoFormal > 0 && m.valorMax > 0) {
      out.push('<div class="g">Cuando esté resuelto, con tus números de hoy podrías buscar hasta <b>' + C.fmtM(m.valorMax) + '</b> (' + C.fmtUSD(m.valorMax / D) + ').</div>');
    }
    if (!out.length) return "";
    return '<div class="blk"><h3>' + (r.veredicto === "llega" ? "Qué te falta" : "Qué te falta para llegar") + '</h3><div class="gap">' + out.join("") + '</div><a class="btn btn-wa btn-block" style="margin-top:12px" href="' + R.waLink("Hola Raity, hice la precalificación y quiero armar un plan para llegar a mi crédito.") + '" target="_blank" rel="noopener">' + R.IC.wa.replace("<svg", '<svg width="20" height="20"') + ' Armemos tu plan juntos</a></div>';
  }

  function bancoHTML(b, top, r, V) {
    var pill = { califica: '<span class="pill ok">Calificarías</span>', con_observaciones: '<span class="pill obs">Con observaciones</span>', no_aplica: '<span class="pill no">No aplica</span>', consultar: '<span class="pill obs">Consultar</span>' }[b.estado];
    if (top && V && b.objetivo) pill = b.objetivo.llega ? '<span class="pill ok">Entra tu casa</span>' : '<span class="pill obs">Falta para tu casa</span>';
    var h = '<div class="banco' + (top ? " top1" : "") + (b.estado === "no_aplica" ? " no" : "") + '"><div class="bh"><div><b>' + R.esc(b.nombre) + '</b>' + (top ? ' <span class="pill ok" style="background:var(--paja);color:var(--tinta)">Mejor para vos</span>' : "") + '<div class="tasa">' + (b.tasa ? R.esc(b.tasa.etiqueta) : "") + (b.plazo ? " · " + b.plazo + " años" : "") + '</div></div>' + pill + '</div>';
    if (b.estado !== "no_aplica" && b.estado !== "consultar") {
      if (V && b.objetivo) h += '<div class="grid"><div><span>Préstamo posible</span><b>' + C.fmtM(b.objetivo.prestamoPosible) + '</b></div><div><span>Cuota inicial</span><b>' + C.fmtARS(b.objetivo.cuota) + '</b></div><div><span>' + (b.objetivo.llega ? "Entra" : "Falta ahorro") + '</span><b>' + (b.objetivo.llega ? "Sí" : C.fmtM(b.objetivo.faltaAhorro)) + '</b></div></div>';
      else h += '<div class="grid"><div><span>Préstamo máx.</span><b>' + C.fmtM(b.prestamoMax) + '</b></div><div><span>Cuota inicial</span><b>' + C.fmtARS(b.cuotaParaValorMax || b.cuotaMax) + '</b></div><div><span>Casa hasta</span><b>' + C.fmtM(b.valorMax) + '</b></div></div>';
    }
    var items = b.motivos.concat(b.estado === "no_aplica" ? [] : b.obs);
    if (b.cuotaFuente && b.cuotaFuente.indexOf("supuesto") === 0 && b.estado !== "no_aplica") items.push("Cuota/ingreso: " + b.cuotaFuente + ".");
    if (top && b.nota) items.push(b.nota);
    if (b.estado === "consultar" && b.nota) items.push(b.nota);
    if (items.length) h += '<ul>' + items.map(function (x) { return "<li>" + R.esc(x) + "</li>"; }).join("") + '</ul>';
    return h + '</div>';
  }

  function uvaHTML(r, cuota0) {
    var ing = r.ingresoFormal, inf = params.inflacion, sal = params.salarios, A = 10;
    var esc = [
      { n: "Si los sueldos acompañan la inflación", c: "#6E9FA8", d: C.escenarioUVA(cuota0, ing, inf, inf, A) },
      { n: "Tu escenario", c: "#2F5C66", d: C.escenarioUVA(cuota0, ing, inf, sal, A) },
      { n: "Si los sueldos quedan 10 puntos abajo", c: "#E3A487", d: C.escenarioUVA(cuota0, ing, inf, Math.max(-0.5, inf - 0.10), A) }
    ];
    var W = 320, H = 170, pl = 34, pb = 22, pt = 10, maxR = Math.max(0.5, Math.ceil(Math.max.apply(null, esc.map(function (e) { return e.d[A].ratio; })) * 10) / 10);
    var x = function (t) { return pl + (W - pl - 8) * t / A; }, y = function (v) { return pt + (H - pt - pb) * (1 - v / maxR); };
    var svg = '<svg class="uva-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolución de la cuota sobre el ingreso">';
    for (var g = 0; g <= maxR + 1e-9; g += 0.1) svg += '<line x1="' + pl + '" x2="' + (W - 8) + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="#E4EEEF"/><text x="' + (pl - 4) + '" y="' + (y(g) + 4) + '" font-size="9" text-anchor="end" fill="#4A6369">' + Math.round(g * 100) + '%</text>';
    for (var t = 0; t <= A; t += 2) svg += '<text x="' + x(t) + '" y="' + (H - 6) + '" font-size="9" text-anchor="middle" fill="#4A6369">' + (t ? "año " + t : "hoy") + '</text>';
    svg += '<line x1="' + pl + '" x2="' + (W - 8) + '" y1="' + y(0.3) + '" y2="' + y(0.3) + '" stroke="#9B3D2A" stroke-dasharray="4 3" opacity=".5"/><text x="' + (W - 10) + '" y="' + (y(0.3) - 4) + '" font-size="8.5" text-anchor="end" fill="#9B3D2A">30%: zona de alerta</text>';
    esc.forEach(function (e) { svg += '<polyline fill="none" stroke="' + e.c + '" stroke-width="' + (e.n === "Tu escenario" ? 3 : 2) + '" stroke-linecap="round" points="' + e.d.map(function (p) { return x(p.anio) + "," + y(p.ratio); }).join(" ") + '"/>'; });
    svg += '</svg>';
    var t5 = esc[1].d[5];
    return '<div class="blk"><h3>¿Y si la cuota se vuelve pesada? Escenarios UVA</h3>' +
      '<p class="fine">La cuota está en UVA: en pesos sube con la inflación. Lo que importa es cuánto pesa sobre tu sueldo.</p>' + svg +
      '<div class="fine" style="display:grid;gap:4px;margin-bottom:10px">' + esc.map(function (e) { return '<span><i style="display:inline-block;width:14px;height:3px;background:' + e.c + ';vertical-align:middle;margin-right:6px"></i>' + e.n + ' → ' + C.fmtPct(e.d[A].ratio, 0) + ' en 10 años</span>'; }).join("") + '</div>' +
      '<div class="row2"><div class="f" style="margin:0"><label for="pInf" style="font-size:.85rem">Inflación anual</label><input type="number" id="pInf" value="' + Math.round(inf * 100) + '" step="1"></div><div class="f" style="margin:0"><label for="pSal" style="font-size:.85rem">Suba de sueldos anual</label><input type="number" id="pSal" value="' + Math.round(sal * 100) + '" step="1"></div></div>' +
      '<p style="margin-top:12px;font-size:.92rem">En tu escenario, en 5 años la cuota pasaría de <b>' + C.fmtARS(cuota0) + '</b> a <b>' + C.fmtARS(t5.cuota) + '</b> (pesos de ese momento) y pesaría <b>' + C.fmtPct(t5.ratio, 0) + '</b> de tu ingreso.</p>' +
      '<p class="fine" style="margin:0">Protección: por norma del BCRA, si la cuota se despega más de 10% de la evolución de los salarios, podés pedir extender el plazo (hasta 25% más). Confirmalo con tu banco antes de firmar.</p></div>';
  }

  function bindResultado(r) {
    var rc = $("#bRecalc"); if (rc) rc.onclick = function () {
      var u = parseFloat(($("#pUva").value || "").replace(/\./g, "").replace(",", ".")); if (u > 0) params.uva = u;
      var d = num($("#pDol").value); if (d > 0) { params.dolar = d; $("#dolar").value = C.fmtNum(d); }
      var g = parseFloat(($("#pGas").value || "").replace(",", ".")); if (g >= 0 && g < 30) params.gastosEscritura = g / 100;
      calcular(); guardarBorrador();
    };
    ["#pInf", "#pSal"].forEach(function (s) { var el = $(s); if (el) el.onchange = function () { params.inflacion = (+$("#pInf").value || 0) / 100; params.salarios = (+$("#pSal").value || 0) / 100; calcular(); guardarBorrador(); var b = $("#pInf"); if (b) b.closest(".blk").scrollIntoView({ block: "center" }); }; });
    var pr = $("#bPrintRes"); if (pr) pr.onclick = function () { window.print(); };
    var ed = $("#bEdit"); if (ed) ed.onclick = function () { ir(1); };
  }

  // ---------- guardar caso
  function textoWA(c) {
    var p = c.perfil, s = c.resumen, D = s.dolar, L = [];
    L.push("Hola Raity, soy " + c.nombre + ". Hice la precalificación en la web.");
    L.push("Caso: " + c.id);
    L.push("");
    L.push("• Dónde: " + [p.ciudad, p.provincia].filter(Boolean).join(", ") + " · " + (p.primeraVivienda ? "primera vivienda" : "ya tengo otra propiedad") + " · " + TIPOPROP[p.tipoPropiedad]);
    L.push("• Compro: " + ({ solo: "solo/a", pareja: "con mi pareja", familiar: "con un familiar/codeudor" }[p.compra]) + " · edad " + p.edades.join(" y ") + (p.personasCargo ? " · " + p.personasCargo + " a cargo" : ""));
    L.push("• Ingresos netos: " + p.ingresos.map(function (x) { return C.fmtARS(x.neto) + " (" + TIPOS.filter(function (t) { return t[0] === x.tipo; })[0][1].toLowerCase() + (x.tipo !== "jubilado" ? ", " + ANTIG.filter(function (a) { return a[0] === x.antig; })[0][1].toLowerCase() : "") + ")"; }).join(" + "));
    L.push("• Cuenta sueldo: " + BANCOS_TXT[p.cuentaSueldo]);
    L.push("• Ahorros: " + C.fmtARS(p.ahorrosPesos) + " + " + C.fmtUSD(p.ahorrosUSD) + " (≈ " + C.fmtM(s.ahorros) + ")");
    L.push("• Cuotas actuales: " + C.fmtARS(p.deudasCuotas) + " · Atrasos: " + ({ no: "no", regularizados: "sí, regularizados", actuales: "sí, actuales" }[p.atrasos]));
    L.push("• Busco: " + (p.valorPropiedad ? (p.monProp === "usd" ? C.fmtUSD(p.valorPropiedadOriginal) : C.fmtARS(p.valorPropiedad)) : "sin definir") + (p.zona ? " · zona " + p.zona : ""));
    L.push("");
    if (s.mejorBanco) L.push("Resultado: " + (s.veredicto === "llega" ? "califico" : "hoy no llego, quiero un plan") + ". Mejor opción " + s.mejorBanco + " (" + (s.tasa || "").split(" ")[0] + " + UVA, " + s.plazo + " años): préstamo hasta " + C.fmtM(s.prestamoMax) + ", casa hasta " + C.fmtM(s.valorMax) + " (" + C.fmtUSD(s.valorMaxUSD) + ").");
    else L.push("Resultado: hoy no llego, quiero un plan.");
    if (s.objetivo && !s.objetivo.llega) L.push("Para mi casa me faltan " + C.fmtM(s.objetivo.faltaAhorro) + " de ahorro" + (s.objetivo.faltaIngreso ? " o " + C.fmtARS(s.objetivo.faltaIngreso) + " más de ingreso por mes" : "") + ".");
    L.push("(Estimación orientativa, UVA " + C.fmtNum(s.uva, 2) + ", dólar " + C.fmtARS(D) + ")");
    return L.join("\n");
  }

  function guardarCaso() {
    var p = leerPerfil(), r = C.evaluar(p, CFG);
    var id = (perfilActual && perfilActual._id) || R.nuevoId();
    var c = {
      id: id, fecha: new Date().toISOString(), nombre: $("#nombre").value.trim(), tel: $("#tel").value.trim(), email: $("#email").value.trim(),
      consentimientos: { privacidad: $("#c1").checked, contacto: $("#c2").checked, avisosPropiedades: $("#c3").checked, fecha: new Date().toISOString() },
      perfil: p, resumen: resumenCaso(p, r), estado: "Nuevo", asesor: "", notas: "", origen: "web"
    };
    R.upsertCaso(c);
    if (perfilActual) perfilActual._id = id;
    var envio = R.enviarPlanilla("precalificacion", c);
    renderListo(c, envio);
    ir(9);
  }

  function renderListo(c, envio) {
    var wa = R.waLink(textoWA(c));
    var h = '<div class="res-head"><svg viewBox="0 0 120 104" style="width:96px;margin:0 auto 8px">' + R.LOGO.replace(/^<svg[^>]*>/, "").replace("</svg>", "") + '</svg>' +
      '<span class="estado ok">' + R.IC.check.replace("<svg", '<svg width="14" height="14"') + ' Caso guardado</span><h2>¡Listo, ' + R.esc(c.nombre) + '!</h2><p>Tu número de caso es</p><div class="caso-num">' + c.id + '</div></div>' +
      '<div class="blk"><h3>Último paso: mandanos tu caso</h3><p class="fine">Te abrimos WhatsApp con el resumen ya escrito. Solo tenés que tocar enviar.' + (R.CFG.whatsappNumero ? "" : ' <b>(Versión de prueba: elegí a quién mandarlo.)</b>') + '</p>' +
      '<a class="btn btn-wa btn-block" href="' + wa + '" target="_blank" rel="noopener">' + R.IC.wa.replace("<svg", '<svg width="20" height="20"') + ' Enviar mi caso por WhatsApp</a>' +
      '<p class="fine" id="envioPlanilla" style="margin:10px 0 0"></p></div>' +
      '<div class="stack"><a class="btn btn-p" href="../ahorros/?caso=' + encodeURIComponent(c.id) + '">Seguir: ahorros y origen de fondos →</a>' +
      '<a class="btn btn-s" href="../caso/?id=' + encodeURIComponent(c.id) + '">Ver y descargar mi resumen (PDF)</a>' +
      '<button type="button" class="btn btn-s" id="bNuevo">Hacer otra simulación</button></div>' +
      '<div class="blk" style="margin-top:14px"><h3>Qué sigue</h3><ol style="margin:0;padding-left:20px;font-size:.94rem"><li>Te escribimos por WhatsApp para una charla corta de diagnóstico.</li><li>Te pasamos la lista exacta de lo que te falta.</li><li>Si querés avanzar, armamos juntos el plan y el legajo.</li></ol></div>';
    $("#listo").innerHTML = h;
    $("#bNuevo").onclick = function () { localStorage.removeItem(DRAFT); location.href = location.pathname; };
    envio.then(function (x) { var el = $("#envioPlanilla"); if (!el) return; el.textContent = x.skipped ? "Guardamos tu caso en este dispositivo." : x.ok ? "También lo registramos en nuestra planilla." : "Guardamos tu caso en este dispositivo."; });
  }

  // ---------- init
  function init() {
    var sel = $("#provincia"); sel.innerHTML = '<option value="">Elegí…</option>' + CFG.provincias.map(function (p) { return '<option' + (p === "Córdoba" ? " selected" : "") + '>' + p + '</option>'; }).join("");
    $("#dolar").value = C.fmtNum(P0.dolar); $("#dolarLbl").textContent = P0.dolarFuente + ", " + P0.dolarFecha + " · editable";
    $$('input[name="compra"]').forEach(function (el) { el.addEventListener("change", onCompra); });
    $$('input[name="monProp"]').forEach(function (el) { el.addEventListener("change", onMonProp); });
    renderPersonas(); bindMoney(document);
    $("#f").addEventListener("change", guardarBorrador);
    $("#f").addEventListener("submit", function (e) { e.preventDefault(); });
    $$("[data-go]").forEach(function (b) { b.onclick = function () { ir(+b.getAttribute("data-go")); }; });
    $("#bNext").onclick = function () {
      if (paso >= 1 && paso <= ULT && !validar(paso)) return;
      if (paso === 8) { if (validar(8)) guardarCaso(); return; }
      ir(paso + 1);
    };
    $("#bBack").onclick = function () { ir(paso === 8 ? 7 : Math.max(0, paso - 1)); };
    $$("#f input").forEach(function (el) { el.addEventListener("input", function () { var f = el.closest(".f"); if (f) f.classList.remove("invalid"); }); });
    var sp = cargarBorrador();
    var h = location.hash.match(/^#p(\d)$/);
    if (h && sp) ir(Math.min(+h[1], 7)); else ir(0);
    if (sp && !h) {
      var b = document.createElement("div"); b.className = "alerta info no-print"; b.style.marginBottom = "12px";
      b.innerHTML = R.IC.info + '<div>Tenés una simulación empezada. <button type="button" class="toggle-more" style="padding:0">Seguir donde quedé</button></div>';
      $(".paso[data-s='0']").insertBefore(b, $(".paso[data-s='0']").children[2]);
      b.querySelector("button").onclick = function () { ir(Math.max(1, Math.min(sp, 7))); };
    }
  }
  document.addEventListener("DOMContentLoaded", init);
  window.__raitySim = { leerPerfil: leerPerfil, textoWA: textoWA };
})();
