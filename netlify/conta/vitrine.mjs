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

// ─── Avaliações do Google pelo link do perfil (Google Maps / Perfil da Empresa) ───
const HOSTS_GOOGLE = /^(maps\.app\.goo\.gl|goo\.gl|g\.page|g\.co|share\.google|maps\.google\.[a-z.]+|(www\.)?google\.[a-z.]+)$/i;
export const googleAtivo = () => !!(Netlify.env.get("GOOGLE_PLACES_API_KEY") || "").trim();

export function googleValido(link) {
  let u;
  try { u = new URL(/^https?:\/\//i.test(link) ? link : "https://" + String(link || "").trim()); } catch { return null; }
  if (!HOSTS_GOOGLE.test(u.hostname)) return null;
  return u.toString();
}

// Segue os redirecionamentos do link curto e extrai nome, coordenadas e busca.
export function pistasDoLink(url) {
  const u = new URL(url), p = decodeURIComponent(u.pathname).replace(/\+/g, " ");
  const nome = (p.match(/\/maps\/place\/([^/]+)/) || [])[1] || "";
  const at = p.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  const d3 = (url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || []);
  const la = d3[1] || (at && at[1]), lo = d3[2] || (at && at[2]);
  const lat = la ? Number(la) : NaN, lng = lo ? Number(lo) : NaN;
  const q = u.searchParams.get("q") || u.searchParams.get("query") || "";
  return { nome: nome.trim(), busca: (nome || q).trim(), lat: Number.isFinite(lat) ? lat : null, lng: Number.isFinite(lng) ? lng : null };
}

async function resolverLink(url) {
  let atual = url;
  for (let i = 0; i < 6; i++) {
    const r = await fetch(atual, { redirect: "manual", headers: { "user-agent": "Mozilla/5.0 (compatible; KA-Diagnostico/1.0)" } });
    const loc = r.headers.get("location");
    if (r.status >= 300 && r.status < 400 && loc) { atual = new URL(loc, atual).toString(); continue; }
    return atual;
  }
  return atual;
}

export async function lerGoogle(link) {
  const chave = (Netlify.env.get("GOOGLE_PLACES_API_KEY") || "").trim();
  const alvo = googleValido(link);
  if (!alvo) return { erro: "o link não é do Google" };
  if (!chave) return { erro: "a leitura do Google ainda não está ativada" };
  try {
    const final = await resolverLink(alvo);
    const pista = pistasDoLink(final);
    if (!pista.busca) return { erro: "não foi possível identificar a empresa no link" };
    const corpo = { textQuery: pista.busca, languageCode: "pt-BR", regionCode: "BR", pageSize: 1 };
    if (pista.lat !== null) corpo.locationBias = { circle: { center: { latitude: pista.lat, longitude: pista.lng }, radius: 1500 } };
    const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: { "content-type": "application/json", "X-Goog-Api-Key": chave, "X-Goog-FieldMask": "places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.reviews" },
      body: JSON.stringify(corpo),
    });
    if (!r.ok) { console.error("Google Places", r.status, (await r.text()).slice(0, 300)); return { erro: "o Google não respondeu" }; }
    const lugar = ((await r.json()).places || [])[0];
    if (!lugar) return { erro: "a empresa não foi encontrada no Google" };
    return {
      nome: lugar.displayName?.text || pista.nome, endereco: lugar.formattedAddress || "",
      nota: lugar.rating ?? null, total: lugar.userRatingCount ?? 0,
      avaliacoes: (lugar.reviews || []).slice(0, 5).map((a) => ({ nota: a.rating, quando: a.relativePublishTimeDescription || "", texto: String(a.originalText?.text || a.text?.text || "").slice(0, 900) })),
    };
  } catch (e) {
    console.error("Google", e);
    return { erro: "não foi possível ler o Google" };
  }
}
