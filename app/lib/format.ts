const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export const formatMoney = ({ amount, hidden = false }: { amount: number; hidden: boolean }) =>
  hidden ? 'Rp ******' : rupiah.format(amount);

export const toDigits = ({ text, max = 12 }: { text: string; max?: number }) =>
  text.replace(/\D/g, '').replace(/^0+/, '').slice(0, max);

export const withDots = ({ digits }: { digits: string }) =>
  digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
