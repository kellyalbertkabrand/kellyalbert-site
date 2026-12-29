// "Esqueci minha senha": manda um código de acesso para o e-mail da conta.
// Sempre responde do mesmo jeito, para não revelar quais e-mails têm cadastro.
import { chaveConta, contas, emailValido, json, normalizarEmail } from "../conta/base.mjs";
import { emailAcesso, enviarEmail, novoCodigo, registrar } from "../conta/email.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  const b = await req.json().catch(() => ({}));
  const email = normalizarEmail(b.email);
  if (!emailValido(email)) return json({ erro: "Informe o seu e-mail." }, 400);
  const resposta = { ok: true, mensagem: "Se este e-mail tiver cadastro, o código chega em alguns minutos. Confira também a caixa de spam." };
  const store = contas(), chave = chaveConta(email);
  const conta = await store.get(chave, { type: "json" });
  if (!conta) return json(resposta);
  // No máximo 3 códigos por hora.
  const hora = Date.now() - 3600000;
  const recentes = (conta.emails || []).filter((e) => e.tipo === "codigo" && new Date(e.em).getTime() > hora);
  if (recentes.length >= 3) return json(resposta);
  const codigo = novoCodigo(conta);
  const m = emailAcesso({ nome: conta.nome, email, codigo, temSenha: !!conta.senhaHash, motivo: "codigo" });
  const r = await enviarEmail({ para: email, assunto: m.assunto, html: m.html, texto: m.texto, tipo: "codigo" });
  registrar(conta, "codigo", r);
  await store.setJSON(chave, conta);
  return json(resposta);
};

export const config = { path: "/api/conta/codigo" };
