// Página avulsa: o navegador fala direto com o MODX, por Web MIDI. A tela é a mesma do programa.
"use strict";
const $ = s => document.querySelector(s);
const guarda = {ler: k => { try { return JSON.parse(localStorage.getItem("bk-" + k)); } catch { return null; } }, por: (k, v) => { try { localStorage.setItem("bk-" + k, JSON.stringify(v)); } catch {} }};
const registro = []; let modx = null;
function dialogo(t, p, sim, relatorio) {
  $("#d-t").textContent = t; $("#d-p").textContent = p; $("#d-sim").textContent = sim; $("#d-r").hidden = !relatorio; $("#d-r").value = relatorio || ""; $("#d-nao").textContent = relatorio ? "Fechar" : "Cancelar";
  const d = $("#d"); d.returnValue = ""; d.showModal();
  return new Promise(r => { $("#d-sim").onclick = () => d.close("sim"); $("#d-nao").onclick = () => d.close(""); d.onclose = () => r(d.returnValue === "sim"); });
}
const luz = (on, t) => { $("#luz").className = "luz" + (on ? " on" : ""); $("#luz").textContent = t; $("#conectar").hidden = on; };
async function conectar() {
  if (modx) return modx;
  if (!navigator.requestMIDIAccess) throw new Error("Este navegador não conversa com o teclado. Abra esta página no Google Chrome ou no Microsoft Edge do computador.");
  let a; try { a = await navigator.requestMIDIAccess({sysex: true}); } catch { throw new Error("O navegador não liberou o MIDI. Clique em Conectar de novo e escolha Permitir. Se não aparecer a pergunta, feche outros programas que usem o MODX, como o Buildkey, e recarregue a página."); }
  const acha = m => [...m.values()].filter(p => /modx|montage/i.test(p.name)).sort((x, y) => x.name.localeCompare(y.name, "en", {numeric: true}))[0];
  const e = acha(a.inputs), s = acha(a.outputs);
  if (!e || !s) throw new Error("Não achei o MODX. Confira se ele está ligado e com o cabo USB, e clique em Conectar.");
  try { await e.open(); await s.open(); } catch { throw new Error("O MODX está em uso por outro programa. Feche o Buildkey ou outro programa de música e tente de novo."); }
  const m = new BkModx.ModxWeb(e, s, t => registro.push(t)); registro.push(`Portas: entrada "${e.name}", saída "${s.name}"`);
  const n = await m.nome(); if (n === null) throw new Error("O teclado não respondeu. No MODX, confira se MIDI IN/OUT está em USB. Feche também outros programas que usem o MODX.");
  modx = m; luz(true, s.name); tela.msg(`Conectado. O teclado está com “${n}” aberta.`, "bom");
  a.onstatechange = ev => { if (modx && ev.port.state === "disconnected" && /modx|montage/i.test(ev.port.name)) { modx = tela.estado.enviado = null; luz(false, "Teclado desconectado"); } };
  return m;
}
const tela = criarMontador($("#montador"), {sons: SONS, modx: conectar, perguntar: dialogo, avisos: $("#avisos"), guardado: {montagem: guarda.ler("montagem"), conf: guarda.ler("conf")}, guardar: guarda.por});
$("#conectar").onclick = () => tela.usando(conectar);
$("#testar").onclick = () => { $("#ajuda").close(); tela.usando(async () => {
  await conectar();
  if (!await dialogo("Teste do teclado", "Leva até dois minutos. O Buildkey troca os sons abertos e anota o que o teclado aceita. Nada é salvo no MODX, mas o som que está aberto agora sai: se você mudou algo nele, salve antes com [STORE]. Não toque durante o teste.", "Começar")) return;
  registro.splice(1); tela.estado.enviado = null; let erro = "";
  try { const r = await BkModx.testarTeclado(modx, BkModx.CANDIDATAS, tela.passo); tela.estado.conf = r; guarda.por("conf", r); } catch (e) { erro = e.message; registro.push("Erro: " + erro); }
  const c = tela.estado.conf, pronto = !erro && c.porParte && (c.vazias || c.slots > 1);
  tela.msg(erro || (pronto ? "Teste concluído. Agora você já pode enviar uma montagem." : "Teste concluído, mas o teclado não aceitou a troca como eu esperava. Mande o resultado antes de enviar uma montagem."), pronto ? "bom" : "ruim");
  const txt = registro.join("\n");
  if (await dialogo("Resultado do teste", "Se algo não funcionou, copie este texto e envie em Issues, na página do projeto no GitHub. O endereço está na tela Sobre.", "Copiar", txt)) { try { await navigator.clipboard.writeText(txt); } catch { $("#d-r").select(); document.execCommand("copy"); } tela.msg("Texto copiado.", "bom"); }
}) };

// ---------- tema, janelas e avisos
const temaDe = t => { document.documentElement.dataset.tema = t; $("#tema").textContent = t === "dark" ? "Tema claro" : "Tema escuro"; };
temaDe(guarda.ler("tema") === "light" ? "light" : "dark");
$("#tema").onclick = () => { const t = document.documentElement.dataset.tema === "dark" ? "light" : "dark"; temaDe(t); guarda.por("tema", t); };
const abre = id => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); $(id).showModal(); };
$("#abrir-ajuda").onclick = () => abre("#ajuda"); $("#abrir-sobre").onclick = () => abre("#sobre");
document.querySelectorAll("[data-apoie]").forEach(b => b.onclick = () => abre("#apoio"));
document.querySelectorAll("[data-fechar]").forEach(b => b.onclick = () => b.closest("dialog").close());
document.querySelectorAll("[data-copia]").forEach(b => { const nome = b.textContent; b.onclick = async () => {
  try { await navigator.clipboard.writeText(b.dataset.copia); b.textContent = b.dataset.feito; } catch { b.textContent = "Não consegui copiar"; }
  setTimeout(() => b.textContent = nome, 2000);
}; });
if (!navigator.requestMIDIAccess) {
  $("#sem-midi").hidden = false; $("#conectar").disabled = $("#testar").disabled = true;
  $("#sem-midi").textContent = (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1) ? "No iPhone e no iPad, os navegadores não conversam com teclados MIDI. " : "Este navegador não conversa com teclados MIDI. ")
    + "Você pode montar aqui para conhecer, mas para enviar abra esta página no Google Chrome ou no Microsoft Edge do computador.";
}
