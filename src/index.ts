import { createHash, timingSafeEqual } from "node:crypto";

export type WarehouseCatalogItem = {
  id: string;
  sku: string;
  barcode: string;
  description: string;
  category: string;
  recommendedAge: string | null;
  consumerPrice: string;
  available: number;
  sizeClass: string;
};

export type WarehouseOrderRequest = {
  channelName?: string;
  type: "standard" | "same_day";
  priceTier: "consumer" | "store";
  notes?: string | null;
  deliveryMethod?: "courier" | "store_run" | "self_pickup";
  recipientName: string;
  recipientPhone: string;
  shipStreet: string;
  shipHouseNumber?: string;
  shipCity: string;
  lines: Array<{ productId: string; quantity: number; type?: "purchased" | "gift" }>;
  allocate?: boolean;
};

export type ShippingLabel = {
  carrierName: "SimulatedCarrier";
  tracking: string;
  labelUrl: string;
};

export function serviceToken(): string {
  return process.env.SERVICE_TOKEN?.trim() ?? "";
}

export function serviceHeaders(extra?: HeadersInit): HeadersInit {
  const token = serviceToken();
  return {
    "content-type": "application/json",
    ...(token ? { "x-service-token": token } : {}),
    ...(extra ?? {}),
  };
}

/** Render sets RENDER on every service, so a missing NODE_ENV cannot open a deployed one. */
function isDeployed(): boolean {
  return process.env.NODE_ENV === "production" || Boolean(process.env.RENDER);
}

/** Compares digests, so the time taken does not depend on the token or its length. */
function sameToken(received: string, expected: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(received), digest(expected));
}

/**
 * Throws unless the request carries the shared service token.
 *
 * SERVICE_TOKEN_PREVIOUS is also accepted when set, so a token can be rotated
 * without an outage. A deployed service with no token refuses every request.
 * Without a token, only local development is open.
 */
export function requireServiceToken(req: { headers: { get(name: string): string | null } }): void {
  const accepted = [serviceToken(), process.env.SERVICE_TOKEN_PREVIOUS?.trim() ?? ""].filter(Boolean);
  if (accepted.length === 0 && !isDeployed()) return;
  const received = req.headers.get("x-service-token") ?? "";
  const matches = accepted.map((token) => sameToken(received, token));
  if (!matches.includes(true)) {
    throw new Error("Invalid or missing service token");
  }
}

export function warehouseBaseUrl(): string {
  return (process.env.WAREHOUSE_URL ?? "http://127.0.0.1:3000").replace(/\/$/, "");
}

export function notifyBaseUrl(): string {
  return (process.env.NOTIFY_URL ?? "http://127.0.0.1:3010").replace(/\/$/, "");
}

export function channelsBaseUrl(): string {
  return (process.env.CHANNELS_URL ?? "http://127.0.0.1:3011").replace(/\/$/, "");
}

export function shippingBaseUrl(): string {
  return (process.env.SHIPPING_URL ?? "http://127.0.0.1:3012").replace(/\/$/, "");
}

export function mcpBaseUrl(): string {
  return (process.env.MCP_URL ?? "http://127.0.0.1:3013").replace(/\/$/, "");
}

export function shopBaseUrl(): string {
  return (process.env.SHOP_URL ?? process.env.NEXT_PUBLIC_SHOP_URL ?? "http://127.0.0.1:3001").replace(
    /\/$/,
    "",
  );
}

export async function serviceJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { ...serviceHeaders(), ...(init?.headers ?? {}) },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error ?? `${url} ${response.status}`);
  return data;
}
