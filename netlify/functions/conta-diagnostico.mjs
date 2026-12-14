// Diagnóstico Completo de Marca: recebe as respostas (as 11 do teste ficam guardadas na conta) e dispara a Inteligência Artificial.
import { classificarCompleto, completoDeReserva, validarCompleto } from "../../valorpercebido/regras.mjs";
import { avaliacoes } from "../autoavaliacao/armazenamento.mjs";
import { LIMITE_DIAGNOSTICOS, contaDaSessao, contas, json, situacao } from "../conta/base.mjs";
import { MAX_PRINTS, googleValido, siteValido } from "../conta/vitrine.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  const s = await contaDaSessao(req);
  if (s.erro) return json({ erro: s.erro }, s.status);
  if (situacao(s.conta) !== "liberado") return json({ erro: "Seu acesso ao Diagnóstico Completo não está liberado." }, 403);
  if ((s.conta.relatorios || []).length >= LIMITE_DIAGNOSTICOS()) return json({ erro: "Você já usou todos os diagnósticos do seu acesso. Seus relatórios continuam disponíveis." }, 403);
  const b = await req.json().catch(() => ({}));
  const teste = b.teste || s.conta.teste?.dados;
  if (!teste) return json({ erro: "Faltam as respostas do teste." }, 400);
  const v = validarCompleto({ ...teste, completo: b.completo });
  if (!v.ok) return json({ erro: v.erro }, 400);
  const cc = classificarCompleto(v.dados.respostas, v.dados.completo.respostas);
  // Vitrine da marca (opcional): site e prints das redes e das avaliações.
  const ev = b.evidencias || {};
  const evidencias = {
    site: siteValido(ev.site) || "",
    google: googleValido(ev.google) || "",
    prints: (Array.isArray(ev.prints) ? ev.prints : []).filter((p) => p && String(p.id || "").startsWith(s.chave + "-")).slice(0, MAX_PRINTS).map((p) => ({ id: String(p.id), tipo: String(p.tipo || "outro") })),
  };
  v.dados.evidencias = evidencias;
  const uuid = crypto.randomUUID(), token = crypto.randomUUID();
  await avaliacoes().setJSON("completo-" + uuid, { status: "gerando", token, dono: s.chave, dados: v.dados, classe: cc, resultado: { ...completoDeReserva(cc), fonte: "regras" }, criadoEm: new Date().toISOString() });
  s.conta.relatorios = [...(s.conta.relatorios || []), uuid];
  if (b.teste) s.conta.teste = { dados: { segmento: v.dados.segmento, clientes: v.dados.clientes, compra: v.dados.compra, respostas: v.dados.respostas, dificuldades: v.dados.dificuldades }, em: new Date().toISOString() };
  await contas().setJSON(s.chave, s.conta);
  await contas().delete("r-" + s.chave).catch(() => {});
  await fetch(new URL("/.netlify/functions/completo-gerar-background", req.url), {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: "completo-" + uuid, token }),
  }).catch((e) => console.error("Falha ao disparar o diagnóstico", e));
  return json({ id: uuid, status: "gerando" });
};

export const config = { path: "/api/conta/diagnostico" };
