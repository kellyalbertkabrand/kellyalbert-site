// Diagnóstico Completo de Marca: entrada com e-mail e senha.
import { chaveConta, conferirSenha, contas, criarToken, emailValido, json, normalizarEmail, publica } from "../conta/base.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  const { email, senha } = await req.json().catch(() => ({}));
  const e = normalizarEmail(email);
  if (!emailValido(e) || !senha) return json({ erro: "Informe o e-mail e a senha." }, 400);
  const store = contas(), chave = chaveConta(e), chaveT = "t-" + chave;
  const tent = (await store.get(chaveT, { type: "json" })) ?? { n: 0, ate: 0 };
  if (tent.ate > Date.now()) return json({ erro: "Muitas tentativas. Aguarde 15 minutos e tente de novo." }, 429);
  const conta = await store.get(chave, { type: "json" });
  if (conta && !conta.senhaHash) return json({ erro: "Sua compra foi encontrada, mas a senha ainda não foi criada. Use o primeiro acesso.", primeiroAcesso: true }, 401);
  if (!conta || !conferirSenha(senha, conta)) {
    tent.n += 1; if (tent.n >= 8) { tent.n = 0; tent.ate = Date.now() + 15 * 60000; }
    await store.setJSON(chaveT, tent);
    return json({ erro: "E-mail ou senha não conferem." }, 401);
  }
  if (tent.n) await store.delete(chaveT);
  conta.ultimoAcesso = new Date().toISOString();
  await store.setJSON(chave, conta);
  return json({ token: criarToken(chave), conta: publica(conta) });
};

export const config = { path: "/api/conta/entrar" };
