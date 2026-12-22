// Conversa com o MODX+ por USB. Escreve só na performance em edição (30h e 31h) e nunca salva nada.
"use strict";
const BkModx = (() => {
const espera = ms => new Promise(r => setTimeout(r, ms));
const PARTES = 16, TECLAS = 8, NOTAS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const notaNome = n => NOTAS[n % 12] + (Math.floor(n / 12) - 2);                     // na Yamaha, 60 = C3
const E_ = {nome: 0x00, liga: 0x16, kbd: 0x17, mudo: 0x18, baixo: 0x1E, alto: 0x1F, vol: 0x24, pan: 0x25};   // endereços 31 0p xx
const T_NOME = 20;
// Performances que devem ter várias Partes, para servir de base. A 447 aparece com 6 no manual.
const CANDIDATAS = [447, 30, 31, 29, 564, 573, 582, 591, 600, 609, 1496, 1505, 1514, 1523, 1532, 1541, 1550, 1559, 2025, 2034];

/** Conversa com o teclado. Quem herda diz como levar um lote de pedidos:
 *  {ler: [a, m, b], limite, pare}, {gravar: [a, m, b], valor} ou {som: [canal, msb, número]}. Volta um valor por pedido. */
class Modx {
  constructor(registro = () => {}) { this.log = registro; }
  async abrir() {}
  async fechar() {}
  async ler(end, limite = 350) { return (await this.lote([{ler: end, limite}]))[0]; }
  async gravar(end, valor) { await this.lote([{gravar: end, valor}]); }
  async texto(a, b) {
    const r = await this.lote(Array.from({length: T_NOME}, (_, i) => ({ler: [a, b, i], limite: 350, pare: true})));
    return r[0] === null ? null : r.map(c => c >= 32 ? String.fromCharCode(c) : " ").join("").trim();
  }
  nome() { return this.texto(0x30, 0x40); }
  nomeParte(p) { return this.texto(0x31, p); }
  modo() { return this.ler([0, 0, 0x30]); }
  /** Quais dos 16 slots já têm uma Parte. Uma Parte vazia não responde. */
  async ocupadas() { return (await this.lote(Array.from({length: PARTES}, (_, p) => ({ler: [0x31, p, E_.liga], limite: 200})))).map(v => v !== null); }
  async tipo(p) {                                      // só um dos três blocos responde, conforme o tipo da Parte
    if (await this.ler([0x48, p, 0x4F], 200) !== null) return "FM-X";
    if (await this.ler([0x41, p, 0], 200) !== null) return "AWM2";
    return await this.ler([0x50 + p, 0x24, 0], 200) !== null ? "DRUM" : "";
  }
  /** Performance inteira: MSB 64. */
  async performance(num) { await this.lote([{som: [0, 64, num]}]); await espera(900); return this.nome(); }
  /** Só o som de uma Parte: MSB 63 no canal dela. Traz a Parte 1 da performance escolhida. */
  async somNaParte(p, num) {
    await this.lote([{som: [p, 63, num]}]); await espera(500);
    let antes = null;
    for (let i = 0; i < 8; i++) { const n = await this.nomeParte(p); if (n === antes && (n !== null || i > 1)) return n; antes = n; await espera(120); }
    return antes;
  }
}

/** O navegador fala direto com o MODX (Web MIDI). */
class ModxWeb extends Modx {
  constructor(entrada, saida, registro) {
    super(registro); this.saida = saida; this.pedidos = new Map();
    entrada.onmidimessage = ev => {
      const m = ev.data;
      if (m.length !== 11 || m[0] !== 0xF0 || m[1] !== 0x43 || m[2] >> 4 !== 1 || m[3] !== 0x7F || m[4] !== 0x1C || m[5] !== 7) return;
      const ch = `${m[6]},${m[7]},${m[8]}`, f = this.pedidos.get(ch);
      if (f) { this.pedidos.delete(ch); f(m[9]); }
    };
  }
  _ler(end, limite) {
    return new Promise(ok => {
      const ch = end.join(","), t = setTimeout(() => { this.pedidos.delete(ch); ok(null); }, limite);
      this.pedidos.set(ch, d => { clearTimeout(t); ok(d); });
      this.saida.send([0xF0, 0x43, 0x30, 0x7F, 0x1C, 7, ...end, 0xF7]);
    });
  }
  async lote(pedidos) {
    const r = pedidos.map(() => null);
    for (const [i, p] of pedidos.entries()) {
      if (p.ler) { r[i] = await this._ler(p.ler, p.limite || 350); if (r[i] === null && p.pare) break; }
      else if (p.gravar) {
        if (p.gravar[0] !== 0x30 && p.gravar[0] !== 0x31) throw new Error("Endereço fora da performance em edição.");
        this.saida.send([0xF0, 0x43, 0x10, 0x7F, 0x1C, 7, ...p.gravar, p.valor, 0xF7]); await espera(5);
      } else { const [c, msb, num] = p.som; this.saida.send([0xB0 | c, 0, msb]); this.saida.send([0xB0 | c, 32, (num - 1) >> 7]); this.saida.send([0xC0 | c, (num - 1) & 127]); }
    }
    return r;
  }
}

/** Dentro do programa: o Python fala com o MODX. api(nome, dados) é a função da tela. */
class ModxPrograma extends Modx {
  constructor(api, registro) { super(registro); this.api = api; }
  abrir() { return this.api("montador_abrir"); }
  fechar() { return this.api("montador_fechar"); }
  async lote(pedidos) { return (await this.api("montador_lote", {pedidos})).r; }
}

/** Garante uma Parte para cada slot usado. Descobre sozinho o que falta saber do teclado e guarda em conf. */
async function preparar(m, usados, conf, candidatas, passo) {
  let ocup = await m.ocupadas();
  const falta = () => usados.filter(s => !ocup[s.p]);
  if (falta().length && conf.vazias !== false) {
    for (const s of falta()) {
      passo(0, "Criando as Partes");
      const n = await m.somNaParte(s.p, s.num); m.log(`Som ${s.num} na Parte ${s.p + 1}, vazia: ${n === null ? "não entrou" : `"${n}"`}`);
      conf.vazias = n !== null; if (n === null) break;
    }
    ocup = await m.ocupadas();
  }
  if (!falta().length) return ocup;
  const precisa = usados[usados.length - 1].p + 1;
  if (conf.base && conf.slots >= precisa) { passo(0, "Abrindo a base do teclado"); await m.performance(conf.base); }
  else for (const [i, num] of candidatas.entries()) {
    passo(i / candidatas.length, "Procurando uma performance com Partes suficientes");
    if (await acharBase(m, num, conf) >= precisa) break;
  }
  ocup = await m.ocupadas();
  if (falta().length) throw new Error(conf.slots > 1 ? `Só consegui abrir ${conf.slots} Partes neste teclado. Use os Slots 1 a ${conf.slots}.` : "Não consegui abrir Partes suficientes no teclado. Abra uma performance de fábrica com várias Partes e tente de novo.");
  return ocup;
}
async function acharBase(m, num, conf) {
  const n = await m.performance(num), o = await m.ocupadas(), seguidas = o.includes(false) ? o.indexOf(false) : PARTES;
  m.log(`Base ${num} "${n}": ${seguidas} Partes`);
  if (seguidas > (conf.slots || 0)) { conf.base = num; conf.slots = seguidas; }
  return seguidas;
}

/** Leva a montagem ao teclado. espacos: 16 itens, null ou {num, nome, vol, mudo, baixo, alto}. */
async function enviarMontagem(m, nome, espacos, conf, candidatas, passo = () => {}) {
  const usados = espacos.map((s, p) => s && {...s, p}).filter(Boolean);
  if (!usados.length) throw new Error("Coloque pelo menos um timbre em um dos slots.");
  const modo = await m.modo();
  if (modo === null) throw new Error("O teclado não respondeu. Confira o cabo USB e, no MODX, se MIDI IN/OUT está em USB.");
  if (modo !== 0) throw new Error("Para montar por Partes, o MIDI I/O Mode do teclado precisa estar em Multi: [UTILITY] > [Settings] > [Advanced].");
  const ocup = await preparar(m, usados, conf, candidatas, passo);
  const feitos = [], total = usados.length + 1;
  for (const [i, s] of usados.entries()) {
    passo(i / total, `Parte ${s.p + 1}: ${s.nome}`);
    const antes = await m.nomeParte(s.p), veio = await m.somNaParte(s.p, s.num);
    m.log(`Parte ${s.p + 1}: pedi ${s.num} ${s.nome}; antes "${antes}", depois "${veio}"`);
    if (veio === null) throw new Error(`O teclado não aceitou um som na Parte ${s.p + 1}, que estava vazia.`);
    const por = [[E_.liga, 1], ...(s.p < TECLAS ? [[E_.kbd, 1]] : []), [E_.mudo, s.mudo ? 1 : 0], [E_.baixo, s.baixo], [E_.alto, s.alto]];
    if (s.vol !== null) por.push([E_.vol, s.vol]);
    await m.lote(por.map(([e, v]) => ({gravar: [0x31, s.p, e], valor: v})));
    const lido = await m.lote(por.map(([e]) => ({ler: [0x31, s.p, e]}))), ruins = por.filter(([, v], k) => lido[k] !== v).map(([e]) => e.toString(16));
    if (ruins.length) m.log(`Parte ${s.p + 1}: não confirmou ${ruins.join(", ")}`);
    const vol = await m.ler([0x31, s.p, E_.vol]);
    feitos.push({p: s.p, parte: veio, vol: vol ?? 100, tipo: await m.tipo(s.p), ruins: ruins.length});
  }
  passo(usados.length / total, "Desligando as Partes que sobraram");
  for (let p = 0; p < PARTES; p++) if (ocup[p] && !espacos[p]) { await m.gravar([0x31, p, E_.liga], 0); if (p < TECLAS) await m.gravar([0x31, p, E_.kbd], 0); }
  const n = (nome.normalize("NFKD").replace(/[^\x20-\x7E]/g, "").trim() || "Buildkey").slice(0, T_NOME);
  await m.lote([...n.padEnd(T_NOME)].map((c, i) => ({gravar: [0x30, 0x40, i], valor: c.charCodeAt(0)})));
  const lido = await m.nome();
  m.log(`Nome da performance: "${lido}"`); passo(1, "Pronto");
  return {feitos, nome: lido};
}

/** Descobre como o MODX real se comporta. Só troca o som aberto; não salva nada. */
async function testarTeclado(m, candidatas, passo = () => {}) {
  const r = {base: null, slots: 0, vazias: false, porParte: false}, log = m.log;
  const modo = await m.modo();
  log(`Modo MIDI: ${modo} (0 = Multi); bank select ${await m.ler([0, 0, 0x14])}; program change ${await m.ler([0, 0, 0x15])}`);
  if (modo === null) throw new Error("O teclado não respondeu. Confira o cabo USB e, no MODX, se MIDI IN/OUT está em USB.");
  if (modo !== 0) throw new Error("O MIDI I/O Mode do teclado precisa estar em Multi: [UTILITY] > [Settings] > [Advanced].");
  const estado = async quando => { const l = []; for (let p = 0; p < PARTES; p++) { const n = await m.nomeParte(p); l.push(n === null ? "vazia" : `${n} [${await m.tipo(p)}]`); } log(`${quando}: ${l.map((x, i) => `${i + 1}=${x}`).join(" | ")}`); return l; };
  log(`Aberta no início: "${await m.nome()}"`); await estado("Partes no início");
  passo(.08, "Trocando o som de uma Parte");
  log(`Abri 447: "${await m.performance(447)}"`);
  const a = await estado("Partes da 447");
  for (const [p, num, oque] of [[1, 113, "FM"], [2, 376, "metais"], [3, 1, "piano de várias Partes"], [4, 2135, "bateria"]]) { passo(.1 + p * .07, `Parte ${p + 1}: ${oque}`); log(`Som ${num} (${oque}) na Parte ${p + 1}: "${await m.somNaParte(p, num)}"`); }
  const b = await estado("Partes depois das trocas");
  r.porParte = [1, 2, 3, 4].some(p => a[p] !== b[p]); log(`Trocar só uma Parte funciona: ${r.porParte ? "sim" : "não"}. As outras ficaram iguais: ${a[0] === b[0] && a[5] === b[5] ? "sim" : "não"}`);
  const v = b.indexOf("vazia");
  if (v >= 0) { passo(.45, `Espaço ${v + 1}, que está vazio`); const n = await m.somNaParte(v, 843); r.vazias = n !== null; log(`Som 843 na Parte ${v + 1}, vazia: ${n === null ? "não entrou" : `"${n}"`}`); }
  if (!r.vazias) for (const [i, num] of candidatas.entries()) {
    passo(.5 + .5 * i / candidatas.length, "Procurando uma base com mais Partes");
    await acharBase(m, num, r);
    if (r.slots >= TECLAS) break;
  }
  passo(1, "Teste concluído"); log(`Resultado: ${JSON.stringify(r)}`);
  return r;
}
return {PARTES, TECLAS, ENDERECO: E_, CANDIDATAS, ModxWeb, ModxPrograma, enviarMontagem, testarTeclado, notaNome};
})();
if (typeof module !== "undefined") module.exports = BkModx;
