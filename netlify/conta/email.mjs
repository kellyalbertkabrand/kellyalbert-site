// Diagnóstico de Marca · e-mails automáticos (enviados pela Resend: resend.com).
// Variáveis no Netlify:
//   RESEND_API_KEY   (secreta) chave da Resend. Sem ela, nada é enviado e o site segue funcionando.
//   EMAIL_REMETENTE  opcional. Padrão: "KA | Inteligência para Marcas <diagnostico@kellyalbert.com.br>"
//   EMAIL_RESPOSTA   opcional. Endereço que recebe as respostas dos clientes.
import { createHash, randomInt } from "node:crypto";

const SITE = "https://kellyalbert.com.br";
const C = { marinho: "#152535", azul: "#223A52", essencia: "#3D6B7E", papel: "#F8F7F2", papel2: "#EEECE4", laranja: "#F0873A", laranjaTxt: "#C9621F", tinta: "#3A4A5A" };
const FONTE = "'Outfit','Helvetica Neue',Helvetica,Arial,sans-serif";

export const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const primeiroNome = (n) => String(n || "").trim().split(/\s+/)[0] || "";
const emailDeTeste = (e) => /@exemplo\.com$/i.test(String(e || ""));

// ─── Código de acesso (vai por e-mail; serve para entrar e criar uma senha nova) ───
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sem letras e números que se confundem
const normCod = (t) => String(t ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const hashCod = (t) => createHash("sha256").update("ka-codigo|" + normCod(t)).digest("hex");
export function novoCodigo(conta, dias = 30) {
  let c = ""; for (let i = 0; i < 6; i++) c += ALFABETO[randomInt(ALFABETO.length)];
  conta.codigoAcesso = { hash: hashCod("KA" + c), ate: new Date(Date.now() + dias * 86400000).toISOString() };
  return "KA-" + c;
}
export function codigoConfere(conta, digitado) {
  const a = conta?.codigoAcesso;
  return !!(a && a.hash && new Date(a.ate).getTime() > Date.now() && a.hash === hashCod(digitado));
}

// ─── Envio ───
export async function enviarEmail({ para, assunto, html, texto, tipo }) {
  const chave = Netlify.env.get("RESEND_API_KEY") || "";
  if (!chave) { console.warn("[e-mail] RESEND_API_KEY não configurada: e-mail não enviado", tipo); return { ok: false, motivo: "sem-chave" }; }
  if (!para || emailDeTeste(para)) return { ok: false, motivo: "endereco-de-teste" };
  const corpo = {
    from: Netlify.env.get("EMAIL_REMETENTE") || "KA | Inteligência para Marcas <diagnostico@kellyalbert.com.br>",
    to: [para], subject: assunto, html, text: texto,
    tags: tipo ? [{ name: "tipo", value: tipo }] : undefined,
  };
  const resposta = Netlify.env.get("EMAIL_RESPOSTA"); if (resposta) corpo.reply_to = resposta;
  try {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + chave, "content-type": "application/json" }, body: JSON.stringify(corpo) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { console.error("[e-mail] Resend recusou", tipo, r.status, JSON.stringify(d)); return { ok: false, motivo: "resend-" + r.status, detalhe: d.message || "" }; }
    return { ok: true, id: d.id };
  } catch (e) { console.error("[e-mail] falha de rede", tipo, String(e)); return { ok: false, motivo: "rede" }; }
}
// Registra o envio na conta (aparece no painel) sem guardar o conteúdo.
export function registrar(conta, tipo, r) {
  conta.emails = [...(conta.emails || []), { tipo, em: new Date().toISOString(), ok: !!r.ok, motivo: r.ok ? undefined : r.motivo }].slice(-20);
}

