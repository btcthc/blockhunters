// Telegram Stars (XTR) — ПОДГОТОВЛЕНО, ВЫКЛЮЧЕНО до решения владельца (30.11.2026).
// Как включить: 1) владелец решает, что продаём (ниже — черновик); 2) бот-хаб создаёт ссылки счетов
// createInvoiceLink(currency="XTR", provider_token="", prices=[{label, amount}]) и отвечает на pre_checkout_query;
// 3) ссылки вписать в invoice, enabled: true. Купленное засчитывается по successful_payment в хабе (не в браузере).
export const STARS = {
  enabled: false,
  items: [
    { id: 'skin_gold', ru: 'Золотой ховерборд', en: 'Golden hoverboard', stars: 50, invoice: '' },
    { id: 'season_pass', ru: 'Пропуск сезона', en: 'Season pass', stars: 150, invoice: '' },
  ],
};
// открыть счёт; callback(status): 'paid' | 'cancelled' | 'failed' | 'pending'
export function buy(tg, item, callback) {
  if (!STARS.enabled || !item?.invoice || !tg?.openInvoice) return false;
  tg.openInvoice(item.invoice, (status) => callback?.(status));
  return true;
}
