// Diagnóstico Completo de Marca: devolve um diagnóstico do próprio cliente (ou para a Kelly, no painel dela).
import { avaliacoes } from "../autoavaliacao/armazenamento.mjs";
import { contaDaSessao, json } from "../conta/base.mjs";
import { adminAutorizado } from "../ferramenta/base.mjs";

export default async (req) => {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/.test(id)) return json({ erro: "Identificador inválido." }, 400);
  const r = await avaliacoes().get("completo-" + id, { type: "json" });
  if (!r) return json({ erro: "Diagnóstico não encontrado." }, 404);
  if (!adminAutorizado(req)) {
    const s = await contaDaSessao(req);
    if (s.erro) return json({ erro: s.erro }, s.status);
    if (r.dono !== s.chave) return json({ erro: "Diagnóstico não encontrado." }, 404);
  }
  return json({ id, status: r.status, criadoEm: r.criadoEm, dados: r.dados, classe: r.classe, resultado: r.resultado });
};

export const config = { path: "/api/conta/relatorio" };
