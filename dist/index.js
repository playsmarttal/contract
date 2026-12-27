export function serviceToken() {
    return process.env.SERVICE_TOKEN?.trim() ?? "";
}
export function serviceHeaders(extra) {
    const token = serviceToken();
    return {
        "content-type": "application/json",
        ...(token ? { "x-service-token": token } : {}),
        ...(extra ?? {}),
    };
}
export function requireServiceToken(req) {
    const expected = serviceToken();
    if (!expected)
        return;
    if (req.headers.get("x-service-token") !== expected) {
        throw new Error("Invalid or missing service token");
    }
}
export function warehouseBaseUrl() {
    return (process.env.WAREHOUSE_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
}
export function notifyBaseUrl() {
    return (process.env.NOTIFY_URL ?? "http://127.0.0.1:3010").replace(/\/$/, "");
}
export function channelsBaseUrl() {
    return (process.env.CHANNELS_URL ?? "http://127.0.0.1:3011").replace(/\/$/, "");
}
export function shippingBaseUrl() {
    return (process.env.SHIPPING_URL ?? "http://127.0.0.1:3012").replace(/\/$/, "");
}
export function mcpBaseUrl() {
    return (process.env.MCP_URL ?? "http://127.0.0.1:3013").replace(/\/$/, "");
}
export function shopBaseUrl() {
    return (process.env.SHOP_URL ?? process.env.NEXT_PUBLIC_SHOP_URL ?? "http://127.0.0.1:3001").replace(/\/$/, "");
}
export async function serviceJson(url, init) {
    const response = await fetch(url, {
        ...init,
        headers: { ...serviceHeaders(), ...(init?.headers ?? {}) },
    });
    const data = (await response.json().catch(() => ({})));
    if (!response.ok)
        throw new Error(data.error ?? `${url} ${response.status}`);
    return data;
}
//# sourceMappingURL=index.js.map