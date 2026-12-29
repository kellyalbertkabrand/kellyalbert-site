// Hotmart → site: libera (ou bloqueia) o Diagnóstico Completo quando a compra muda de situação.
// Configurar na Hotmart: Ferramentas › Webhook, URL https://kellyalbert.com.br/api/hotmart/webhook, versão 2.0.0.
// Variáveis no Netlify: HOTMART_HOTTOK (o "hottok" que a Hotmart mostra) e, opcional, HOTMART_PRODUTO_ID.
import { chaveConta, contas, emailValido, json, liberar, limpa, normalizarEmail } from "../conta/base.mjs";
import { getStore } from "@netlify/blobs";
import { mandarAcesso } from "../conta/email.mjs";
import { timingSafeEqual, createHash } from "node:crypto";

const APROVADO = ["PURCHASE_APPROVED", "PURCHASE_COMPLETE"];
// PURCHASE_PROTEST (pedido de reembolso) só fica registrado: o acesso é bloqueado quando o reembolso for confirmado.
const CANCELADO = ["PURCHASE_REFUNDED", "PURCHASE_CHARGEBACK", "PURCHASE_CANCELED", "PURCHASE_EXPIRED"];
const PENDENTE = ["PURCHASE_BILLET_PRINTED", "PURCHASE_DELAYED", "WAITING_PAYMENT"];
const igual = (a, b) => { const h = (t) => createHash("sha256").update(String(t)).digest(); return timingSafeEqual(h(a), h(b)); };

export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  const corpo = await req.json().catch(() => null);
  const hottok = Netlify.env.get("HOTMART_HOTTOK") || "";
  const recebido = req.headers.get("x-hotmart-hottok") || corpo?.hottok || "";
  if (!hottok || !recebido || !igual(hottok, recebido)) return json({ erro: "Não autorizado." }, 401);

  const evento = String(corpo?.event || "").toUpperCase();
  const d = corpo?.data || {};
  const produto = String(d.product?.id ?? "");
  const filtro = (Netlify.env.get("HOTMART_PRODUTO_ID") || "").trim();
  const email = normalizarEmail(d.buyer?.email);
  const transacao = String(d.purchase?.transaction || "").trim();
  // Registro de todos os avisos (aparecem no painel da Kelly).
  await getStore({ name: "diagnostico-contas", consistency: "strong" }).setJSON("h-" + Date.now() + "-" + (transacao || "x"), { evento, email, transacao, produto, nome: d.buyer?.name || "", recebidoEm: new Date().toISOString() });
  if (filtro && produto && produto !== filtro) return json({ ok: true, ignorado: "outro produto" });
  if (!emailValido(email)) return json({ ok: true, ignorado: "sem e-mail" });

  const store = contas(), chave = chaveConta(email);
  let conta = await store.get(chave, { type: "json" });
  if (!conta) conta = { email, nome: limpa(d.buyer?.name, 80), whatsapp: limpa(d.buyer?.checkout_phone || d.buyer?.phone, 30), criadoEm: new Date().toISOString(), teste: null, acesso: { status: "sem_compra" }, relatorios: [] };
  conta.transacoes = [...new Set([...(conta.transacoes || []), transacao].filter(Boolean))];

  let mandar = false;
  if (APROVADO.includes(evento)) { liberar(conta, "hotmart", transacao); mandar = !(conta.emailAcesso || []).includes(transacao || "x"); }
  else if (CANCELADO.includes(evento)) { if (!conta.acesso?.transacao || conta.acesso.transacao === transacao) conta.acesso = { ...(conta.acesso || {}), status: "bloqueado", motivo: evento }; }
  else if (PENDENTE.includes(evento)) { if (conta.acesso?.status !== "liberado") conta.acesso = { status: "pendente", transacao }; }
  else return json({ ok: true, ignorado: evento });

  conta.atualizadoEm = new Date().toISOString();
  if (mandar) await mandarAcesso(conta, transacao);
  await store.setJSON(chave, conta);
  return json({ ok: true });
};

export const config = { path: "/api/hotmart/webhook" };
