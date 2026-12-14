// Segundo plano de Marca: a Inteligência Artificial escreve o Diagnóstico Completo.
import { avaliacoes } from "../autoavaliacao/armazenamento.mjs";
import { escreverCompleto } from "../completo/ia.mjs";
import { carregarPrints, lerGoogle, lerSite } from "../conta/vitrine.mjs";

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
};
