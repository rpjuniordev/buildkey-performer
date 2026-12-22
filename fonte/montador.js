// Tela "Montar performance". A mesma no programa e na página avulsa: quem usa diz como falar com o teclado e onde guardar.
"use strict";
/** o = {sons, modx(): Promise<Modx>, perguntar(titulo, texto, botao), guardado: {montagem, conf}, guardar(chave, valor), aprovar?(sons): Promise<bool>, avisos: onde mostrar os avisos (se faltar, no topo do montador)} */
function criarMontador(raiz, o) {
  const {PARTES, TECLAS, ENDERECO: END, CANDIDATAS, notaNome, enviarMontagem} = BkModx;
  raiz.innerHTML = `<div class="mt-avisos" data-m="avisos"><p class="mt-nota"></p><div class="mt-msg" data-m="msg" role="status"><div class="mt-barra" hidden><b></b></div><span></span></div></div>
    <div class="mt-topo"><input data-m="nome" maxlength="20" value="Minha performance" aria-label="Nome da performance"><div class="mt-paginas" role="group" aria-label="Página de slots"><button data-m="pag0">Slots 1 a 8</button><button data-m="pag1">Slots 9 a 16</button></div><button class="linha" data-m="limpar">Limpar</button>${o.aprovar ? `<button class="linha" data-m="gostei" title="Guardar esta montagem como parecida com o som que você queria">Ficou parecido</button>` : ""}<button class="roxo" data-m="enviar">Enviar para o teclado</button></div>
    <div class="mt-slots" data-m="slots"></div>
    <section class="mt-bib"><div class="mt-busca"><h2>Timbres de fábrica</h2><input data-m="texto" type="search" placeholder="Buscar por nome ou número" aria-label="Buscar timbre"><select data-m="cat" aria-label="Categoria"></select><span data-m="quantos"></span></div><div class="mt-sons" data-m="sons"></div></section>`;
  const q = n => raiz.querySelector(`[data-m=${n}]`), esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  const avisos = q("avisos"), M = avisos.querySelector(".mt-msg"), nota = avisos.querySelector(".mt-nota"); o.avisos?.append(avisos);
  const porNum = new Map(o.sons.map(s => [s[0], s])), g = o.guardado || {};
  const V = {slots: Array(PARTES).fill(null), pag: 0, alvo: null, conf: g.conf || {}, enviado: null, ocupado: false};
  const S = q("slots"), BOTOES = ["enviar", "limpar"];
  const nota7 = (v, padrao) => Number.isInteger(v) && v >= 0 && v <= 127 ? v : padrao;
  if (g.montagem && Array.isArray(g.montagem.slots)) {
    V.slots = V.slots.map((_, i) => { const s = g.montagem.slots[i]; return s && porNum.has(s.num) ? {num: s.num, nome: porNum.get(s.num)[1], vol: nota7(s.vol, null), mudo: !!s.mudo, baixo: nota7(s.baixo, 0), alto: nota7(s.alto, 127), tipo: ""} : null; });
    q("nome").value = g.montagem.nome || "";
  }
  let tGuarda;
  const guardar = () => { clearTimeout(tGuarda); tGuarda = setTimeout(() => o.guardar("montagem", {nome: q("nome").value, slots: V.slots}), 300); };
  const mudou = (estrutura = true) => { if (estrutura) V.enviado = null; guardar(); };
  function msg(t, tipo = "", parte = null) { M.className = "mt-msg " + tipo; M.querySelector("span").textContent = t; M.querySelector(".mt-barra").hidden = parte === null; M.querySelector("b").style.width = (parte || 0) * 100 + "%"; }
  const passo = (f, t) => msg(t, "", f);

  // ---------- slots
  const opcoes = v => Array.from({length: 128}, (_, n) => `<option value="${n}"${n === v ? " selected" : ""}>${notaNome(n)}</option>`).join("");
  function desenhar() {
    const ini = V.pag * 8;
    S.innerHTML = V.slots.slice(ini, ini + 8).map((s, k) => {
      const i = ini + k, cl = `mt-slot${s ? " mt-cheio" : ""}${V.alvo === i ? " escolhido" : ""}`;
      if (!s) return `<div class="${cl}" data-i="${i}"><b>Slot ${i + 1}</b><button class="mt-mais" data-f="alvo" aria-label="Escolher o Slot ${i + 1}"><i>+</i>${V.alvo === i ? "Escolha um timbre" : "Arraste um timbre"}</button></div>`;
      const t = porNum.get(s.num);
      return `<div class="${cl}" data-i="${i}" draggable="true"><b>Slot ${i + 1}${s.tipo ? `<span class="mt-tipo">${esc(s.tipo)}</span>` : ""}</b><button class="mt-tira" data-f="tirar" aria-label="Tirar do Slot ${i + 1}">×</button><h3 title="${esc(t[1])}">${esc(t[1])}</h3><small>${t[0]} · ${esc(t[2])}</small>
        <div class="mt-faixa"><select data-f="baixo" aria-label="Nota mais grave">${opcoes(s.baixo)}</select><select data-f="alto" aria-label="Nota mais aguda">${opcoes(s.alto)}</select></div>
        <div class="mt-mesa"><input type="range" min="0" max="127" value="${s.vol ?? 100}" data-f="vol" aria-label="Volume do Slot ${i + 1}"><div class="mt-lado"><small>Volume</small><output>${s.vol ?? "Auto"}</output><button class="mt-mudo${s.mudo ? " on" : ""}" data-f="mudo" aria-pressed="${s.mudo}">Mudo</button></div></div></div>`;
    }).join("");
    q("pag0").classList.toggle("on", !V.pag); q("pag1").classList.toggle("on", !!V.pag);
    const n = V.slots.slice(0, TECLAS).filter(Boolean).length, alem = V.slots.slice(TECLAS).filter(Boolean).length;
    q("pag1").textContent = "Slots 9 a 16" + (alem ? ` (${alem})` : ""); nota.classList.toggle("alerta", !V.pag && n > 4);
    nota.textContent = V.pag ? "Os Slots 9 a 16 não tocam junto com os outros nas teclas. Eles tocam por MIDI, cada um no canal do seu número, ou pelo sequenciador."
      : n > 4 ? `São ${n} sons tocando juntos. Acima de 4, acordes grandes com pedal podem cortar notas por causa da polifonia.`
      : "Volume em Auto é o original do timbre. As duas notas são a região em que ele toca.";
  }
  const novo = num => ({num, nome: porNum.get(num)[1], vol: null, mudo: false, baixo: 0, alto: 127, tipo: ""});
  function colocar(num, i) { V.slots[i] = novo(num); V.alvo = null; mudou(); desenhar(); msg(`${porNum.get(num)[1]} está no Slot ${i + 1}.`); }
  const slotDe = e => { const d = e.target.closest?.(".mt-slot"); return d ? +d.dataset.i : null; };
  S.onclick = e => {
    const i = slotDe(e), f = e.target.closest("[data-f]")?.dataset.f, s = V.slots[i]; if (V.ocupado) return;
    if (f === "alvo") { V.alvo = V.alvo === i ? null : i; desenhar(); q("texto").focus(); }
    if (f === "tirar") { V.slots[i] = null; mudou(); desenhar(); }
    if (f === "mudo") { s.mudo = !s.mudo; mudou(false); desenhar(); aoVivo(i, END.mudo, s.mudo ? 1 : 0); }
  };
  S.oninput = e => { if (e.target.dataset.f !== "vol") return; const i = slotDe(e), s = V.slots[i]; s.vol = +e.target.value; e.target.closest(".mt-slot").querySelector("output").textContent = s.vol; mudou(false); aoVivo(i, END.vol, s.vol); };
  S.onchange = e => {
    const f = e.target.dataset.f; if (f !== "baixo" && f !== "alto") return;
    const i = slotDe(e), s = V.slots[i]; s[f] = +e.target.value;
    if (s.baixo > s.alto) s[f === "baixo" ? "alto" : "baixo"] = s[f];
    mudou(false); desenhar(); aoVivo(i, END.baixo, s.baixo); aoVivo(i, END.alto, s.alto);
  };

  // ---------- arrastar
  let arrasto = null;
  raiz.addEventListener("dragstart", e => {
    if (V.ocupado || e.target.closest?.("input,select")) return e.preventDefault();
    const som = e.target.closest?.(".mt-som"), i = slotDe(e);
    arrasto = som ? {num: +som.dataset.n} : i !== null && V.slots[i] ? {de: i} : null;
    if (arrasto) { e.dataTransfer.setData("text/plain", som ? som.dataset.n : "slot"); e.dataTransfer.effectAllowed = "copyMove"; }
  });
  S.addEventListener("mousedown", e => { const d = e.target.closest(".mt-slot.mt-cheio"); if (d) d.draggable = !e.target.closest("input,select"); });   // o volume não pode arrastar o slot
  const marcar = i => S.querySelectorAll(".mt-slot").forEach(d => d.classList.toggle("sobre", +d.dataset.i === i));
  S.ondragover = e => { if (arrasto && slotDe(e) !== null) { e.preventDefault(); e.stopPropagation(); marcar(slotDe(e)); } };
  S.ondragleave = e => { if (!S.contains(e.relatedTarget)) marcar(-1); };
  S.ondrop = e => {
    const i = slotDe(e); if (!arrasto || i === null) return; e.preventDefault(); e.stopPropagation();
    if (arrasto.num) colocar(arrasto.num, i); else if (arrasto.de !== i) { [V.slots[i], V.slots[arrasto.de]] = [V.slots[arrasto.de], V.slots[i]]; mudou(); desenhar(); }
  };
  raiz.addEventListener("dragend", () => { arrasto = null; marcar(-1); });
  for (const p of [0, 1]) { const b = q("pag" + p), ir = () => { if (V.pag !== p) { V.pag = p; V.alvo = null; desenhar(); } }; b.onclick = ir; b.ondragenter = () => arrasto && ir(); }

  // ---------- lista de timbres
  const LIMITE = 240, limpo = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  q("cat").innerHTML = `<option value="">Todas as categorias</option>` + [...new Set(o.sons.map(s => s[2]))].sort().map(c => `<option>${esc(c)}</option>`).join("");
  function listar() {
    const t = limpo(q("texto").value).split(/\s+/).filter(Boolean), c = q("cat").value;
    const r = o.sons.filter(s => (!c || s[2] === c) && t.every(p => /^\d+$/.test(p) ? String(s[0]) === p || s[1].includes(p) : limpo(`${s[1]} ${s[2]} ${s[3]}`).includes(p)));
    q("sons").innerHTML = r.slice(0, LIMITE).map(s => `<button class="mt-som" draggable="true" data-n="${s[0]}" title="${esc(s[1])}"><i>${s[0]}</i><b>${esc(s[1])}</b><small>${esc(s[2])} · ${esc(s[3])}</small></button>`).join("") || "<p>Nenhum timbre com esse nome.</p>";
    q("sons").scrollTop = 0; q("quantos").textContent = r.length > LIMITE ? `${LIMITE} de ${r.length}` : `${r.length}`;
  }
  q("texto").oninput = q("cat").onchange = listar;
  q("sons").onclick = e => {
    const b = e.target.closest(".mt-som"); if (!b || V.ocupado) return;
    const ini = V.pag * 8, i = V.alvo ?? V.slots.findIndex((s, k) => !s && k >= ini && k < ini + 8);
    if (i < 0) return msg("Os 8 slots desta página estão cheios. Tire um deles ou arraste por cima para trocar.", "ruim");
    colocar(+b.dataset.n, i);
  };
  q("nome").oninput = guardar;
  q("limpar").onclick = async () => { if (V.slots.some(Boolean) && await o.perguntar("Limpar os slots?", "Os 16 slots ficam vazios. O teclado não muda.", "Limpar")) { V.slots.fill(null); mudou(); desenhar(); msg(""); } };

  if (o.aprovar) q("gostei").onclick = async () => {
    const l = V.slots.slice(0, TECLAS).filter(s => s && !s.mudo); if (!l.length) return msg("Coloque nos Slots 1 a 8 os sons que ficaram parecidos.", "ruim");
    if (await o.aprovar(l.map(({num, vol, baixo, alto}) => ({num, vol, baixo, alto})))) msg("Guardado. Esta montagem aparece primeiro no próximo timbre do mesmo tipo.", "bom");
  };

  // ---------- teclado
  /** Uma tarefa por vez com o teclado aberto. */
  async function com(f) { const m = await o.modx(); await m.abrir(); try { return await f(m); } finally { await m.fechar(); } }
  async function usando(f) {
    if (V.ocupado || mandando) return; V.ocupado = true; for (const b of BOTOES) q(b).disabled = true;
    try { return await f(); } catch (e) { msg(e.message, "ruim"); }
    finally { V.ocupado = false; for (const b of BOTOES) q(b).disabled = false; }
  }
  const TROCOU = " Os timbres que estavam nos slots também saem.";
  /** extra: o que mais a pessoa precisa saber antes de confirmar. Devolve se enviou. */
  async function enviar(extra = "") {
    if (!V.slots.some(Boolean)) throw new Error("Coloque pelo menos um timbre em um dos slots.");
    msg("Procurando o teclado…");
    const aberta = await com(m => m.nome()); if (aberta === null) throw new Error("O teclado não respondeu. Confira o cabo USB e, no MODX, se MIDI IN/OUT está em USB.");
    msg("");
    if (!await o.perguntar("Enviar para o teclado?", `A montagem entra no lugar do som que está aberto, “${aberta}”. Se você mudou algo nele e quer guardar, salve antes com [STORE]. O que já está salvo no teclado não muda.${extra}`, "Enviar")) return false;
    V.enviado = null;
    const r = await com(m => enviarMontagem(m, q("nome").value, V.slots, V.conf, CANDIDATAS, passo)).finally(() => o.guardar("conf", V.conf));
    for (const f of r.feitos) { const s = V.slots[f.p]; s.vol = f.vol; s.tipo = f.tipo; }
    mudou(); V.enviado = r.nome; desenhar(); o.enviou?.();
    const dif = r.feitos.filter(f => f.ruins).map(f => f.p + 1);
    if (dif.length) msg(`Enviei, mas o teclado não confirmou todos os ajustes do Slot ${dif.join(", ")}. Confira na tela do MODX.`, "ruim");
    else msg(`Pronto: “${r.nome}” está aberta no teclado. Agora toque. Volume, mudo e região mudam na hora. Para guardar, use [STORE] no MODX.`, "bom");
    return true;
  }
  q("enviar").onclick = () => usando(() => enviar());
  /** Depois do envio, volume, mudo e região mudam na hora. Só mexe se a montagem ainda estiver aberta. */
  const fila = new Map(); let mandando = false;
  async function aoVivo(i, end, v) {
    if (!V.enviado || V.ocupado) return;
    fila.set(`${i},${end}`, [i, end, v]); if (mandando) return; mandando = true;
    try {
      await com(async m => {
        if (await m.nome() !== V.enviado) { V.enviado = null; return msg("O teclado está com outro som aberto, então não mexi nele. Envie de novo para continuar.", "ruim"); }
        while (fila.size) { const [k, [p, e, x]] = fila.entries().next().value; fila.delete(k); await m.gravar([0x31, p, e], x); }
      });
    } catch (e) { msg(e.message, "ruim"); }
    finally { fila.clear(); mandando = false; }
  }
  /** sons: números, ou {num, vol, baixo, alto}. Põe estes timbres nos primeiros slots e já envia, com uma confirmação só. Se não enviar, o que havia nos slots volta. */
  const somar = (sons, nome) => usando(async () => {
    const antes = {slots: V.slots, nome: q("nome").value, enviado: V.enviado}, tinha = antes.slots.some(Boolean);
    V.slots = V.slots.map((_, i) => { const s = sons[i], n = s?.num ?? s; return porNum.has(n) ? {...novo(n), ...(s.num ? {vol: s.vol, baixo: s.baixo, alto: s.alto} : {})} : null; }); if (nome) q("nome").value = nome.slice(0, 20);
    V.pag = 0; V.alvo = null; V.enviado = null; desenhar();
    let foi = false;
    try { foi = await enviar(tinha ? TROCOU : ""); }
    finally {
      if (!foi && tinha) { V.slots = antes.slots; q("nome").value = antes.nome; V.enviado = antes.enviado; desenhar(); }
      guardar();
    }
    if (!foi) msg(tinha ? "Não enviei. Os slots voltaram ao que eram." : "Não enviei. Os sons ficaram nos slots.");
  });
  desenhar(); listar();
  return {estado: V, msg, passo, usando, com, somar};
}
