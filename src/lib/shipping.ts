export interface ShippingConfig {
  shippingFee: number;
  freeShippingThreshold: number;
}

/**
 * Reads shipping fee rules from server environment variables, matching the
 * exact parsing logic in `calculateShippingFee` (order.service.ts).
 */
export function getServerShippingConfig(): ShippingConfig {
  const rawFee = Number(process.env.SHIPPING_FEE ?? 0);
  const shippingFee = Number.isFinite(rawFee) && rawFee > 0 ? rawFee : 0;

  const rawThreshold = Number(process.env.FREE_SHIPPING_THRESHOLD ?? 0);
  const freeShippingThreshold =
    Number.isFinite(rawThreshold) && rawThreshold > 0 ? rawThreshold : 0;

  return { shippingFee, freeShippingThreshold };
}

/**
 * Informational shipping calculator for storefront cart UI.
 * The server always recomputes final shipping and totals at checkout.
 */
export function calculateShippingFromConfig(
  subtotal: number,
  config: ShippingConfig
): number {
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return 0;
  }
  if (
    config.freeShippingThreshold > 0 &&
    subtotal >= config.freeShippingThreshold
  ) {
    return 0;
  }
  return config.shippingFee;
}
