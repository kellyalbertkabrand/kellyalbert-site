// Diagnóstico Completo de Marca: diz à página do teste se a venda está ativa (link do checkout da Hotmart).
import { json } from "../conta/base.mjs";
export default async () => json({ checkout: Netlify.env.get("DIAGNOSTICO_CHECKOUT") || "" });
export const config = { path: "/api/conta/config" };