// ─── Moldura (tabelas e estilos na linha: funciona no Gmail, Outlook e Apple Mail) ───
function moldura({ previa, conteudo, rodapeExtra = "" }) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>KA | Inteligência para Marcas</title>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&display=swap" rel="stylesheet"></head>
<body style="margin:0;padding:0;background:${C.papel2};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(previa)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.papel2}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${C.papel};border-radius:18px;overflow:hidden">
<tr><td style="background:${C.marinho};padding:26px 28px;border-bottom:4px solid ${C.laranja}"><img src="${SITE}/images/email/ka-logo-papel.png" width="170" alt="KA | Inteligência para Marcas" style="display:block;width:170px;height:auto;border:0"></td></tr>
<tr><td style="padding:34px 28px 10px;font-family:${FONTE};color:${C.marinho}">${conteudo.replace(/<b>/g, '<b style="font-weight:800">')}</td></tr>
<tr><td style="padding:22px 28px 30px;font-family:${FONTE};font-size:13px;line-height:1.55;color:#6B7785;border-top:1px solid #E4E1D6">
<b style="color:${C.marinho}">KA | Inteligência para Marcas</b><br><a href="${SITE}" style="color:#6B7785">kellyalbert.com.br</a> · @kellyalbert.brand<br>${rodapeExtra}Precisa de ajuda? <a href="${SITE}/suporte" style="color:${C.laranjaTxt};font-weight:600">Fale com o time da Kelly</a>.
</td></tr></table></td></tr></table></body></html>`;
}
const olho = (t) => `<p style="margin:0;font-size:12px;font-weight:600;letter-spacing:3px;text-transform:uppercase;color:${C.laranjaTxt}">${t}</p>`;
const titulo = (t) => `<h1 style="margin:10px 0 0;font-size:30px;line-height:1.12;font-weight:800;color:${C.marinho}">${t}</h1>`;
const par = (t, extra = "") => `<p style="margin:14px 0 0;font-size:16px;line-height:1.6;color:${C.tinta};${extra}">${t}</p>`;
const botao = (t, href) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 4px"><tr><td style="background:${C.laranja};border-radius:100px"><a href="${href}" style="display:inline-block;padding:16px 28px;font-family:${FONTE};font-size:15px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:#ffffff;text-decoration:none">${t}</a></td></tr></table>`;
function blocoCor(cor, rotulo, num, tituloBloco, itens, numerado) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;background:${cor};border-radius:16px"><tr><td style="padding:24px 22px;font-family:${FONTE}">
<p style="margin:0;font-size:12px;font-weight:600;letter-spacing:2.5px;text-transform:uppercase;color:rgba(248,247,242,.75)"><span style="font-size:22px;font-weight:800;letter-spacing:0;color:${cor === C.essencia ? "#FFD0AC" : C.laranja}">${num}</span>&nbsp; ${rotulo}</p>
<p style="margin:8px 0 6px;font-size:24px;line-height:1.15;font-weight:300;color:#ffffff">${tituloBloco}</p>
${itens.map((i, k) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid rgba(248,247,242,.18);margin-top:12px"><tr>
${numerado ? `<td width="40" valign="top" style="padding-top:12px;font-size:30px;font-weight:800;line-height:1;color:${C.laranja}">${k + 1}</td>` : ""}
<td valign="top" style="padding-top:12px"><p style="margin:0;font-size:17px;font-weight:700;line-height:1.3;color:#ffffff">${esc(i.titulo)}</p><p style="margin:6px 0 0;font-size:15px;line-height:1.55;color:rgba(248,247,242,.85)">${esc(i.texto)}</p></td></tr></table>`).join("")}
</td></tr></table>`;
}
function caixaAcesso(linhas) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;background:#ffffff;border:1px solid #E4E1D6;border-radius:16px"><tr><td style="padding:20px 22px;font-family:${FONTE}">
${linhas.map(([r, v, destaque]) => `<p style="margin:0 0 12px;font-size:12px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:#6B7785">${r}<br><span style="display:inline-block;margin-top:4px;font-size:${destaque ? "24px" : "17px"};font-weight:${destaque ? 800 : 600};letter-spacing:${destaque ? "3px" : "0"};text-transform:none;color:${C.marinho}">${v}</span></p>`).join("")}
</td></tr></table>`;
}

// ─── 1. Resultado do Diagnóstico de Marca gratuito ───
export function emailResultado({ nome, email, perfil, resumo, fortes, melhorar, dicas, aviso, checkout, temSenha }) {
  const pn = esc(primeiroNome(nome));
  const linkCompleto = checkout ? checkout + (checkout.includes("?") ? "&" : "?") + "email=" + encodeURIComponent(email) + "&name=" + encodeURIComponent(nome || "") : SITE + "/meudiagnostico";
  const conteudo = olho("Diagnóstico de Marca") +
    par(`${pn ? pn + ", este" : "Este"} é o seu perfil inicial:`, "margin-top:12px") +
    titulo(esc(perfil) + `<span style="color:${C.laranja}">.</span>`) +
    par(esc(resumo), "font-size:18px;color:" + C.marinho) +
    (fortes.length ? blocoCor(C.azul, "Pontos fortes avaliados", "01", "O que já <b>sustenta a sua marca.</b>", fortes) : "") +
    blocoCor(C.essencia, "Pontos a melhorar", "02", "Onde o seu valor <b>se perde.</b>", melhorar) +
    blocoCor(C.marinho, "Dicas para começar", "03", "Por onde <b>começar já.</b>", dicas, true) +
    par(esc(aviso), "font-size:13px;color:#6B7785") +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:26px;background:${C.marinho};border-radius:18px"><tr><td style="padding:28px 24px;font-family:${FONTE}">
<p style="margin:0;font-size:12px;font-weight:600;letter-spacing:2.5px;text-transform:uppercase;color:#BFE0EE">🔒 Abaixo da superfície</p>
<p style="margin:10px 0 0;font-size:26px;line-height:1.15;font-weight:300;color:#ffffff">Suas respostas revelam <b>mais do que isso<span style="color:${C.laranja}">.</span></b></p>
<p style="margin:12px 0 0;font-size:15px;line-height:1.6;color:rgba(248,247,242,.85)">No diagnóstico completo, você responde mais 27 perguntas e recebe a análise aprofundada da entrega e da comunicação de valor da sua marca, com as 3 prioridades passo a passo. Acesso por 1 ano.</p>
${botao("Desbloquear meu diagnóstico completo", linkCompleto)}
<p style="margin:6px 0 0;font-size:13px;color:rgba(248,247,242,.65)">As 11 respostas de hoje já ficam salvas na sua conta.</p>
</td></tr></table>` +
    (temSenha ? par(`<b style="color:${C.marinho}">Sua área do diagnóstico:</b> <a href="${SITE}/meudiagnostico" style="color:${C.laranjaTxt};font-weight:600">kellyalbert.com.br/meudiagnostico</a>. Entre com o e-mail <b>${esc(email)}</b> e a senha que você criou.`, "font-size:15px;margin-top:24px") : "");
  const texto = `Diagnóstico de Marca\n\n${primeiroNome(nome) ? primeiroNome(nome) + ", este" : "Este"} é o seu perfil inicial: ${perfil}\n\n${resumo}\n\n` +
    (fortes.length ? `Pontos fortes avaliados\n${fortes.map((i) => "• " + i.titulo + ": " + i.texto).join("\n")}\n\n` : "") +
    `Pontos a melhorar\n${melhorar.map((i) => "• " + i.titulo + ": " + i.texto).join("\n")}\n\nDicas para começar\n${dicas.map((i, k) => k + 1 + ". " + i.titulo + ": " + i.texto).join("\n")}\n\n${aviso}\n\n` +
    `Diagnóstico completo: ${linkCompleto}\n` + (temSenha ? `Sua área: ${SITE}/meudiagnostico (e-mail ${email} e a senha que você criou)\n` : "") + `\nKA | Inteligência para Marcas · kellyalbert.com.br`;
  return {
    assunto: `${primeiroNome(nome) ? primeiroNome(nome) + ", o" : "O"} resultado do seu Diagnóstico de Marca`,
    html: moldura({ previa: `Seu perfil inicial: ${perfil}.`, conteudo, rodapeExtra: "Você recebeu este e-mail porque fez o Diagnóstico de Marca em kellyalbert.com.br.<br>" }),
    texto,
  };
}

