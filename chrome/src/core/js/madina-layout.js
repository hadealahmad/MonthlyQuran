/**
 * Madina Mushaf 15-Line Layout Engine
 * Conforms to the standard King Fahd Complex (1405 AH Old Madina Mushaf)
 * Pure text-based layout using rasm_uthmani fonts, Kashida justification, and dynamic scaling.
 */

(function (global) {
  'use strict';

  const RLM = '\u200F'; // Right-to-Left Mark for UAX #9 BiDi safety
  const BASMALAH_LIGATURE = '\uFDFD'; // ﷽

  const FONT_ANCHORS = {
    'Hafs': { lw16: 270.0, lw24: 410.0, folder: 'Hafs', cssFamily: 'Hafs' },
    'Amiri_Quran': { lw16: 270.0, lw24: 410.0, folder: 'Amiri_Quran', cssFamily: 'Amiri_Quran' },
    'me_quran': { lw16: 300.0, lw24: 450.0, folder: 'me_quran', cssFamily: 'me_quran' }
  };

  function toArabicDigits(number) {
    const hindiDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return String(number).replace(/[0-9]/g, (digit) => hindiDigits[+digit]);
  }

  function ensureRtlBidi(token) {
    return `${RLM}${token}${RLM}`;
  }

  class MadinaMushafEngine {
    constructor() {
      this.fontFamily = 'Hafs';
      this.fontSize = 16;
      this.manifestCache = new Map();
      this.shardCache = new Map();
      this.datasetName = 'Madina05-Hafs-16px';
      this.manifest = null;
      this.lineWidth = 270;
      this.stretchScale = 1.0;
      this.surahs = [];
      this.isInitialized = false;
    }

    interpolateFontGeometry(fontKey, requestedSize) {
      const config = FONT_ANCHORS[fontKey] || FONT_ANCHORS['Hafs'];
      const lw16 = config.lw16;
      const lw24 = config.lw24;
      const requestedNumber = parseFloat(requestedSize);

      const anchorSize = requestedNumber >= 20 ? 24 : 16;
      const anchorLineWid = anchorSize === 24 ? lw24 : lw16;
      const datasetName = `Madina05-${config.folder}-${anchorSize}px`;

      let interpolatedLineWidth = lw16;
      let stretchScale = 1.0;

      if (requestedNumber === 16) {
        interpolatedLineWidth = lw16;
        stretchScale = 1.0;
      } else if (requestedNumber === 24) {
        interpolatedLineWidth = lw24;
        stretchScale = 1.0;
      } else {
        interpolatedLineWidth = Math.round(lw16 + ((lw24 - lw16) * (requestedNumber - 16.0)) / (24.0 - 16.0));
        stretchScale = (interpolatedLineWidth * anchorSize) / (anchorLineWid * requestedNumber);
      }

      return {
        lineWidth: interpolatedLineWidth,
        stretchScale: stretchScale,
        anchorSize: anchorSize,
        datasetName: datasetName,
        cssFamily: config.cssFamily
      };
    }

    async setFontConfig(fontKey, fontSize) {
      const prevDataset = this.datasetName;
      this.fontFamily = fontKey;
      this.fontSize = fontSize;
      const geometry = this.interpolateFontGeometry(fontKey, fontSize);
      this.lineWidth = geometry.lineWidth;
      this.stretchScale = geometry.stretchScale;
      this.datasetName = geometry.datasetName;

      if (typeof document !== 'undefined') {
        document.documentElement.style.setProperty('--quran-font-family', `'${geometry.cssFamily}', serif`);
        document.documentElement.style.setProperty('--target-line-width', `${geometry.lineWidth}px`);
        document.documentElement.style.setProperty('--quran-font-size', `${fontSize}px`);
      }

      const datasetChanged = (prevDataset !== this.datasetName);
      await this.ensureManifest(this.datasetName);
      if (datasetChanged) {
        this.initSurahsStructure(true);
        for (const [key, shard] of this.shardCache.entries()) {
          if (key.startsWith(`${this.datasetName}_`)) {
            this.hydrateShard(shard);
          }
        }
      }
    }

    _buildDbPaths(datasetName, fileName) {
      const relativePath = `core/assets/db/${datasetName}/${fileName}`;
      const paths = [];
      if (typeof chrome !== 'undefined' && chrome.runtime?.getURL) {
        try {
          // Extensions sync core/ into src/core/, so check that path before the web root path.
          paths.push(
            chrome.runtime.getURL(`src/${relativePath}`),
            chrome.runtime.getURL(relativePath)
          );
        } catch (_) {}
      }
      paths.push(
        `./${relativePath}`,
        relativePath,
        `../${relativePath}`,
        `/${relativePath}`
      );
      return paths;
    }

    async ensureManifest(datasetName = this.datasetName) {
      if (this.manifestCache.has(datasetName)) {
        this.manifest = this.manifestCache.get(datasetName);
        this.initSurahsStructure();
        this.isInitialized = true;
        return this.manifest;
      }

      const paths = this._buildDbPaths(datasetName, 'manifest.json');

      let lastError = null;
      for (const manifestPath of paths) {
        try {
          const response = await fetch(manifestPath);
          if (response.ok) {
            const data = await response.json();
            this.manifestCache.set(datasetName, data);
            this.manifest = data;
            this.initSurahsStructure();
            this.isInitialized = true;
            return data;
          }
        } catch (error) {
          lastError = error;
        }
      }

      throw new Error(`Failed to load manifest for ${datasetName}: ${lastError}`);
    }

    initSurahsStructure(force = false) {
      if (!this.manifest || !this.manifest.suras) return;
      if (!force && this.surahs && this.surahs.length === this.manifest.suras.length) {
        return;
      }
      this.surahs = this.manifest.suras.map(([name, totalAyahs]) => ({
        name: name,
        totalAyahs: totalAyahs,
        ayahs: new Array(totalAyahs).fill(null)
      }));
    }

    surahAyahToJuz(surahPosition, ayahPosition) {
      if (!this.manifest || !this.manifest.juz) return 0;
      const position = [surahPosition, Math.max(ayahPosition, 2)];
      let juzPosition = 0;
      for (let k = 0; k < this.manifest.juz.length; k++) {
        const start = this.manifest.juz[k];
        if (start[0] < position[0] || (start[0] === position[0] && start[1] <= position[1])) {
          juzPosition = k;
        } else {
          break;
        }
      }
      return juzPosition;
    }

    async loadJuzShard(juzPosition) {
      const cacheKey = `${this.datasetName}_${juzPosition}`;
      if (this.shardCache.has(cacheKey)) {
        const cached = this.shardCache.get(cacheKey);
        this.hydrateShard(cached);
        return cached;
      }

      const paddedJuz = String(juzPosition + 1).padStart(2, '0');
      const paths = this._buildDbPaths(this.datasetName, `juz-${paddedJuz}.json`);

      for (const shardPath of paths) {
        try {
          const response = await fetch(shardPath);
          if (response.ok) {
            const data = await response.json();
            this.shardCache.set(cacheKey, data);
            this.hydrateShard(data);
            return data;
          }
        } catch (_) {}
      }
      throw new Error(`Failed to load shard juz-${paddedJuz} for ${this.datasetName}`);
    }

    hydrateShard(shard) {
      if (!shard || !shard.d) return;
      for (const [surahPosition, ayahPosition, pageNumber, rawParts] of shard.d) {
        if (this.surahs[surahPosition]) {
          this.surahs[surahPosition].ayahs[ayahPosition] = {
            pageNumber: pageNumber,
            fragments: rawParts.map(item => ({ lineNumber: item.l, text: item.t, stretch: item.s }))
          };
        }
      }
    }

    async ensurePageJuz(pageNumber) {
      if (!this.manifest) {
        await this.ensureManifest(this.datasetName);
      }
      if (!this.manifest || !this.manifest.pages) return;
      const bounds = this.manifest.pages[pageNumber - 1];
      if (!bounds) return;
      const [surahFrom, ayahFrom, surahTo, ayahTo] = bounds;
      const juz1 = this.surahAyahToJuz(surahFrom, ayahFrom);
      const juz2 = this.surahAyahToJuz(surahTo, ayahTo);

      const promises = [this.loadJuzShard(juz1)];
      if (juz2 !== juz1) {
        promises.push(this.loadJuzShard(juz2));
      }
      await Promise.all(promises);

      // Preload next juz in background
      if (juz2 < 29) {
        setTimeout(() => this.loadJuzShard(juz2 + 1).catch(() => {}), 250);
      }
    }

    getJuzNumberForPage(pageNumber) {
      if (!this.manifest || !this.manifest.juz) return 1;
      let juzNumber = 1;
      for (let i = 0; i < this.manifest.juz.length; i++) {
        if (pageNumber >= this.manifest.juz[i][2]) {
          juzNumber = i + 1;
        } else {
          break;
        }
      }
      return juzNumber;
    }

    getSurahNameForPage(pageNumber) {
      if (!this.manifest || !this.manifest.pages) return 'سورة الفاتحة';
      const bounds = this.manifest.pages[pageNumber - 1];
      if (!bounds) return 'سورة الفاتحة';
      const surahPosition = bounds[0];
      return this.manifest.suras[surahPosition] ? this.manifest.suras[surahPosition][0] : '';
    }

    async renderPageData(pageNumber) {
      if (pageNumber < 1 || pageNumber > 604) {
        throw new Error(`Invalid page number: ${pageNumber}`);
      }

      await this.ensurePageJuz(pageNumber);

      const bounds = this.manifest.pages[pageNumber - 1];
      const [surahFrom, ayahFrom, surahTo, ayahTo] = bounds;

      const lines = [];
      for (let l = 1; l <= 15; l++) {
        lines.push({
          lineNumber: l,
          stretch: -1.0,
          isTitle: false,
          isBasmalah: false,
          titleText: '',
          fragments: []
        });
      }

      for (let s = surahFrom; s <= surahTo; s++) {
        const startAyah = (s === surahFrom) ? ayahFrom : 0;
        const totalSurahAyahs = this.surahs[s].ayahs.length;
        const endAyah = (s === surahTo) ? ayahTo : totalSurahAyahs - 1;

        for (let a = startAyah; a <= endAyah; a++) {
          const currentAyah = this.surahs[s].ayahs[a];
          if (!currentAyah || currentAyah.pageNumber !== pageNumber) continue;

          for (const fragment of currentAyah.fragments) {
            const lineObj = lines[fragment.lineNumber - 1];
            if (!lineObj) continue;

            if (fragment.stretch >= 0 && lineObj.stretch < 0) {
              lineObj.stretch = fragment.stretch;
            }

            const isTitleSlot = (s === 0 && a === 1) || (s > 0 && a === 0);
            if (isTitleSlot && fragment.text && fragment.text.trim().length > 0) {
              lineObj.isTitle = true;
              lineObj.titleText = fragment.text.trim();
              lineObj.stretch = -1.0;
              continue;
            }

            const isBasmalahSlot = (s > 0 && s !== 8 && a === 1);
            if (isBasmalahSlot && fragment.text && fragment.text.trim().length > 0) {
              lineObj.isBasmalah = true;
              lineObj.stretch = -1.0;
              continue;
            }

            if (fragment.text && fragment.text.length > 0) {
              const realAyahNumber = a >= 2 ? a - 1 : (s === 0 && a === 2 ? 1 : 0);
              lineObj.fragments.push({
                text: ensureRtlBidi(fragment.text),
                rawText: fragment.text,
                surahPosition: s,
                surahNumber: s + 1,
                internalAyahPosition: a,
                ayahNumber: realAyahNumber,
                stretch: fragment.stretch
              });
            }
          }
        }
      }

      return {
        pageNumber: pageNumber,
        isOdd: pageNumber % 2 !== 0,
        isSpecial: pageNumber === 1 || pageNumber === 2,
        juzNumber: this.getJuzNumberForPage(pageNumber),
        surahName: this.getSurahNameForPage(pageNumber),
        lineWidth: this.lineWidth,
        stretchScale: this.stretchScale,
        fontFamily: this.fontFamily,
        cssFamily: FONT_ANCHORS[this.fontFamily]?.cssFamily || this.fontFamily,
        lines: lines
      };
    }

    createPageDom(pageData, callbacks = {}) {
      const pageDiv = document.createElement('div');
      pageDiv.className = `mushaf-page ${pageData.isSpecial ? 'special-page' : ''}`;
      pageDiv.style.width = `${pageData.lineWidth + 36}px`;
      pageDiv.style.maxWidth = '100%';
      pageDiv.style.setProperty('--target-line-width', `${pageData.lineWidth}px`);
      pageDiv.style.setProperty('--quran-font-family', `'${pageData.cssFamily}', serif`);
      pageDiv.style.setProperty('--quran-font-size', `${this.fontSize}px`);

      // 1. Page Header (Surah name right, Juz name left)
      const headerDiv = document.createElement('div');
      headerDiv.className = 'mushaf-page-header';
      headerDiv.innerHTML = `
        <span class="mushaf-header-surah">${pageData.surahName}</span>
        <span class="mushaf-header-juz">الجزء ${toArabicDigits(pageData.juzNumber)}</span>
      `;
      pageDiv.appendChild(headerDiv);

      // 2. 15 Lines Container
      const linesContainer = document.createElement('div');
      linesContainer.className = 'mushaf-lines-container';

      for (let i = 0; i < 15; i++) {
        const lineData = pageData.lines[i] || { lineNumber: i + 1, stretch: -1, fragments: [] };
        const lineDiv = document.createElement('div');
        lineDiv.className = 'quran-line';
        lineDiv.setAttribute('data-line-number', String(i + 1));

        if (lineData.isTitle) {
          const titleFrame = document.createElement('div');
          titleFrame.className = 'surah-title-frame';
          titleFrame.innerHTML = `<span class="surah-title-text">${lineData.titleText}</span>`;
          lineDiv.appendChild(titleFrame);
        } else if (lineData.isBasmalah) {
          const lineContent = document.createElement('div');
          lineContent.className = 'line-content centered';
          lineContent.innerHTML = `<span class="basmalah-ligature">${BASMALAH_LIGATURE}</span>`;
          lineDiv.appendChild(lineContent);
        } else {
          const lineContent = document.createElement('div');
          lineContent.className = `line-content ${lineData.stretch < 0 ? 'centered' : ''}`;
          lineContent.setAttribute('data-stretch', String(lineData.stretch));

          for (let pIdx = 0; pIdx < lineData.fragments.length; pIdx++) {
            const fragment = lineData.fragments[pIdx];
            const span = document.createElement('span');
            span.className = 'quran-part';
            span.setAttribute('data-surah-number', String(fragment.surahNumber));
            span.setAttribute('data-ayah-number', String(fragment.ayahNumber));
            span.setAttribute('data-internal-ayah', String(fragment.internalAyahPosition));

            // Tokenize fragment into words and whitespace for word-level reading tracking
            const tokens = fragment.text.split(/(\s+)/);
            for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
              const token = tokens[tIdx];
              if (token.trim().length > 0) {
                const wordSpan = document.createElement('span');
                wordSpan.className = 'quran-word';
                wordSpan.textContent = token;
                wordSpan.setAttribute('data-surah-number', String(fragment.surahNumber));
                wordSpan.setAttribute('data-ayah-number', String(fragment.ayahNumber));
                wordSpan.setAttribute('data-internal-ayah', String(fragment.internalAyahPosition));
                span.appendChild(wordSpan);
              } else if (token.length > 0) {
                span.appendChild(document.createTextNode(token));
              }
            }

            if (fragment.ayahNumber > 0) {
              if (callbacks.onAyahHover) {
                span.addEventListener('mouseenter', () => callbacks.onAyahHover(fragment.surahNumber, fragment.ayahNumber));
              }
              if (callbacks.onAyahUnhover) {
                span.addEventListener('mouseleave', () => callbacks.onAyahUnhover());
              }
              if (callbacks.onAyahClick) {
                span.addEventListener('click', (e) => callbacks.onAyahClick(fragment.surahNumber, fragment.ayahNumber, e));
              }
              if (callbacks.onAyahDblClick) {
                span.addEventListener('dblclick', (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  callbacks.onAyahDblClick(fragment.surahNumber, fragment.ayahNumber, e);
                });
              }
            }

            lineContent.appendChild(span);
          }

          lineDiv.appendChild(lineContent);
        }

        linesContainer.appendChild(lineDiv);
      }
      pageDiv.appendChild(linesContainer);

      // 3. Page Footer
      const footerDiv = document.createElement('div');
      footerDiv.className = 'mushaf-page-footer';
      footerDiv.innerHTML = `<span>${toArabicDigits(pageData.pageNumber)}</span>`;
      pageDiv.appendChild(footerDiv);

      return pageDiv;
    }

    measureAndJustifyLines(pageDom, pageData) {
      const viewportEl = pageDom.closest('.mushaf-viewport') || pageDom.parentElement;
      const availableViewportWidth = viewportEl
        ? Math.max(250, viewportEl.clientWidth - 16)
        : (typeof window !== 'undefined' ? Math.max(250, window.innerWidth - 16) : pageData.lineWidth + 36);

      const targetWidth = Math.min(pageData.lineWidth, availableViewportWidth - 36);
      const widthRatio = targetWidth / pageData.lineWidth;

      pageDom.style.width = `${targetWidth + 36}px`;
      pageDom.style.setProperty('--target-line-width', `${targetWidth}px`);

      const stretchScale = pageData.stretchScale;
      const lineElements = pageDom.querySelectorAll('.quran-line');

      lineElements.forEach((lineEl, index) => {
        const lineData = pageData.lines[index];
        if (!lineData || lineData.isTitle) {
          return;
        }

        const lineContent = lineEl.querySelector('.line-content');
        if (!lineContent) return;

        lineContent.style.fontFamily = `var(--quran-font-family)`;
        lineContent.style.fontSize = `var(--quran-font-size)`;
        lineContent.style.transform = 'none';

        const measuredWidth = lineContent.scrollWidth;
        if (measuredWidth <= 0) return;

        if (lineData.isBasmalah || lineData.stretch < 0) {
          if (measuredWidth > targetWidth) {
            const fitScale = targetWidth / measuredWidth;
            lineContent.style.transformOrigin = '50% 0%';
            lineContent.style.transform = `scaleX(${fitScale.toFixed(4)})`;
          }
          return;
        }

        const requestedScale = lineData.stretch * stretchScale * widthRatio;

        let effectiveScale = requestedScale;
        if ((measuredWidth * requestedScale) > (targetWidth + 0.5)) {
          effectiveScale = targetWidth / measuredWidth;
        }

        lineContent.style.transformOrigin = '100% 0%';
        lineContent.style.transform = `scaleX(${effectiveScale.toFixed(4)})`;
      });
    }

    getAyahFullText(surahNumber, ayahNumber) {
      const surahPosition = surahNumber - 1;
      const surah = this.surahs[surahPosition];
      if (!surah) return { text: '', surahName: '', surahNumber, ayahNumber };

      const internalAyahPosition = (surahPosition === 0) ? ayahNumber + 1 : ayahNumber + 1;
      const currentAyah = surah.ayahs[internalAyahPosition];
      if (!currentAyah) return { text: '', surahName: surah.name, surahNumber, ayahNumber };

      const fullText = currentAyah.fragments.map(p => p.text.trim()).filter(Boolean).join(' ');
      return {
        text: fullText,
        surahName: surah.name,
        surahNumber: surahNumber,
        ayahNumber: ayahNumber,
        pageNumber: currentAyah.pageNumber
      };
    }
  }

  const defaultEngine = new MadinaMushafEngine();
  global.MadinaMushafEngine = MadinaMushafEngine;
  global.MadinaLayout = defaultEngine;

})(typeof window !== 'undefined' ? window : global);
