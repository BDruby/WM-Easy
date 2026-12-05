const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const PUBLIC_DIR = path.join(process.cwd(), 'public');
const IMAGES_DIR = path.join(PUBLIC_DIR, 'images');

const REQUIRED_PRODUCTS = [
  'glass-wool-blanket.webp',
  'high-temperature-glass-wool-board.webp',
  'mlex-ikia-glass-wool-board.webp',
  'mlex-glass-wool-blanket.webp',
  'laminating-glass-wool.webp',
  'class-1-rubber-foam.webp',
  'class-0-mlex-rubber-foam-sheet.webp',
  'cryogenic-rubber-foam.webp',
  'foil-clad-rubber-foam.webp',
  'self-adhesive-products.webp',
  'other-products.webp',
  'non-combustible-class-b1-xps.webp',
  'double-slotted-extruded-polystyrene-sheet.webp',
  'glass-wool-pipe.webp',
  'curtain-wall-fireproof-rock-wool-panel.webp',
  'custom-valve-flange-insulation-jacket.webp',
  'silica-aerogel-thermal-insulation-blanket.webp',
  'refractory-ceramic-fiber-blanket-1260-1430.webp',
];

const REQUIRED_ASSETS = [
  'home/factory-lab-verification.webp',
  'banners/glass-wool-hero.webp',
  'banners/rubber-foam-hero.webp',
  'banners/acoustic-hero.webp',
  'product-default.webp',
  'news-default.webp',
  'og-cover.jpg',
];

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(webp|jpe?g|png)$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

function isSvgTextBuffer(buf) {
  const head = buf.slice(0, 256).toString('utf8').trimStart().toLowerCase();
  return head.startsWith('<svg') || head.startsWith('<?xml');
}

async function verifyAndOptimizeAssets() {
  const shouldOptimize = process.argv.includes('--optimize');
  const files = walkFiles(IMAGES_DIR);
  const logoPath = path.join(PUBLIC_DIR, 'logo.png');
  if (fs.existsSync(logoPath)) {
    files.push(logoPath);
  }

  let errors = 0;
  let optimizedCount = 0;

  for (const filePath of files) {
    const rel = path.relative(PUBLIC_DIR, filePath);
    const buf = fs.readFileSync(filePath);
    if (isSvgTextBuffer(buf)) {
      console.error(`FAIL [SVG-IN-RASTER]: ${rel} contains SVG/XML markup!`);
      errors++;
      continue;
    }

    try {
      const meta = await sharp(buf).metadata();
      const expectedExt = path.extname(filePath).toLowerCase();
      if (
        (expectedExt === '.webp' && meta.format !== 'webp') ||
        ((expectedExt === '.jpg' || expectedExt === '.jpeg') && meta.format !== 'jpeg') ||
        (expectedExt === '.png' && meta.format !== 'png')
      ) {
        console.error(`FAIL [FORMAT-MISMATCH]: ${rel} is ${meta.format} (expected ${expectedExt})`);
        errors++;
        continue;
      }

      if (shouldOptimize) {
        let pipeline = sharp(buf).rotate();
        if (expectedExt === '.webp') {
          pipeline = pipeline.webp({ quality: 84, effort: 4 });
        } else if (expectedExt === '.jpg' || expectedExt === '.jpeg') {
          pipeline = pipeline.jpeg({ quality: 86, mozjpeg: true });
        } else if (expectedExt === '.png') {
          pipeline = pipeline.png({ compressionLevel: 9 });
        }
        const out = await pipeline.toBuffer();
        if (out.length < buf.length || meta.exif) {
          fs.writeFileSync(filePath, out);
          optimizedCount++;
        }
      }

      console.log(`OK ${rel} (${meta.format}, ${meta.width}x${meta.height}, ${Math.round(buf.length / 1024)} KB)`);
    } catch (err) {
      console.error(`FAIL [CORRUPT]: ${rel} -> ${err.message}`);
      errors++;
    }
  }

  for (const p of REQUIRED_PRODUCTS) {
    const full = path.join(IMAGES_DIR, 'products', p);
    if (!fs.existsSync(full)) {
      console.error(`MISSING REQUIRED PRODUCT IMAGE: public/images/products/${p}`);
      errors++;
    }
  }

  for (const a of REQUIRED_ASSETS) {
    const full = path.join(IMAGES_DIR, a);
    if (!fs.existsSync(full)) {
      console.error(`MISSING REQUIRED ASSET: public/images/${a}`);
      errors++;
    }
  }

  if (!fs.existsSync(logoPath)) {
    console.error('MISSING REQUIRED ASSET: public/logo.png');
    errors++;
  }

  if (shouldOptimize) {
    console.log(`Optimized/stripped EXIF on ${optimizedCount} files.`);
  }

  if (errors > 0) {
    console.error(`Asset verification failed with ${errors} error(s).`);
    process.exit(1);
  }
  console.log(`All ${files.length} raster assets verified clean!`);
}

verifyAndOptimizeAssets().catch((err) => {
  console.error(err);
  process.exit(1);
});
