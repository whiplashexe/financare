const rupiah = new Intl.NumberFormat('id-ID', {
	style: 'currency',
	currency: 'IDR',
	maximumFractionDigits: 0
});

export const formatMoney = ({ amount, hidden = false }: { amount: number; hidden?: boolean }) =>
	hidden ? 'Rp ******' : rupiah.format(amount);

export const greeting = (date = new Date()) => {
	const hour = date.getHours();
	if (hour >= 5 && hour < 12) return 'Good Morning';
	if (hour >= 12 && hour < 18) return 'Good Afternoon';
	return 'Good Evening';
};
