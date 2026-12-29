// Diagnóstico de Marca gratuito: manda por e-mail o resultado das 11 perguntas para quem criou a conta.
// A página chama logo depois de mostrar o resultado. Um e-mail por teste.
import { AVISO, PERFIS, classificar, textosDeReserva } from "../../valorpercebido/regras.mjs";
import { avaliacoes } from "../autoavaliacao/armazenamento.mjs";
import { contaDaSessao, contas, json } from "../conta/base.mjs";
import { emailResultado, enviarEmail, registrar } from "../conta/email.mjs";

const espera = (ms) => new Promise((r) => setTimeout(r, ms));

export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  const s = await contaDaSessao(req);
  if (s.erro) return json({ erro: s.erro }, s.status);
  const conta = s.conta;
  if (!conta.teste?.dados) return json({ ok: false, motivo: "sem-teste" });
  if (conta.emailResultado === conta.teste.em) return json({ ok: true, repetido: true });
  const b = await req.json().catch(() => ({}));

  let classe = null, t = null;
  const id = /^[0-9a-f-]{36}$/i.test(String(b.id || "")) ? String(b.id) : "";
  if (id) {
    for (let i = 0; i < 6; i++) {
      const reg = await avaliacoes().get(id, { type: "json" });
      if (!reg) break;
      classe = reg.classe; t = reg.resultado;
      if (reg.status === "pronto") break;
      await espera(1500);
    }
  }
  if (!classe || !t) { classe = classificar(conta.teste.dados.respostas, conta.teste.dados.vende); t = textosDeReserva(classe, conta.teste.dados.dificuldades); }
  let melhorar = (t.pontos_melhorar || []).slice(0, 3), dicas = (t.dicas || []).slice(0, 3);
  if (melhorar.length < 2 || dicas.length < 3) { const rs = textosDeReserva(classe, conta.teste.dados.dificuldades); if (melhorar.length < 2) melhorar = rs.pontos_melhorar.slice(0, 3); if (dicas.length < 3) dicas = rs.dicas.slice(0, 3); }
  const p = PERFIS[classe.perfil] || PERFIS.inconclusiva;
  const m = emailResultado({
    nome: conta.nome, email: conta.email, perfil: p.nome, resumo: t.resumo || p.txt,
    fortes: (t.pontos_fortes || []).slice(0, 3), melhorar, dicas,
    aviso: AVISO + " É uma primeira avaliação da sua marca.",
    checkout: Netlify.env.get("DIAGNOSTICO_CHECKOUT") || "", temSenha: !!conta.senhaHash,
  });
  const r = await enviarEmail({ para: conta.email, assunto: m.assunto, html: m.html, texto: m.texto, tipo: "resultado" });
  const atual = (await contas().get(s.chave, { type: "json" })) || conta;
  registrar(atual, "resultado", r);
  if (r.ok) atual.emailResultado = conta.teste.em;
  await contas().setJSON(s.chave, atual);
  return json({ ok: r.ok, motivo: r.motivo });
};

export const config = { path: "/api/conta/email-resultado" };
