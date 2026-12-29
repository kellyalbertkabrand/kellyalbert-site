// Diagnóstico Completo de Marca: primeiro acesso (ou nova senha) usando o e-mail e o código de acesso (enviado por e-mail) ou o código da compra na Hotmart.
import { codigoConfere } from "../conta/email.mjs";
import { chaveConta, contas, criarToken, emailValido, json, limpa, normalizarEmail, protegerSenha, publica, senhaValida } from "../conta/base.mjs";

const norm = (t) => String(t ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");

export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  const b = await req.json().catch(() => ({}));
  const e = normalizarEmail(b.email);
  if (!emailValido(e)) return json({ erro: "Informe o e-mail usado na compra." }, 400);
  if (!senhaValida(b.senha)) return json({ erro: "A senha precisa ter pelo menos 6 caracteres." }, 400);
  const store = contas(), chave = chaveConta(e), chaveT = "t-" + chave;
  const tent = (await store.get(chaveT, { type: "json" })) ?? { n: 0, ate: 0 };
  if (tent.ate > Date.now()) return json({ erro: "Muitas tentativas. Aguarde 15 minutos e tente de novo." }, 429);
  const conta = await store.get(chave, { type: "json" });
  const codigo = norm(b.transacao);
  const porEmail = conta && codigoConfere(conta, b.transacao);
  const valido = porEmail || (conta && codigo.length >= 6 && (conta.transacoes || [conta.acesso?.transacao]).filter(Boolean).map(norm).includes(codigo));
  if (!valido) {
    tent.n += 1; if (tent.n >= 6) { tent.n = 0; tent.ate = Date.now() + 15 * 60000; }
    await store.setJSON(chaveT, tent);
    return json({ erro: "Este código não confere com este e-mail ou já venceu. Peça um código novo em Entrar › Esqueci minha senha." }, 404);
  }
  Object.assign(conta, protegerSenha(b.senha));
  if (porEmail) delete conta.codigoAcesso; // o código vale uma vez
  if (!conta.nome && b.nome) conta.nome = limpa(b.nome, 80);
  conta.ultimoAcesso = new Date().toISOString();
  await store.setJSON(chave, conta);
  if (tent.n) await store.delete(chaveT);
  return json({ token: criarToken(chave), conta: publica(conta) });
};

export const config = { path: "/api/conta/primeiro-acesso" };
