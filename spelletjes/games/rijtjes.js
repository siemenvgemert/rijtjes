// Rijtjes heeft een eigen pagina, een map hoger.
game({
  id: 'rijtjes', name: 'rijtjes', href: '../',
  bg: '#03193d', fg: '#fff3dc',
  art: `<g font-family="Helvetica Neue, Arial, sans-serif" font-weight="900" font-size="34" letter-spacing="-2" text-anchor="middle">${
    [['7', '#d83215'], ['8', '#d83215'], ['9', '#d83215']].map(([n, c], i) => `<g transform="translate(${128 + i * 66} 34)"><rect width="60" height="80" rx="8" fill="#fff3dc"/><text x="29" y="46" fill="${c}">${n}</text><circle cx="30" cy="62" r="5" fill="${c}"/></g>`).join('')}</g>`,
});
