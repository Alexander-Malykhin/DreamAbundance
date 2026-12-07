const priceFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('ru-RU');

export const formatPrice = (price) => {
    return priceFormatter.format(Number(price));
};

export const formatDate = (date) => {
    if (!date) return '—';

    const parsedDate = new Date(date);

    return Number.isNaN(parsedDate.getTime()) ? '—' : dateFormatter.format(parsedDate);
};

export const getProductImage = (product) => {
    return product.images?.find((image) => image.isMain)?.path || product.images?.[0]?.path || null;
};
