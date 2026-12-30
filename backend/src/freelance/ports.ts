/**
 * External integration ports for U FREELANCING POC.
 * Keep payment & chat adapters behind explicit interfaces so providers can plug in later.
 */
export interface PaymentStatusView {
  provider: 'NONE';
  simulated: true;
  status: 'SIMULATED_NOT_PAID';
  label: string;
}

export const paymentStatusOf = (): PaymentStatusView => ({
  provider: 'NONE',
  simulated: true,
  status: 'SIMULATED_NOT_PAID',
  label: 'Simulated — no money is moved',
});

export interface ChatContextLink {
  available: boolean;
  simulated: boolean;
  contextType:
    | 'PROFILE'
    | 'SERVICE'
    | 'PROJECT'
    | 'PROPOSAL'
    | 'HIRING_REQUEST'
    | 'QUOTATION'
    | 'ENGAGEMENT';
  contextId: string;
  to: string;
  label: string;
}

export const chatPreviewLink = (
  contextType: ChatContextLink['contextType'],
  contextId: string,
  extra?: { peerId?: string | null; title?: string | null },
): ChatContextLink => {
  const params = new URLSearchParams({ context: contextType, id: contextId });
  if (extra?.peerId) params.set('peer', extra.peerId);
  if (extra?.title) params.set('title', extra.title);
  return {
    available: true,
    simulated: false,
    contextType,
    contextId,
    to: `/chat?${params.toString()}`,
    label: 'Message in U Chat',
  };
};