// ─── 2. Acesso liberado depois da compra (e "esqueci minha senha") ───
export function emailAcesso({ nome, email, codigo, temSenha, motivo = "compra", ate }) {
  const pn = esc(primeiroNome(nome));
  const link = `${SITE}/primeiroacesso?email=${encodeURIComponent(email)}&codigo=${encodeURIComponent(codigo)}`;
  const validade = ate ? new Date(ate).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "";
  const compra = motivo === "compra";
  const conteudo = olho(compra ? "Diagnóstico Completo de Marca" : "Código de acesso") +
    titulo(compra ? `Seu acesso está <span style="color:${C.laranja}">liberado.</span>` : `Seu código <span style="color:${C.laranja}">chegou.</span>`) +
    par(compra
      ? `Olá${pn ? ", " + pn : ""}! Sua compra foi confirmada e o seu Diagnóstico Completo de Marca já está disponível${validade ? " até " + validade : " por 1 ano"}.`
      : `Olá${pn ? ", " + pn : ""}! Use o código abaixo para entrar na sua área e criar uma senha nova.`) +
    caixaAcesso([["Link do sistema", `<a href="${SITE}/meudiagnostico" style="color:${C.marinho};text-decoration:none">kellyalbert.com.br/meudiagnostico</a>`], ["E-mail de acesso", esc(email)], ["Código de acesso", esc(codigo), true]]) +
    botao(compra && temSenha ? "Acessar o meu diagnóstico" : "Criar minha senha e entrar", compra && temSenha ? SITE + "/meudiagnostico" : link) +
    (compra && temSenha
      ? par(`Você já criou uma senha no Diagnóstico de Marca gratuito: entre com o seu e-mail e essa senha. Se não lembrar, use o código em <a href="${link}" style="color:${C.laranjaTxt};font-weight:600">Primeiro acesso</a> para criar uma nova.`, "font-size:15px")
      : par(`O botão já abre a página com o seu e-mail e o código preenchidos. É só criar a sua senha. O código vale por 30 dias e pode ser usado uma vez.`, "font-size:15px")) +
    (compra ? `<p style="margin:26px 0 0;font-size:12px;font-weight:600;letter-spacing:2.5px;text-transform:uppercase;color:${C.laranjaTxt}">Como funciona</p>` +
      [["1", "Responda mais 27 perguntas, cerca de 12 minutos. As 11 do teste gratuito já ficam salvas."], ["2", "Se quiser, envie o site e prints das redes sociais para a análise."], ["3", "Receba o relatório completo, com as 3 prioridades passo a passo."]]
        .map(([n, t]) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:12px"><tr><td width="38" valign="top" style="font-family:${FONTE};font-size:26px;font-weight:800;line-height:1;color:${C.laranja}">${n}</td><td style="font-family:${FONTE};font-size:15px;line-height:1.55;color:${C.tinta}">${t}</td></tr></table>`).join("") : "") +
    par("Este código é pessoal. Não compartilhe com ninguém.", "font-size:13px;color:#6B7785;margin-top:22px");
  const texto = (compra ? `Seu acesso ao Diagnóstico Completo de Marca está liberado.\n\n` : `Seu código de acesso.\n\n`) +
    `Link do sistema: ${SITE}/meudiagnostico\nE-mail de acesso: ${email}\nCódigo de acesso: ${codigo}\n\nCriar a senha e entrar: ${link}\n\nO código vale por 30 dias e pode ser usado uma vez. Não compartilhe com ninguém.\n\nKA | Inteligência para Marcas · kellyalbert.com.br`;
  return {
    assunto: compra ? "Seu acesso ao Diagnóstico Completo de Marca está liberado" : "Seu código de acesso ao Diagnóstico de Marca",
    html: moldura({ previa: compra ? "Link do sistema, e-mail e código de acesso." : `Código: ${codigo}`, conteudo }),
    texto,
  };
}

// ─── 3. Relatório completo pronto ───
export function emailRelatorioPronto({ nome, empresa }) {
  const pn = esc(primeiroNome(nome));
  const conteudo = olho("Diagnóstico Completo de Marca") +
    titulo(`Seu relatório está <span style="color:${C.laranja}">pronto.</span>`) +
    par(`Olá${pn ? ", " + pn : ""}! O Diagnóstico Completo${empresa ? " da <b>" + esc(empresa) + "</b>" : " da sua marca"} já pode ser lido na sua área: a análise da entrega e da comunicação de valor, os seus diferenciais e as 3 prioridades passo a passo.`) +
    botao("Ler o meu diagnóstico", SITE + "/meudiagnostico") +
    par("Ele fica salvo na sua conta. Você pode voltar, reler e refazer o diagnóstico durante o seu acesso para acompanhar a evolução.", "font-size:15px");
  return {
    assunto: `${primeiroNome(nome) ? primeiroNome(nome) + ", seu" : "Seu"} Diagnóstico Completo de Marca está pronto`,
    html: moldura({ previa: "A análise completa da sua marca já pode ser lida.", conteudo }),
    texto: `Seu Diagnóstico Completo de Marca está pronto.\n\nLeia em: ${SITE}/meudiagnostico\n\nKA | Inteligência para Marcas · kellyalbert.com.br`,
  };
}

// E-mail com o link do sistema, o e-mail de acesso e um código para criar a senha.
export async function mandarAcesso(conta, transacao) {
  const codigo = novoCodigo(conta);
  const m = emailAcesso({ nome: conta.nome, email: conta.email, codigo, temSenha: !!conta.senhaHash, motivo: "compra", ate: conta.acesso?.ate });
  const r = await enviarEmail({ para: conta.email, assunto: m.assunto, html: m.html, texto: m.texto, tipo: "acesso" });
  registrar(conta, "acesso", r);
  if (r.ok) conta.emailAcesso = [...(conta.emailAcesso || []), transacao || "x"].slice(-10);
  return r;
}

