const fs = require('fs');

global.fetch = async (url) => {
  const cleanUrl = url.replace(/^\.\//, '');
  if (fs.existsSync(cleanUrl)) {
    return {
      ok: true,
      json: async () => JSON.parse(fs.readFileSync(cleanUrl, 'utf8'))
    };
  }
  return { ok: false, status: 404 };
};

global.document = {
  documentElement: {
    style: { setProperty: () => {} }
  },
  createTextNode: (text) => ({ textContent: text, text: text }),
  createElement: (tag) => {
    return {
      tagName: tag,
      className: '',
      style: { setProperty: () => {} },
      attributes: {},
      children: [],
      setAttribute(k, v) { this.attributes[k] = v; },
      appendChild(c) { this.children.push(c); },
      querySelectorAll: () => [],
      addEventListener() {}
    };
  }
};

require('../core/js/madina-layout.js');

async function runValidation() {
  console.log('Testing Hafs font initialization...');
  await MadinaLayout.setFontConfig('Hafs', 16);
  if (!MadinaLayout.manifest) throw new Error('Manifest not loaded');
  console.log('Manifest title:', MadinaLayout.manifest.title);

  console.log('Testing Page 1 (Al-Fatihah)...');
  const p1 = await MadinaLayout.renderPageData(1);
  if (p1.lines.length !== 15) throw new Error('Page 1 does not have 15 lines');
  if (!p1.isSpecial) throw new Error('Page 1 should be special page');
  if (p1.surahName !== 'سورة الفاتحة') throw new Error('Page 1 surah name incorrect');
  console.log('Page 1 passed.');

  console.log('Testing Page 2 (Al-Baqarah start)...');
  const p2 = await MadinaLayout.renderPageData(2);
  if (p2.lines.length !== 15) throw new Error('Page 2 does not have 15 lines');
  if (!p2.lines[0].isTitle) throw new Error('Page 2 line 1 should be Surah title');
  if (!p2.lines[1].isBasmalah) throw new Error('Page 2 line 2 should be Basmalah');
  console.log('Page 2 passed: title and basmalah correctly placed.');

  console.log('Testing Page 187 (At-Tawbah start - no basmalah)...');
  const p187 = await MadinaLayout.renderPageData(187);
  if (p187.lines.length !== 15) throw new Error('Page 187 does not have 15 lines');
  if (!p187.lines[0].isTitle) throw new Error('Page 187 line 1 should be At-Tawbah title');
  if (p187.lines[1].isBasmalah) throw new Error('Page 187 should NOT have Basmalah');
  console.log('Page 187 passed: At-Tawbah has title and no basmalah.');

  console.log('Testing DOM Generation...');
  const dom = MadinaLayout.createPageDom(p2);
  if (!dom.className.includes('mushaf-page')) throw new Error('DOM root does not have mushaf-page class');
  console.log('DOM Generation passed.');

  console.log('All Madina Layout Engine checks passed successfully!');
}

runValidation().catch((err) => {
  console.error('❌ Check failed:', err);
  process.exit(1);
});
