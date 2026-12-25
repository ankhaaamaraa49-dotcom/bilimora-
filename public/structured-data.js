(function () {
  var origin = window.location.origin || 'https://bilimora.ai.studio';
  var schema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Bilimora',
    url: origin + '/',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'All',
    inLanguage: ['ru', 'mn', 'en'],
    description:
      'Бесплатная научная энциклопедия, 3D-лаборатория, симуляторы и ИИ-наставник: 700+ открытий и 2 280 уроков на русском, монгольском и английском языках.',
    author: {
      '@type': 'Person',
      name: 'Амаржаргал',
    },
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };
  var script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(schema);
  document.head.appendChild(script);
})();
