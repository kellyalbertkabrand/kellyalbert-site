// Confere no site publicado se a venda do Diagnóstico Completo está ativa.
const base = process.argv[2] || "https://kellyalbert.com.br";
console.log("config:", JSON.stringify(await fetch(base + "/api/conta/config").then((r) => r.json())));
const p = await fetch(base + "/valorpercebido/").then((r) => r.text());
console.log("teste tem campo de senha e prévia:", p.includes("rx-senha"), p.includes("previaHtml"));
console.log("área do cliente:", (await fetch(base + "/meudiagnostico/")).status);
const h = await fetch(base + "/api/hotmart/webhook", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
console.log("webhook sem chave:", h.status);
