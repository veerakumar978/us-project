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
): ChatContextLink => ({
  available: true,
  simulated: false,
  contextType,
  contextId,
  to: `/chat?context=${encodeURIComponent(contextType)}&id=${encodeURIComponent(contextId)}`,
  label: 'Message in U Chat',
});
