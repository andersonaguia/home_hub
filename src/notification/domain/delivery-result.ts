export type DeliveryResult =
  | { readonly status: 'delivered'; readonly providerMessageId: string }
  | { readonly status: 'temporary_failure'; readonly reason: string }
  | { readonly status: 'permanent_failure'; readonly reason: string };
