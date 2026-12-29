// Autoavaliação de Marca (ferramenta da aula): painel da Kelly para liberar e gerenciar acessos.
// Protegido pela variável FERRAMENTA_ADMIN_SENHA (enviada no cabeçalho x-admin-senha).
import { criarCodigos, formatar, listarCodigos } from "../completo/codigos.mjs";
import { chaveConta, contas, liberar, publica, situacao } from "../conta/base.mjs";
import { emailAcesso, emailRelatorioPronto, emailResultado, enviarEmail, mandarAcesso } from "../conta/email.mjs";
import { randomBytes } from "node:crypto";
import { adminAutorizado, chaveUsuario, emailValido, gerarSenha, json, loja, normalizarEmail, protegerSenha, publico, validadePadrao } from "../ferramenta/base.mjs";

const limpa = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export default async (req) => {
  if (req.method !== "POST") return json({ erro: "Use POST." }, 405);
  if (!adminAutorizado(req)) return json({ erro: "Senha de administração incorreta." }, 401);
  const corpo = await req.json().catch(() => ({}));
  const store = loja();

  // Amostras dos e-mails automáticos, com dados de exemplo, para conferir o visual.
  if (corpo.acao === "email-amostra") {
    const para = normalizarEmail(corpo.para);
    if (!emailValido(para)) return json({ erro: "E-mail inválido." }, 400);
    const ex = { nome: "Marina Costa", email: para };
    const it = (t, x) => ({ titulo: t, texto: x });
    const modelos = {
      resultado: emailResultado({ ...ex, perfil: "Marca com pontos de atenção", resumo: "Suas respostas sugerem entrega cuidada e clientes que voltam e indicam, mas esse valor fica no balcão: canais e equipe mostram preço e catálogo, não o seu diferencial.",
        fortes: [it("Padrão de produção conferido", "Você relata padrão e conferência constantes. Em padaria, onde o cliente volta toda semana, constância de sabor sustenta a recompra."), it("Retorno e indicações relatados", "Você percebe muitos clientes voltando e indicando. É um possível sinal positivo, ainda sem registro que confirme o tamanho.")],
        melhorar: [it("Diferencial que nem a equipe nomeia", "Você diz ter diferencial, mas cada um explica de um jeito e, frente ao mais barato, sobra qualidade e atendimento, genérico."), it("Valor que não sai do balcão", "Padrão de produção e bons elogios existem, mas os canais mostram preço e catálogo.")],
        dicas: [it("Pergunte por que voltam", "Nesta semana, pergunte no caixa a dez clientes frequentes por que compram aqui e anote as palavras exatas."), it("Guarde as provas que já existem", "Salve prints de elogios no WhatsApp e no Instagram e peça avaliação no Google a quem elogia no caixa."), it("Anote como o cliente novo chegou", "Por duas semanas, pergunte a cada cliente novo como conheceu vocês e marque num caderno ao lado do caixa.")],
        aviso: "Este resultado é baseado nas suas respostas, e não em uma pesquisa com os seus clientes. É uma primeira avaliação da sua marca.", checkout: Netlify.env.get("DIAGNOSTICO_CHECKOUT") || "", temSenha: true }),
      acesso: emailAcesso({ ...ex, codigo: "KA-7F3K9P", temSenha: false, motivo: "compra", ate: new Date(Date.now() + 365 * 86400000).toISOString() }),
      codigo: emailAcesso({ ...ex, codigo: "KA-7F3K9P", temSenha: true, motivo: "codigo" }),
      relatorio: emailRelatorioPronto({ nome: ex.nome, empresa: "Padaria Trigo de Casa" }),
    };
    const tipos = corpo.tipo && modelos[corpo.tipo] ? [corpo.tipo] : Object.keys(modelos);
    const enviados = [];
    for (const t of tipos) { const m = modelos[t]; enviados.push({ tipo: t, ...(await enviarEmail({ para, assunto: "[Amostra] " + m.assunto, html: m.html, texto: m.texto, tipo: "amostra-" + t })) }); }
    return json({ enviados, chave: !!Netlify.env.get("RESEND_API_KEY") });
  }

  // Diagnóstico Completo de Marca: clientes (contas liberadas pela Hotmart ou à mão).
  if (corpo.acao === "contas-listar") {
    const st = contas();
    const { blobs } = await st.list({ prefix: "c-" });
    const lista = [];
    for (const b of blobs) { const c = await st.get(b.key, { type: "json" }); if (c) lista.push({ ...publica(c), ehTeste: !!c.ehTeste, temSenha: !!c.senhaHash, ids: (c.relatorios || []).slice().reverse(), transacao: c.acesso?.transacao || "" }); }
    lista.sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));
    const av = (await st.list({ prefix: "h-" })).blobs.map((b) => b.key).sort().reverse().slice(0, 15);
    const avisos = [];
    for (const k of av) { const a = await st.get(k, { type: "json" }); if (a) avisos.push(a); }
    return json({ contas: lista, avisos, webhookConfigurado: !!Netlify.env.get("HOTMART_HOTTOK") });
  }
  if (corpo.acao === "conta-liberar") {
    const email = normalizarEmail(corpo.email);
    if (!emailValido(email)) return json({ erro: "E-mail inválido." }, 400);
    const st = contas(), ch = chaveConta(email);
    const c = (await st.get(ch, { type: "json" })) || { email, nome: limpa(corpo.nome, 80), whatsapp: limpa(corpo.whatsapp, 30), criadoEm: new Date().toISOString(), teste: null, acesso: { status: "sem_compra" }, relatorios: [] };
    const codigo = "KA" + randomBytes(4).toString("hex").toUpperCase();
    c.transacoes = [...(c.transacoes || []), codigo];
    liberar(c, "manual", codigo);
    if (corpo.nome && !c.nome) c.nome = limpa(corpo.nome, 80);
    if (corpo.whatsapp && !c.whatsapp) c.whatsapp = limpa(corpo.whatsapp, 30);
    const envio = await mandarAcesso(c, codigo);
    await st.setJSON(ch, c);
    return json({ conta: publica(c), codigo, temSenha: !!c.senhaHash, email: envio });
  }
  // Área de teste: simula a Hotmart sem pagamento real.
  if (corpo.acao === "teste-comprar" || corpo.acao === "teste-reembolso" || corpo.acao === "teste-apagar") {
    const email = normalizarEmail(corpo.email);
    if (!emailValido(email)) return json({ erro: "E-mail inválido." }, 400);
    const st = contas(), ch = chaveConta(email);
    let c = await st.get(ch, { type: "json" });
    if (corpo.acao === "teste-apagar") {
      if (!c) return json({ ok: true });
      if (!c.ehTeste && !/^teste|@exemplo\.com$/.test(email)) return json({ erro: "Só é possível apagar contas criadas no modo de teste." }, 403);
      const { avaliacoes } = await import("../autoavaliacao/armazenamento.mjs");
      for (const id of c.relatorios || []) await avaliacoes().delete("completo-" + id);
      await st.delete(ch);
      return json({ ok: true });
    }
    if (!c) c = { email, nome: limpa(corpo.nome, 80) || "Conta de teste", whatsapp: "", criadoEm: new Date().toISOString(), teste: null, acesso: { status: "sem_compra" }, relatorios: [], ehTeste: true };
    if (corpo.acao === "teste-comprar") {
      const codigo = "TESTE" + randomBytes(3).toString("hex").toUpperCase();
      c.transacoes = [...(c.transacoes || []), codigo];
      liberar(c, "teste", codigo);
      const envio = await mandarAcesso(c, codigo);
      await st.setJSON(ch, c);
      return json({ conta: publica(c), codigo, temSenha: !!c.senhaHash, email: envio });
    }
    c.acesso = { ...(c.acesso || {}), status: "bloqueado", motivo: "teste-reembolso" };
    await st.setJSON(ch, c);
    return json({ conta: publica(c) });
  }

  if (corpo.acao === "conta-bloquear") {
    const st = contas(), ch = chaveConta(corpo.email);
    const c = await st.get(ch, { type: "json" });
    if (!c) return json({ erro: "Cliente não encontrado." }, 404);
    c.acesso = { ...(c.acesso || {}), status: "bloqueado", motivo: "manual" };
    await st.setJSON(ch, c);
    return json({ conta: publica(c) });
  }

  // Diagnóstico Completo de Marca: códigos de liberação (modelo antigo, mantido como reserva).
  if (corpo.acao === "codigos-listar") {
    const lista = await listarCodigos();
    return json({ codigos: lista.map((c) => ({ ...c, codigo: formatar(c.codigo) })) });
  }
  if (corpo.acao === "codigos-criar") {
    const qtd = Math.max(1, Math.min(50, Number(corpo.quantidade) || 1));
    const criados = await criarCodigos(qtd, limpa(corpo.nome, 80), limpa(corpo.whatsapp, 30));
    return json({ criados: criados.map((c) => ({ ...c, codigo: formatar(c.codigo) })) });
  }

  if (corpo.acao === "listar") {
    const { blobs } = await store.list({ prefix: "u-" });
    const pessoas = [];
    for (const b of blobs) {
      const u = await store.get(b.key, { type: "json" });
      if (u) pessoas.push({ ...publico(u), ids: (u.relatorios || []).slice().reverse() });
    }
    pessoas.sort((a, b) => (b.criadoEm || "").localeCompare(a.criadoEm || ""));
    return json({ pessoas, validadePadrao: validadePadrao() });
  }

  if (corpo.acao === "criar") {
    // Aceita uma pessoa ou várias de uma vez.
    const lista = Array.isArray(corpo.pessoas) ? corpo.pessoas.slice(0, 200) : [];
    const criados = [], erros = [];
    for (const p of lista) {
      const email = normalizarEmail(p.email), nome = limpa(p.nome, 80), whatsapp = limpa(p.whatsapp, 30);
      if (!emailValido(email) || nome.length < 2) { erros.push({ linha: p.email || p.nome || "", erro: "Nome ou e-mail inválido." }); continue; }
      const chave = chaveUsuario(email);
      const existente = await store.get(chave, { type: "json" });
      if (existente) { erros.push({ linha: email, erro: "Já tem acesso. Use “Nova senha” se precisar." }); continue; }
      const senha = gerarSenha();
      const u = { nome, email, whatsapp, ...protegerSenha(senha), criadoEm: new Date().toISOString(), expiraEm: p.expiraEm || validadePadrao(), relatorios: [] };
      await store.setJSON(chave, u);
      criados.push({ ...publico(u), senha });
    }
    return json({ criados, erros });
  }

  const email = normalizarEmail(corpo.email);
  const chave = chaveUsuario(email);
  const u = await store.get(chave, { type: "json" });
  if (!u) return json({ erro: "Pessoa não encontrada." }, 404);

  if (corpo.acao === "nova-senha") {
    const senha = gerarSenha();
    Object.assign(u, protegerSenha(senha));
    await store.setJSON(chave, u);
    return json({ pessoa: publico(u), senha });
  }
  if (corpo.acao === "validade") {
    const d = new Date(String(corpo.expiraEm || "") + "T23:59:00-03:00");
    if (isNaN(d)) return json({ erro: "Data inválida." }, 400);
    u.expiraEm = d.toISOString();
    await store.setJSON(chave, u);
    return json({ pessoa: publico(u) });
  }
  if (corpo.acao === "remover") {
    await store.delete(chave);
    return json({ ok: true });
  }
  return json({ erro: "Ação desconhecida." }, 400);
};

export const config = { path: "/api/ferramenta/admin" };
