/* RAITY · Motor de precalificación (sin dependencias, testeable con Node) */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.RaityCalc = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Valor presente de una cuota fija (sistema francés). Devuelve el capital que paga esa cuota.
  function capitalDesdeCuota(cuota, tna, anios) {
    if (cuota <= 0 || anios <= 0) return 0;
    var i = tna / 12, n = Math.round(anios * 12);
    if (i === 0) return cuota * n;
    return cuota * (1 - Math.pow(1 + i, -n)) / i;
  }
  // Cuota francesa para un capital
  function cuotaDesdeCapital(capital, tna, anios) {
    if (capital <= 0 || anios <= 0) return 0;
    var i = tna / 12, n = Math.round(anios * 12);
    if (i === 0) return capital / n;
    return capital * i / (1 - Math.pow(1 + i, -n));
  }

  function cumple(req, p, valorUVA) {
    if (req.cuentaSueldo && p.cuentaSueldo !== req.cuentaSueldo) return false;
    if (req.cliente && p.cuentaSueldo !== req.cliente && !(p.clienteDe || []).includes(req.cliente)) return false;
    if (req.primeraVivienda && !p.primeraVivienda) return false;
    if (req.provincia && p.provincia !== req.provincia) return false;
    if (req.tipo && p.tipoPropiedad !== req.tipo) return false;
    if (req.valorMaxUVA && valorUVA != null && valorUVA > req.valorMaxUVA) return false;
    return true;
  }

  function evaluar(perfil, cfg) {
    var P = Object.assign({}, cfg.parametros, perfil.parametros || {});
    var uva = P.uva, g = P.gastosEscritura, dolar = P.dolar;
    var p = perfil;
    var ingresos = (p.ingresos || []).filter(function (x) { return x && x.neto > 0; });
    var ingresoFormal = 0, ingresoInformal = 0;
    ingresos.forEach(function (x) { if (x.tipo === "informal") ingresoInformal += x.neto; else ingresoFormal += x.neto; });
    var ingresoTotal = ingresoFormal + ingresoInformal;
    var ahorros = (p.ahorrosPesos || 0) + (p.ahorrosUSD || 0) * dolar;
    var deudas = p.deudasCuotas || 0;
    var edades = (p.edades || []).filter(function (e) { return e > 0; });
    var edadMayor = edades.length ? Math.max.apply(null, edades) : 0;
    var edadMenor = edades.length ? Math.min.apply(null, edades) : 0;
    var V = p.valorPropiedad > 0 ? p.valorPropiedad : null;
    var VUVA = V ? V / uva : null;

    // ---- alertas generales
    var alertas = [];
    if (p.atrasos === "actuales")
      alertas.push({ nivel: "alto", texto: "Tenés atrasos actuales. Mientras figuren en la Central de Deudores del BCRA, los bancos no aprueban. Primero los regularizamos y después presentamos." });
    else if (p.atrasos === "regularizados")
      alertas.push({ nivel: "medio", texto: "Tuviste atrasos ya regularizados. Los bancos miran los últimos 12 a 24 meses: conviene revisar tu situación en el BCRA antes de presentar." });
    if (ingresoInformal > 0)
      alertas.push({ nivel: ingresoFormal > 0 ? "medio" : "alto", texto: "Los ingresos sin registrar no cuentan para el banco. No los sumamos al cálculo, pero hay caminos para formalizarlos (monotributo, por ejemplo)." });
    ingresos.forEach(function (x, k) {
      var yo = k === 0;
      if (x.tipo === "dependencia" && x.antig === "<1") alertas.push({ nivel: "medio", texto: (yo ? "Tenés" : "Tu cotitular tiene") + " menos de 1 año en el trabajo actual. Muchos bancos piden al menos 1 año (algunos aceptan 6 meses)." });
      if ((x.tipo === "monotributo" || x.tipo === "autonomo") && x.antig !== ">2") alertas.push({ nivel: "medio", texto: (yo ? "Facturás" : "Tu cotitular factura") + " hace menos de 2 años. Los bancos suelen pedir 2 años de antigüedad como independiente." });
      if (x.tipo === "monotributo" || x.tipo === "autonomo") alertas.push({ nivel: "info", texto: "Para independientes el banco toma lo que muestran la facturación y las declaraciones juradas, no lo que entra en mano. Si declarás menos, califica menos." , unica: "indep"});
    });
    // quitar duplicadas
    var vistos = {};
    alertas = alertas.filter(function (a) { var k = a.unica || a.texto; if (vistos[k]) return false; vistos[k] = 1; return true; });
    if (p.ahorrosUSD > 0)
      alertas.push({ nivel: "info", texto: "Si tus dólares están en efectivo, conviene bancarizarlos con tiempo y poder justificar su origen. Te lo explicamos en el paso de ahorros." });

    var bancos = cfg.bancos.map(function (b) {
      var r = { id: b.id, nombre: b.nombre, corto: b.corto, nota: b.nota, cuotaFuente: b.cuotaFuente, motivos: [], obs: [], estado: "califica" };
      if (b.soloInformativo) {
        r.estado = p.ffaa ? "consultar" : "no_aplica";
        r.tasa = b.tasas[0]; r.motivos.push(p.ffaa ? "Línea exclusiva para personal militar: hay que consultarla directo con el IAF." : "Solo para personal de las Fuerzas Armadas.");
        return r;
      }
      if (b.provincias !== "todas" && b.provincias.indexOf(p.provincia) < 0) {
        r.estado = "no_aplica"; r.motivos.push("Línea para " + b.provincias.join(" y ") + ".");
      }
      // tasa
      var tasa = null;
      for (var t = 0; t < b.tasas.length; t++) { if (cumple(b.tasas[t].requiere, p, VUVA)) { tasa = b.tasas[t]; break; } }
      r.tasa = tasa;
      // tope de valor para tasa preferencial sin valor cargado
      var valorMaxUVA = null;
      if (!V && tasa && tasa.requiere.valorMaxUVA) { valorMaxUVA = tasa.requiere.valorMaxUVA; r.obs.push("Para esta tasa la vivienda no puede superar " + fmtNum(valorMaxUVA) + " UVA (" + fmtM(valorMaxUVA * uva) + ")."); }

      // plazo por edad
      var plazo = b.plazoMax;
      if (edadMayor) {
        var porEdad = P.edadMaxFinCredito - edadMayor;
        if (porEdad < plazo) { plazo = Math.max(0, Math.floor(porEdad)); r.obs.push("Por edad, el plazo baja a " + plazo + " años (el crédito debería terminar antes de los " + P.edadMaxFinCredito + ")."); }
      }
      if (plazo < P.plazoMinimoAnios) { r.estado = "no_aplica"; r.motivos.push("Por la edad, el plazo posible es demasiado corto."); }
      r.plazo = plazo;

      var ratio = b.cuotaIngreso;
      if (b.id === "ciudad" && p.tipoPropiedad === "pozo") ratio = 0.22;
      var topeCapital = Infinity, topeValor = valorMaxUVA ? valorMaxUVA * uva : Infinity;
      var f = b.financiacion;

      // reglas Bancor Córdoba
      if (b.reglasCordoba && r.estado !== "no_aplica") {
        var rc = b.reglasCordoba;
        if (edades.some(function (e) { return e < rc.edadMin || e > rc.edadMax; })) { r.estado = "no_aplica"; r.motivos.push("Pide edad de " + rc.edadMin + " a " + rc.edadMax + " años."); }
        if (ingresoFormal < rc.smvmMin * P.smvm) { r.estado = "no_aplica"; r.motivos.push("Pide ingreso mínimo de " + rc.smvmMin + " salarios mínimos (" + fmtARS(rc.smvmMin * P.smvm) + ")."); }
        if (!p.primeraVivienda) { r.estado = "no_aplica"; r.motivos.push("Pide no tener otra propiedad."); }
        topeCapital = rc.topeUVA * uva;
        topeValor = Math.min(topeValor, rc.tasacionMaxUVA * uva);
        r.obs.push("Tope de préstamo: " + fmtNum(rc.topeUVA) + " UVA (" + fmtM(topeCapital) + ").");
        if (p.tipoPropiedad === "construccion") { f = 1; r.obs.push("En construcción financia hasta el 100%."); }
      }
      if (b.id === "ciudad" && p.provincia !== "CABA" && r.estado !== "no_aplica") r.obs.push("Confirmá con el banco si financia propiedades fuera de CABA.");

      var cuotaMax = Math.max(0, ratio * ingresoFormal - deudas);
      if (deudas > 0) r.obs.push("Restamos tus cuotas actuales (" + fmtARS(deudas) + ") de la cuota posible.");
      var capCuota = tasa ? capitalDesdeCuota(cuotaMax, tasa.tna, plazo) : 0;
      var Lmax = Math.min(capCuota, topeCapital);
      r.ratio = ratio; r.cuotaMax = cuotaMax; r.financiacion = f;
      r.prestamoMax = Lmax; r.prestamoMaxUVA = Lmax / uva;
      r.limitadoPorTope = capCuota > topeCapital;

      // propiedad máxima alcanzable
      var V1 = (ahorros + Lmax) / (1 + g), Vmax, limite;
      if (f * V1 >= Lmax) { Vmax = V1; limite = "ingresos"; }
      else { Vmax = ahorros / (1 + g - f); limite = "ahorros"; }
      if (Vmax > topeValor) { Vmax = topeValor; limite = "tope"; }
      if (r.limitadoPorTope && limite === "ingresos") limite = "tope";
      r.valorMax = Math.max(0, Vmax); r.limite = limite;
      r.prestamoParaValorMax = Math.max(0, Math.min(Lmax, f * Vmax, Vmax * (1 + g) - ahorros));
      r.cuotaParaValorMax = tasa ? cuotaDesdeCapital(r.prestamoParaValorMax, tasa.tna, plazo) : 0;

      // contra la propiedad buscada
      if (V) {
        var necesita = Math.max(0, V * (1 + g) - ahorros);
        var maxParaV = Math.min(Lmax, f * V);
        r.objetivo = { valor: V, prestamoNecesario: necesita, prestamoPosible: maxParaV };
        r.objetivo.llega = necesita <= maxParaV + 1 && V <= topeValor;
        r.objetivo.cuota = tasa ? cuotaDesdeCapital(Math.min(necesita, maxParaV), tasa.tna, plazo) : 0;
        var maxBanco = Math.min(f * V, topeCapital);
        // ahorro que falta con los ingresos actuales
        r.objetivo.faltaAhorro = Math.max(0, V * (1 + g) - maxParaV - ahorros);
        // ingreso que falta si el ahorro alcanza para el anticipo
        if (necesita <= maxBanco && tasa) {
          var cuotaNec = cuotaDesdeCapital(necesita, tasa.tna, plazo);
          var ingNec = (cuotaNec + deudas) / ratio;
          r.objetivo.faltaIngreso = Math.max(0, ingNec - ingresoFormal);
          r.objetivo.cuotaNecesaria = cuotaNec;
        } else {
          // necesita más del % financiable: con ingreso solo no alcanza, falta ahorro mínimo
          r.objetivo.faltaIngreso = null;
          r.objetivo.ahorroMinimo = V * (1 + g) - maxBanco;
          if (tasa) { var c2 = cuotaDesdeCapital(maxBanco, tasa.tna, plazo); r.objetivo.ingresoParaMaxBanco = Math.max(0, (c2 + deudas) / ratio); }
        }
        if (V > topeValor) r.objetivo.superaTope = true;
      }
      if (r.estado === "califica" && (p.atrasos === "actuales" || ingresoFormal <= 0)) r.estado = "con_observaciones";
      if (r.estado === "califica" && Lmax <= 0) r.estado = "con_observaciones";
      return r;
    });

    var orden = { califica: 0, con_observaciones: 1, consultar: 2, no_aplica: 3 };
    bancos.sort(function (a, b) {
      if (orden[a.estado] !== orden[b.estado]) return orden[a.estado] - orden[b.estado];
      if (V && a.objetivo && b.objetivo && a.objetivo.llega !== b.objetivo.llega) return a.objetivo.llega ? -1 : 1;
      if (V && a.objetivo && b.objetivo && a.objetivo.llega && b.objetivo.llega) return a.objetivo.cuota - b.objetivo.cuota;
      return (b.valorMax || 0) - (a.valorMax || 0);
    });
    var aplicables = bancos.filter(function (b) { return b.estado === "califica" || b.estado === "con_observaciones"; });
    var mejor = aplicables[0] || null;

    // veredicto
    var veredicto;
    if (!mejor || ingresoFormal <= 0) veredicto = "camino";
    else if (V) veredicto = aplicables.some(function (b) { return b.objetivo && b.objetivo.llega; }) ? (p.atrasos === "actuales" ? "camino" : "llega") : "camino";
    else veredicto = (mejor.valorMax > 0 && p.atrasos !== "actuales") ? "llega" : "camino";

    return {
      parametros: P, ingresoFormal: ingresoFormal, ingresoInformal: ingresoInformal, ingresoTotal: ingresoTotal,
      ahorros: ahorros, deudas: deudas, edadMayor: edadMayor, edadMenor: edadMenor,
      gastosAhorro: g, valorBuscado: V, bancos: bancos, aplicables: aplicables, mejor: mejor,
      veredicto: veredicto, alertas: alertas
    };
  }

  // Escenario UVA: cómo evoluciona la relación cuota/ingreso
  function escenarioUVA(cuotaInicial, ingreso, inflacion, salarios, anios) {
    var out = [];
    for (var t = 0; t <= anios; t++) {
      var cuota = cuotaInicial * Math.pow(1 + inflacion, t);
      var ing = ingreso * Math.pow(1 + salarios, t);
      out.push({ anio: t, cuota: cuota, ingreso: ing, ratio: ing > 0 ? cuota / ing : 0 });
    }
    return out;
  }

  // Estimación rápida (landing)
  function rapida(ingreso, ahorros, tna, anios, f, g) {
    var cuota = ingreso * 0.25, L = capitalDesdeCuota(cuota, tna, anios);
    var V1 = (ahorros + L) / (1 + g), V = f * V1 >= L ? V1 : ahorros / (1 + g - f);
    return { cuota: cuota, prestamo: Math.min(L, f * V), valor: V };
  }

  // ---- formato
  function fmtNum(n, dec) { return Number(n || 0).toLocaleString("es-AR", { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 }); }
  function fmtARS(n) { return "$ " + fmtNum(Math.round(n || 0)); }
  function fmtM(n) {
    n = n || 0;
    if (Math.abs(n) >= 1e6) return "$ " + fmtNum(n / 1e6, 1) + " M";
    return fmtARS(n);
  }
  function fmtUSD(n) { return "US$ " + fmtNum(Math.round(n || 0)); }
  function fmtPct(x, d) { return fmtNum(x * 100, d == null ? 1 : d) + "%"; }

  return { evaluar: evaluar, escenarioUVA: escenarioUVA, rapida: rapida, capitalDesdeCuota: capitalDesdeCuota, cuotaDesdeCapital: cuotaDesdeCapital,
           fmtNum: fmtNum, fmtARS: fmtARS, fmtM: fmtM, fmtUSD: fmtUSD, fmtPct: fmtPct };
});
