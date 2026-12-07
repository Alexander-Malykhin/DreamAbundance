// Verified business details used only in the document head and structured data.
const cafe = {
    name: 'Мечта изобилия',
    description:
        'Кафе «Мечта изобилия» в Изобильном: кофе, бабл ти, лимонады, десерты и торты на заказ. Меню с ценами, атмосфера кафе и адрес — Колхозная ул., 1К.',
    streetAddress: 'Колхозная ул., 1К',
    city: 'Изобильный',
    country: 'RU',
    mapUrl: 'https://yandex.ru/maps/org/mechta_izobiliya/230357977461/',
};

export function normalizeSiteUrl(value = '') {
    if (!value.trim()) return '';
    const url = new URL(value);
    if (
        !['https:', 'http:'].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        url.pathname !== '/'
    ) {
        throw new Error(
            'VITE_SITE_URL must be an absolute site origin, e.g. https://your-domain.ru',
        );
    }
    return `${url.origin}/`;
}

const escape = (text) =>
    String(text)
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;');

export function createSeoHead(value) {
    const siteUrl = normalizeSiteUrl(value);
    const title = 'Мечта изобилия — кафе, бабл ти и торты на заказ в Изобильном';
    const data = {
        '@context': 'https://schema.org',
        '@type': 'CafeOrCoffeeShop',
        name: cafe.name,
        description: cafe.description,
        address: {
            '@type': 'PostalAddress',
            streetAddress: cafe.streetAddress,
            addressLocality: cafe.city,
            addressCountry: cafe.country,
        },
        hasMap: cafe.mapUrl,
        servesCuisine: ['Кофе', 'Бабл ти', 'Десерты'],
        ...(siteUrl
            ? {
                  '@id': `${siteUrl}#cafe`,
                  url: siteUrl,
                  image: `${siteUrl}social-preview.jpg`,
                  hasMenu: `${siteUrl}#menu`,
              }
            : {}),
    };
    const meta = [
        ['name', 'description', cafe.description],
        ['name', 'robots', 'index, follow, max-image-preview:large'],
        ['property', 'og:type', 'website'],
        ['property', 'og:locale', 'ru_RU'],
        ['property', 'og:site_name', cafe.name],
        ['property', 'og:title', title],
        ['property', 'og:description', cafe.description],
        ['name', 'twitter:card', 'summary_large_image'],
        ['name', 'twitter:title', title],
        ['name', 'twitter:description', cafe.description],
    ];
    if (siteUrl)
        meta.push(
            ['property', 'og:url', siteUrl],
            ['property', 'og:image', `${siteUrl}social-preview.jpg`],
            ['property', 'og:image:alt', 'Неоновая вывеска и бабл ти в кафе «Мечта изобилия»'],
            ['name', 'twitter:image', `${siteUrl}social-preview.jpg`],
        );
    return [
        `<title>${escape(title)}</title>`,
        ...meta.map(
            ([attribute, name, content]) =>
                `<meta ${attribute}="${escape(name)}" content="${escape(content)}" />`,
        ),
        ...(siteUrl ? [`<link rel="canonical" href="${escape(siteUrl)}" />`] : []),
        `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`,
    ].join('\n    ');
}
