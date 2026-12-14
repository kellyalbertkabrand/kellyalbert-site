// Testa no site publicado: aviso da Hotmart (compra aprovada) → primeiro acesso com o código da compra → área → reembolso bloqueia.
// Uso: node scripts/testar-contas.mjs https://kellyalbert.com.br HOTTOK
const [base = "https://kellyalbert.com.br", hottok = ""] = process.argv.slice(2);
const email = "teste-hotmart-" + Date.now() + "@exemplo.com", transacao = "HP" + Date.now();
const post = (p, b, h = {}) => fetch(base + p, { method: "POST", headers: { "content-type": "application/json", ...h }, body: JSON.stringify(b) }).then(async (r) => [r.status, await r.json().catch(() => ({}))]);
const aviso = (event) => ({ event, version: "2.0.0", data: { product: { id: 0, name: "Diagnóstico Completo de Marca" }, buyer: { email, name: "Teste Hotmart", checkout_phone: "51999999999" }, purchase: { transaction: transacao, status: "APPROVED" } } });
console.log("aviso sem hottok:", ...(await post("/api/hotmart/webhook", aviso("PURCHASE_APPROVED"))));
console.log("compra aprovada:", ...(await post("/api/hotmart/webhook", aviso("PURCHASE_APPROVED"), { "x-hotmart-hottok": hottok })));
console.log("entrar antes da senha:", ...(await post("/api/conta/entrar", { email, senha: "qualquer1" })));
console.log("primeiro acesso com código errado:", ...(await post("/api/conta/primeiro-acesso", { email, transacao: "HP000000", senha: "segredo123" })));
const [s, d] = await post("/api/conta/primeiro-acesso", { email, transacao, senha: "segredo123" });
console.log("primeiro acesso certo:", s, JSON.stringify(d.conta));
const eu = await fetch(base + "/api/conta/eu", { headers: { authorization: "Bearer " + d.token } }).then((r) => r.json());
console.log("área:", JSON.stringify(eu));
console.log("reembolso:", ...(await post("/api/hotmart/webhook", aviso("PURCHASE_REFUNDED"), { "x-hotmart-hottok": hottok })));
const eu2 = await fetch(base + "/api/conta/eu", { headers: { authorization: "Bearer " + d.token } }).then((r) => r.json());
console.log("depois do reembolso:", eu2.acesso?.situacao);
console.log("cadastro pelo teste:", ...(await post("/api/conta/criar", { nome: "Teste Cadastro", email: "teste-cad-" + Date.now() + "@exemplo.com", whatsapp: "51999999999", senha: "segredo123" })));
