// Diagnóstico Completo de Marca: recebe um print (Instagram, TikTok, avaliações do Google) já reduzido no navegador.
import { contaDaSessao, json } from "../conta/base.mjs";
import { TIPOS_PRINT, prints } from "../conta/vitrine.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  const s = await contaDaSessao(req);
  if (s.erro) return json({ erro: s.erro }, s.status);
  const b = await req.json().catch(() => ({}));
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.imagem || ""));
  if (!m) return json({ erro: "Envie uma imagem (JPG, PNG ou WEBP)." }, 400);
  if (m[2].length > 2_200_000) return json({ erro: "Imagem muito grande." }, 413);
  const tipo = TIPOS_PRINT[b.tipo] ? b.tipo : "outro";
  const contagem = ((await prints().get("n-" + s.chave, { type: "json" })) ?? { n: 0 });
  if (contagem.n >= 60) return json({ erro: "Limite de prints atingido." }, 429);
  const id = s.chave + "-" + crypto.randomUUID();
  await prints().setJSON("p-" + id, { tipo, mediaType: m[1], base64: m[2], em: new Date().toISOString() });
  await prints().setJSON("n-" + s.chave, { n: contagem.n + 1 });
  return json({ id, tipo });
};

export const config = { path: "/api/conta/print" };
