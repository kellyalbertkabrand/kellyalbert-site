// Diagnóstico Completo de Marca: cria a conta no fim do teste gratuito (nome, e-mail, WhatsApp, senha) e guarda as 11 respostas.
import { validarEntrada } from "../../valorpercebido/regras.mjs";
import { chaveConta, conferirSenha, contas, criarToken, emailValido, json, limpa, normalizarEmail, protegerSenha, publica, senhaValida } from "../conta/base.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  const b = await req.json().catch(() => ({}));
  const email = normalizarEmail(b.email), nome = limpa(b.nome, 80), whatsapp = limpa(b.whatsapp, 30);
  if (!emailValido(email) || nome.length < 2) return json({ erro: "Informe nome e e-mail válidos." }, 400);
  if (!senhaValida(b.senha)) return json({ erro: "A senha precisa ter pelo menos 6 caracteres." }, 400);
  let teste = null;
  if (b.teste) { const v = validarEntrada(b.teste); if (v.ok) teste = { dados: v.dados, em: new Date().toISOString() }; }
  const store = contas(), chave = chaveConta(email);
  const existente = await store.get(chave, { type: "json" });
  if (existente?.senhaHash) {
    if (!conferirSenha(b.senha, existente)) return json({ erro: "Este e-mail já tem cadastro. Entre com a sua senha na área do diagnóstico.", existe: true }, 409);
    if (teste) existente.teste = teste;
    existente.ultimoAcesso = new Date().toISOString();
    await store.setJSON(chave, existente);
    return json({ token: criarToken(chave), conta: publica(existente) });
  }
  // Compra feita antes do cadastro (conta criada pela Hotmart, ainda sem senha): o primeiro acesso exige o código da compra.
  if (existente) return json({ erro: "Encontramos uma compra com este e-mail. Para criar a senha, use o primeiro acesso com o código da compra.", primeiroAcesso: true }, 409);
  const conta = { email, nome, whatsapp, ...protegerSenha(b.senha), criadoEm: new Date().toISOString(), teste, acesso: { status: "sem_compra" }, relatorios: [], ...(b.modoTeste ? { ehTeste: true } : {}) };
  await store.setJSON(chave, conta);
  return json({ token: criarToken(chave), conta: publica(conta) });
};

export const config = { path: "/api/conta/criar" };
