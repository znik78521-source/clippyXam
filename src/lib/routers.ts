export type RouterId = "openrouter" | "groq" | "teamorouter" | "freellmapi";
export type FreeLLMAPIInstance = "desktop" | "server";
export interface RouterModel {
  id: string;
  name: string;
  group?: "fast" | "reserve";
}
export const ROUTERS: { id: RouterId; name: string }[] = [
  { id: "openrouter", name: "OpenRouter — бесплатные модели" },
  { id: "groq", name: "Groq — только аккаунт Free" },
  { id: "teamorouter", name: "TeamoRouter — платный, по тарифу" },
  { id: "freellmapi", name: "FreeLLMAPI — локальный gateway" },
];
export const ROUTER_MODELS: Record<Exclude<RouterId, "openrouter" | "freellmapi">, RouterModel[]> = {
  // Official Groq docs list these API model IDs, but do not guarantee that each
  // is enabled on every Free account. The app cannot inspect billing tier; the
  // user must keep the account on Free and verify current model availability.
  // No cross-provider fallback or automatic plan upgrade is ever requested.
  groq: [
    { id: "openai/gpt-oss-20b", name: "GPT-OSS 20B — проверь доступность Free" },
    { id: "openai/gpt-oss-120b", name: "GPT-OSS 120B — проверь доступность Free" },
    { id: "openai/gpt-oss-safeguard-20b", name: "GPT-OSS Safeguard 20B — проверь доступность Free" },
    { id: "qwen/qwen3.8-27b", name: "Qwen 3.8 27B — проверь доступность Free" },
  ],
  // TeamoRouter is pay-as-you-go. This ID contains "free", but its advertised
  // promotion is discounted, not zero-priced. Never treat it as free.
  teamorouter: [
    { id: "deepseek-v4-flash-free", name: "DeepSeek V4 Flash Free (проверяй цену; может тарифицироваться)" },
  ],
};
export function routerModelAllowed(router: RouterId, model: string) {
  if (router === "openrouter")
    return model === "openrouter/free" || /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_./-]+:free$/.test(model);
  if (router === "freellmapi")
    return model.length <= 160 && /^(?![a-zA-Z][a-zA-Z0-9+.-]*:\/\/)[a-zA-Z0-9][a-zA-Z0-9_.:/-]*$/.test(model);
  return ROUTER_MODELS[router].some((entry) => entry.id === model);
}
export const ROUTER_ENDPOINTS: Record<Exclude<RouterId, "freellmapi">, string> = {
  openrouter: "https://openrouter.ai/api/v1",
  groq: "https://api.groq.com/openai/v1",
  teamorouter: "https://api.teamorouter.com/v1",
};
export const FREELLMAPI_ENDPOINTS: Record<FreeLLMAPIInstance, string> = {
  desktop: "http://127.0.0.1:31415/v1",
  server: "http://127.0.0.1:3001/v1",
};
export function routerEndpoint(router: RouterId, instance: FreeLLMAPIInstance = "desktop") {
  return router === "freellmapi"
    ? FREELLMAPI_ENDPOINTS[instance]
    : ROUTER_ENDPOINTS[router];
}
