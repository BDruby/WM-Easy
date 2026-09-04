const https = require('https');
const fs = require('fs');
const path = require('path');

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        let redirectUrl = res.headers.location;
        if (!redirectUrl.startsWith('http')) {
          redirectUrl = 'https://www.huameiworld.com' + redirectUrl;
        }
        return resolve(fetchUrl(redirectUrl));
      }
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

async function discoverAllProducts() {
  const productUrls = new Set();
  const categoryUrls = [
    'https://www.huameiworld.com/products/',
    'https://www.huameiworld.com/products/index_2.html',
    'https://www.huameiworld.com/products/index_3.html',
    'https://www.huameiworld.com/rubber-foam/',
    'https://www.huameiworld.com/rubber-foam/index_2.html',
    'https://www.huameiworld.com/glass-wool/',
    'https://www.huameiworld.com/glass-wool/index_2.html',
    'https://www.huameiworld.com/rock-wool/',
    'https://www.huameiworld.com/rock-wool/index_2.html',
    'https://www.huameiworld.com/xps-panel/',
    'https://www.huameiworld.com/xps-panel/index_2.html',
    'https://www.huameiworld.com/recommend-products/',
  ];

  console.log('Discovering product URLs across categories...');

  for (const catUrl of categoryUrls) {
    try {
      const html = await fetchUrl(catUrl);
      // Extract links like /rubber-foam/xxx.html, /glass-wool/xxx.html, /rock-wool/xxx.html, /xps-panel/xxx.html
      const regex = /href=\"(https:\/\/www\.huameiworld\.com\/(rubber-foam|glass-wool|rock-wool|xps-panel)\/[a-zA-Z0-9_-]+\.html)\"/g;
      let match;
      while ((match = regex.exec(html)) !== null) {
        const pUrl = match[1];
        if (!pUrl.includes('index_') && !pUrl.endsWith('/products.html')) {
          productUrls.add(pUrl);
        }
      }

      // Also relative links
      const relRegex = /href=\"(\/(rubber-foam|glass-wool|rock-wool|xps-panel)\/[a-zA-Z0-9_-]+\.html)\"/g;
      while ((match = relRegex.exec(html)) !== null) {
        const pUrl = 'https://www.huameiworld.com' + match[1];
        if (!pUrl.includes('index_') && !pUrl.endsWith('/products.html')) {
          productUrls.add(pUrl);
        }
      }
    } catch (e) {
      console.warn('Failed to fetch:', catUrl, e.message);
    }
  }

  const list = Array.from(productUrls);
  console.log(`Found ${list.length} total unique product pages!`);
  console.log('Sample Products:', list.slice(0, 15));

  fs.writeFileSync(path.join(__dirname, 'discovered_products.json'), JSON.stringify(list, null, 2));
}

discoverAllProducts();
