// Diagnóstico Completo de Marca: dados da conta, situação do acesso e lista de diagnósticos.
import { avaliacoes } from "../autoavaliacao/armazenamento.mjs";
import { LIMITE_DIAGNOSTICOS, contaDaSessao, contas, json, publica, situacao } from "../conta/base.mjs";
import { googleAtivo } from "../conta/vitrine.mjs";

export default async (req) => {
  const s = await contaDaSessao(req);
  if (s.erro) return json({ erro: s.erro }, s.status);
  const store = avaliacoes(), relatorios = [];
  for (const id of (s.conta.relatorios || []).slice().reverse()) {
    const r = await store.get("completo-" + id, { type: "json" });
    if (r) relatorios.push({ id, criadoEm: r.criadoEm, status: r.status, empresa: r.dados?.completo?.empresa || "", pilares: { 1: r.classe.pilares[1], 2: r.classe.pilares[2] } });
  }
  const sit = situacao(s.conta);
  return json({
    ...publica(s.conta), relatorios,
    restantes: sit === "liberado" ? Math.max(0, LIMITE_DIAGNOSTICOS() - (s.conta.relatorios || []).length) : 0,
    checkout: Netlify.env.get("DIAGNOSTICO_CHECKOUT") || "",
    google: googleAtivo(),
    temRascunho: !!(await contas().get("r-" + s.chave, { type: "json" })),
  });
};

export const config = { path: "/api/conta/eu" };
