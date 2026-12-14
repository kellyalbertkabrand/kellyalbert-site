// Diagnóstico Completo de Marca · "vitrine" da marca: site da empresa e prints (Instagram, TikTok, avaliações do Google).
import { getStore } from "@netlify/blobs";

export const prints = () => getStore({ name: "diagnostico-prints", consistency: "strong" });
export const TIPOS_PRINT = { instagram: "Instagram", tiktok: "TikTok", google: "Avaliações do Google", outro: "Outro" };
export const MAX_PRINTS = 8;

// Endereço do site: só http(s) público (sem endereços internos).
export function siteValido(url) {
  let u;
  try { u = new URL(/^https?:\/\//i.test(url) ? url : "https://" + String(url || "").trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const h = u.hostname.toLowerCase();
  if (!h.includes(".") || /^(localhost|.*\.local|.*\.internal|metadata\.google\.internal)$/.test(h)) return null;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) && /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)) return null;
  if (h.includes(":")) return null;
  return u.toString();
}

const ent = (t) => t.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));

// Lê a página inicial do site e devolve o texto principal (até ~9 mil caracteres).
export async function lerSite(url) {
  const alvo = siteValido(url);
  if (!alvo) return { erro: "endereço inválido" };
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 9000);
    const r = await fetch(alvo, { redirect: "follow", signal: ctl.signal, headers: { "user-agent": "Mozilla/5.0 (compatible; KA-Diagnostico/1.0)", "accept-language": "pt-BR,pt;q=0.9" } });
    clearTimeout(t);
    if (!r.ok) return { erro: "o site respondeu " + r.status };
    const tipo = r.headers.get("content-type") || "";
    if (!/text\/html|xhtml/.test(tipo)) return { erro: "a página não é HTML" };
    const html = (await r.text()).slice(0, 1_500_000);
    const titulo = ent((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "").trim();
    const descricao = ent((html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i) || [])[1] || "").trim();
    const texto = ent(html.replace(/<(script|style|noscript|svg|iframe)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<(h[1-6]|p|li|br|div|section|a|button)[^>]*>/gi, "\n").replace(/<[^>]+>/g, " "))
      .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter((l) => l.length > 2)
      .filter((l, i, a) => a.indexOf(l) === i).join("\n").slice(0, 9000);
    if (texto.length < 80) return { erro: "não foi possível ler o texto do site (pode ser montado só com programação ou bloquear leitura)", titulo, descricao };
    return { url: r.url || alvo, titulo, descricao, texto };
  } catch (e) {
    return { erro: "não foi possível acessar o site" };
  }
}

export async function carregarPrints(dono, lista) {
  const st = prints(), imagens = [];
  for (const p of (lista || []).slice(0, MAX_PRINTS)) {
    if (!p?.id || !String(p.id).startsWith(dono + "-")) continue;
    const r = await st.get("p-" + p.id, { type: "json" });
    if (r?.base64) imagens.push({ tipo: TIPOS_PRINT[p.tipo] || "Outro", mediaType: r.mediaType, base64: r.base64 });
  }
  return imagens;
}
