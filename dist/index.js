import { createHash, timingSafeEqual } from "node:crypto";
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
/** Render sets RENDER on every service, so a missing NODE_ENV cannot open a deployed one. */
function isDeployed() {
    return process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);
}
/** Compares digests, so the time taken does not depend on the token or its length. */
function sameToken(received, expected) {
    const digest = (value) => createHash("sha256").update(value).digest();
    return timingSafeEqual(digest(received), digest(expected));
}
/**
 * Throws unless the request carries the shared service token.
 *
 * SERVICE_TOKEN_PREVIOUS is also accepted when set, so a token can be rotated
 * without an outage. A deployed service with no token refuses every request.
 * Without a token, only local development is open.
 */
export function requireServiceToken(req) {
    const accepted = [serviceToken(), process.env.SERVICE_TOKEN_PREVIOUS?.trim() ?? ""].filter(Boolean);
    if (accepted.length === 0 && !isDeployed())
        return;
    const received = req.headers.get("x-service-token") ?? "";
    const matches = accepted.map((token) => sameToken(received, token));
    if (!matches.includes(true)) {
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