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
    lines: Array<{
        productId: string;
        quantity: number;
        type?: "purchased" | "gift";
    }>;
    allocate?: boolean;
};
export type ShippingLabel = {
    carrierName: "SimulatedCarrier";
    tracking: string;
    labelUrl: string;
};
export declare function serviceToken(): string;
export declare function serviceHeaders(extra?: HeadersInit): HeadersInit;
/**
 * Throws unless the request carries the shared service token.
 *
 * SERVICE_TOKEN_PREVIOUS is also accepted when set, so a token can be rotated
 * without an outage. A deployed service with no token refuses every request.
 * Without a token, only local development is open.
 */
export declare function requireServiceToken(req: {
    headers: {
        get(name: string): string | null;
    };
}): void;
export declare function warehouseBaseUrl(): string;
export declare function notifyBaseUrl(): string;
export declare function channelsBaseUrl(): string;
export declare function shippingBaseUrl(): string;
export declare function mcpBaseUrl(): string;
export declare function shopBaseUrl(): string;
export declare function serviceJson<T>(url: string, init?: RequestInit): Promise<T>;
//# sourceMappingURL=index.d.ts.map