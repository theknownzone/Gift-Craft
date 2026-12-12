/* The old split ticket/tix implementations are gone; every voucher now renders
   the shared VoucherTicket. This alias keeps older imports working. */
export { VoucherTicket as CardTile } from './VoucherTicket'
export type { VoucherTicketProps as CardTileProps } from './VoucherTicket'
