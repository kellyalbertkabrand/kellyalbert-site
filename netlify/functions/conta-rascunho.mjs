// Diagnóstico Completo de Marca: salva no servidor as respostas em andamento (vale em qualquer aparelho e após novo login).
import { contaDaSessao, contas, json } from "../conta/base.mjs";

export default async (req) => {
  const s = await contaDaSessao(req);
  if (s.erro) return json({ erro: s.erro }, s.status);
  const chave = "r-" + s.chave;
  if (req.method === "GET") return json({ rascunho: (await contas().get(chave, { type: "json" })) || null });
  if (req.method === "DELETE") { await contas().delete(chave); return json({ ok: true }); }
  if (req.method !== "POST") return json({ erro: "Método não aceito." }, 405);
  const texto = await req.text();
  if (texto.length > 80_000) return json({ erro: "Rascunho muito grande." }, 413);
  let b; try { b = JSON.parse(texto); } catch { return json({ erro: "Dados inválidos." }, 400); }
  if (!b || typeof b.resp !== "object" || !Number.isInteger(b.passo)) return json({ erro: "Dados inválidos." }, 400);
  await contas().setJSON(chave, { resp: b.resp, passo: b.passo, temTeste: !!b.temTeste, em: new Date().toISOString() });
  return json({ ok: true });
};

export const config = { path: "/api/conta/rascunho" };
