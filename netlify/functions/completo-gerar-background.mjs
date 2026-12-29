// Segundo plano de Marca: a Inteligência Artificial escreve o Diagnóstico Completo.
import { avaliacoes } from "../autoavaliacao/armazenamento.mjs";
import { escreverCompleto } from "../completo/ia.mjs";
import { carregarPrints, lerGoogle, lerSite } from "../conta/vitrine.mjs";
import { contas } from "../conta/base.mjs";
import { emailRelatorioPronto, enviarEmail, registrar } from "../conta/email.mjs";

export default async (req) => {
  const { id, token } = await req.json().catch(() => ({}));
  if (!id || !token) return;
  const store = avaliacoes();
  const reg = await store.get(String(id), { type: "json" });
  if (!reg || reg.token !== token || reg.status !== "gerando") return;
  try {
    const ev = reg.dados?.evidencias || {};
    const site = ev.site ? await lerSite(ev.site) : null;
    const imagens = reg.dono && ev.prints?.length ? await carregarPrints(reg.dono, ev.prints) : [];
    const google = ev.google ? await lerGoogle(ev.google) : null;
    if (google) console.log("Google lido", google.erro || (google.nome + " · " + google.total + " avaliações"));
    if (site) console.log("Site lido", ev.site, site.erro || (site.texto.length + " caracteres"));
    const texto = await escreverCompleto(reg.dados, reg.classe, { site, imagens, google });
    await store.setJSON(String(id), { ...reg, status: "pronto", token: null, resultado: { ...texto, fonte: "ia" }, geradoEm: new Date().toISOString() });
  } catch (erro) {
    console.error("Falha no diagnóstico completo", id, erro);
    await store.setJSON(String(id), { ...reg, status: "pronto", token: null, erro: String(erro) });
  }
  await avisarPronto(reg).catch((e) => console.error("[e-mail] relatório pronto", String(e)));
};

async function avisarPronto(reg) {
  if (!reg.dono) return;
  const conta = await contas().get(reg.dono, { type: "json" });
  if (!conta?.email) return;
  const m = emailRelatorioPronto({ nome: conta.nome, empresa: reg.dados?.completo?.empresa || reg.dados?.empresa || "" });
  const r = await enviarEmail({ para: conta.email, assunto: m.assunto, html: m.html, texto: m.texto, tipo: "relatorio" });
  const atual = (await contas().get(reg.dono, { type: "json" })) || conta;
  registrar(atual, "relatorio", r);
  await contas().setJSON(reg.dono, atual);
}
