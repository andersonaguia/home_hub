export const channelKinds = ['telegram'] as const;
export type ChannelKind = (typeof channelKinds)[number];
