// Diagnóstico Completo de Marca · contas dos clientes (cadastro no teste, acesso de 1 ano liberado pela Hotmart).
import { getStore } from "@netlify/blobs";
import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export const contas = () => getStore({ name: "diagnostico-contas", consistency: "strong" });

export function json(dados, status = 200) {
  return new Response(JSON.stringify(dados), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export const normalizarEmail = (e) => String(e ?? "").trim().toLowerCase();
export const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const hash = (t) => createHash("sha256").update(t).digest("hex");
export const chaveConta = (email) => "c-" + hash(normalizarEmail(email)).slice(0, 40);

export const DIAS_DE_ACESSO = () => Number(Netlify.env.get("DIAGNOSTICO_DIAS_ACESSO") || "365");
export const LIMITE_DIAGNOSTICOS = () => Number(Netlify.env.get("DIAGNOSTICO_LIMITE_RELATORIOS") || "4");

// Senha escolhida pela pessoa: guardada só como hash (scrypt com sal).
export const senhaValida = (s) => typeof s === "string" && s.length >= 6 && s.length <= 100;
export function protegerSenha(senha) {
  const sal = randomBytes(16).toString("hex");
  return { sal, senhaHash: scryptSync(String(senha), sal, 32).toString("hex") };
}
export function conferirSenha(senha, conta) {
  if (!conta?.sal || !conta?.senhaHash) return false;
  const a = scryptSync(String(senha ?? ""), conta.sal, 32);
  const b = Buffer.from(conta.senhaHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

// Sessão: token assinado, válido por 30 dias.
function segredo() {
  const s = Netlify.env.get("FERRAMENTA_SEGREDO") || "";
  return hash("ka-diagnostico|" + (s.length >= 16 ? s : (Netlify.env.get("ANTHROPIC_API_KEY") || "")));
}
const b64 = (t) => Buffer.from(t).toString("base64url");
export function criarToken(chave) {
  const corpo = b64(JSON.stringify({ k: chave, x: Date.now() + 30 * 86400000 }));
  return corpo + "." + createHmac("sha256", segredo()).update(corpo).digest("base64url");
}
function lerToken(token) {
  const [corpo, assinatura] = String(token ?? "").split(".");
  if (!corpo || !assinatura) return null;
  const certa = createHmac("sha256", segredo()).update(corpo).digest("base64url");
  if (certa.length !== assinatura.length || !timingSafeEqual(Buffer.from(certa), Buffer.from(assinatura))) return null;
  try { const d = JSON.parse(Buffer.from(corpo, "base64url").toString()); return d.x > Date.now() ? d.k : null; } catch { return null; }
}
export async function contaDaSessao(req) {
  const chave = lerToken((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""));
  if (!chave) return { erro: "Sessão expirada. Entre novamente.", status: 401 };
  const conta = await contas().get(chave, { type: "json" });
  if (!conta || !conta.senhaHash) return { erro: "Conta não encontrada.", status: 401 };
  return { conta, chave };
}

// Situação do acesso ao Diagnóstico Completo.
export function situacao(conta) {
  const a = conta.acesso || {};
  if (a.status === "liberado" && a.ate && new Date(a.ate).getTime() > Date.now()) return "liberado";
  if (a.status === "liberado") return "vencido";
  if (a.status === "bloqueado") return "bloqueado";
  if (a.status === "pendente") return "pendente";
  return "sem_compra";
}

export function liberar(conta, origem, transacao) {
  const agora = Date.now();
  const atual = conta.acesso?.status === "liberado" && conta.acesso.ate && new Date(conta.acesso.ate).getTime() > agora ? new Date(conta.acesso.ate).getTime() : agora;
  conta.acesso = { status: "liberado", desde: conta.acesso?.desde || new Date(agora).toISOString(), ate: new Date(Math.max(atual, agora + DIAS_DE_ACESSO() * 86400000)).toISOString(), origem, transacao: transacao || conta.acesso?.transacao || null };
  return conta;
}

export const limpa = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export function publica(conta) {
  return {
    nome: conta.nome, email: conta.email, whatsapp: conta.whatsapp || "", criadoEm: conta.criadoEm,
    acesso: { situacao: situacao(conta), ate: conta.acesso?.ate || null, desde: conta.acesso?.desde || null },
    temTeste: !!conta.teste, vende: conta.teste?.dados?.vende || '', relatorios: (conta.relatorios || []).length,
  };
}
