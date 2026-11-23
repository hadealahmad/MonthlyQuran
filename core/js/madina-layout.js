/**
 * Madina Mushaf 15-Line Layout Engine
 * Conforms to the standard King Fahd Complex (1405 AH Old Madina Mushaf)
 * Pure text-based layout using rasm_uthmani fonts, Kashida justification, and dynamic scaling.
 */

(function (global) {
  'use strict';

  const RLM = '\u200F'; // Right-to-Left Mark for UAX #9 BiDi safety
  const BASMALAH_LIGATURE = '\uFDFD'; // ﷽
  const AYAH_MARKER_VIEWBOX = "-18.94 -425.94 1279.88 1286.88";
  const AYAH_MARKER_INNER = "<g data-part=\"fill-base\" fill-rule=\"evenodd\" style=\"fill:var(--fill-base,#fff8e7)\"><path data-contours=\"11\" d=\"M622 -97Q681 -97 737.5 -71.0Q794 -45 848 4L1075 215L848 432Q795 484 737.5 509.5Q680 535 622 535Q504 535 397 433L169 215L396 4Q506 -97 622 -97Z\"/></g><g data-part=\"fill-1\" fill-rule=\"evenodd\" style=\"fill:var(--fill-1,#f4e9bc)\"><path data-contours=\"6 15\" d=\"M447 -199V-77Q428 -66 409.5 -51.0Q391 -36 373 -20L119 215L373 456Q391 473 409.5 487.5Q428 502 447 514V634L396 596Q401 590 407.5 578.5Q414 567 419.0 556.0Q424 545 424 540L83 215L425 -104Q425 -109 419.0 -121.0Q413 -133 406.5 -144.5Q400 -156 396 -161Z M801 -196 848 -161Q841 -152 831.0 -133.0Q821 -114 821 -104L1161 215L818 540Q818 547 829.0 566.5Q840 586 848 596L801 631V511Q819 499 837.0 486.0Q855 473 871 456L1119 215L871 -20Q837 -53 801 -75Z\"/></g><g data-part=\"fill-2\" fill-rule=\"evenodd\" style=\"fill:var(--fill-2,#d6ad43)\"><path data-contours=\"1 3 7 8 13 14 18 21\" d=\"M155 -36Q178 -36 194.0 -19.5Q210 -3 210 19Q210 42 194.0 57.5Q178 73 155 73Q133 73 116.5 57.0Q100 41 100 19Q100 -3 116.5 -19.5Q133 -36 155 -36Z M557 -280V-123Q550 -121 542.0 -119.0Q534 -117 526 -115V-257Z M691 -279 722 -256V-114Q715 -116 707.0 -118.5Q699 -121 691 -123Z M155 360Q178 360 194.0 376.5Q210 393 210 415Q210 438 194.0 453.5Q178 469 155 469Q133 469 116.5 453.0Q100 437 100 415Q100 393 116.5 376.5Q133 360 155 360Z M1088 -36Q1111 -36 1127.0 -19.5Q1143 -3 1143 19Q1143 42 1127.0 57.5Q1111 73 1088 73Q1066 73 1049.5 57.0Q1033 41 1033 19Q1033 -3 1049.5 -19.5Q1066 -36 1088 -36Z M526 551Q534 553 542.0 555.5Q550 558 557 560V715L526 692Z M722 549V691L691 714V558Q708 555 722 549Z M1088 360Q1111 360 1127.0 376.5Q1143 393 1143 415Q1143 438 1127.0 453.5Q1111 469 1088 469Q1066 469 1049.5 453.0Q1033 437 1033 415Q1033 393 1049.5 376.5Q1066 360 1088 360Z\"/></g><g data-part=\"fill-3\" fill-rule=\"evenodd\" style=\"fill:var(--fill-3,#fffdf5)\"><path data-contours=\"2 4 5 9 10 12 16 17 19 20 22 23\" d=\"M502 -240V-106Q495 -102 487.0 -98.5Q479 -95 471 -91V-217Z M612 -321V-130Q605 -130 597.0 -129.5Q589 -129 581 -128V-298Z M636 -321 667 -298V-127Q652 -130 636 -130Z M746 -238 777 -215V-89Q770 -93 762.0 -97.0Q754 -101 746 -104Z M230 391 397 546Q378 591 338.0 620.0Q298 649 254 649Q210 649 182.5 626.0Q155 603 155 566Q155 532 178.0 510.5Q201 489 237 489Q265 489 282.0 504.5Q299 520 299 545Q299 566 286.0 579.0Q273 592 251 592Q236 592 227.5 584.5Q219 577 219 566Q219 545 247 545L252 521Q221 521 208.0 534.0Q195 547 195 566Q195 588 210.5 602.0Q226 616 251 616Q283 616 303.0 596.0Q323 576 323 545Q323 511 299.0 488.0Q275 465 237 465Q231 465 225.0 465.5Q219 466 214 467Q223 457 228.5 443.5Q234 430 234 415Q234 400 230 391Z M471 527Q479 532 487.0 535.5Q495 539 502 542V675L471 652Z M581 564Q589 565 597.0 565.5Q605 566 612 566V756L581 733Z M667 563V733L636 756V566Q652 566 667 563Z M777 525V650L746 673V540Q754 537 762.0 533.5Q770 530 777 525Z M1012 395Q1009 404 1009 415Q1009 444 1030 467Q1024 466 1018.5 465.5Q1013 465 1007 465Q970 465 945.5 488.0Q921 511 921 545Q921 576 941.5 596.0Q962 616 993 616Q1018 616 1033.5 602.0Q1049 588 1049 566Q1049 547 1036.0 534.0Q1023 521 993 521L998 545Q1025 545 1025 566Q1025 577 1016.5 584.5Q1008 592 993 592Q971 592 958.0 579.0Q945 566 945 545Q945 520 962.0 504.5Q979 489 1007 489Q1043 489 1066.0 510.5Q1089 532 1089 566Q1089 603 1061.5 626.0Q1034 649 990 649Q946 649 906.0 620.0Q866 591 847 546Z M230 44Q234 33 234 20Q234 -10 214 -32Q219 -31 225.0 -30.5Q231 -30 237 -30Q275 -30 299.0 -52.5Q323 -75 323 -110Q323 -141 303.0 -161.0Q283 -181 251 -181Q226 -181 210.5 -167.0Q195 -153 195 -131Q195 -111 208.0 -98.5Q221 -86 252 -86L247 -110Q219 -110 219 -131Q219 -157 251 -157Q273 -157 286.0 -144.0Q299 -131 299 -110Q299 -86 282.0 -70.0Q265 -54 237 -54Q201 -54 178.0 -75.5Q155 -97 155 -131Q155 -168 182.5 -191.0Q210 -214 254 -214Q298 -214 338.0 -185.5Q378 -157 397 -111Z M1012 40 847 -112Q866 -157 906.0 -185.5Q946 -214 990 -214Q1034 -214 1061.5 -191.0Q1089 -168 1089 -131Q1089 -97 1066.0 -75.5Q1043 -54 1007 -54Q979 -54 962.0 -70.0Q945 -86 945 -110Q945 -131 958.0 -144.0Q971 -157 993 -157Q1025 -157 1025 -131Q1025 -110 998 -110L993 -86Q1023 -86 1036.0 -98.5Q1049 -111 1049 -131Q1049 -153 1033.5 -167.0Q1018 -181 993 -181Q962 -181 941.5 -161.0Q921 -141 921 -110Q921 -75 945.5 -52.5Q970 -30 1007 -30Q1013 -30 1018.5 -30.5Q1024 -31 1030 -32Q1009 -9 1009 20Q1009 31 1012 40Z\"/></g><g data-part=\"ink-base\" fill-rule=\"evenodd\" style=\"fill:var(--ink-base,#083a3a)\"><path data-contours=\"0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23\" d=\"M616 -354 381 -180Q356 -207 322.5 -222.5Q289 -238 254 -238Q200 -238 165.5 -208.0Q131 -178 131 -131Q131 -109 139.0 -91.0Q147 -73 160 -60Q159 -60 158.0 -60.0Q157 -60 155 -60Q124 -60 100.0 -36.0Q76 -12 76 19Q76 51 99.5 74.0Q123 97 155 97Q160 97 164.5 96.5Q169 96 173 95L50 208V221L174 338Q170 337 165.0 336.5Q160 336 155 336Q124 336 100.0 360.0Q76 384 76 415Q76 447 99.5 470.0Q123 493 155 493Q157 493 159.0 493.0Q161 493 162 493Q148 507 139.5 525.5Q131 544 131 566Q131 613 165.5 643.0Q200 673 254 673Q289 673 322.5 657.5Q356 642 381 615L624 792L863 615Q889 642 922.0 657.5Q955 673 990 673Q1044 673 1078.5 643.0Q1113 613 1113 566Q1113 544 1104.5 525.5Q1096 507 1082 493Q1084 493 1085.5 493.0Q1087 493 1088 493Q1120 493 1143.5 470.0Q1167 447 1167 415Q1167 383 1143.5 359.5Q1120 336 1088 336Q1084 336 1081.0 336.0Q1078 336 1074 337L1192 221V208L1068 94Q1077 97 1088 97Q1120 97 1143.5 74.0Q1167 51 1167 19Q1167 -13 1143.5 -36.5Q1120 -60 1088 -60Q1087 -60 1086.5 -60.0Q1086 -60 1084 -60Q1098 -73 1105.5 -91.0Q1113 -109 1113 -131Q1113 -178 1078.5 -208.0Q1044 -238 990 -238Q955 -238 922.0 -222.5Q889 -207 863 -180L632 -354Q629 -357 624 -357Q619 -357 616 -354Z M155 -36Q178 -36 194.0 -19.5Q210 -3 210 19Q210 42 194.0 57.5Q178 73 155 73Q133 73 116.5 57.0Q100 41 100 19Q100 -3 116.5 -19.5Q133 -36 155 -36Z M502 -240V-106Q495 -102 487.0 -98.5Q479 -95 471 -91V-217Z M557 -280V-123Q550 -121 542.0 -119.0Q534 -117 526 -115V-257Z M612 -321V-130Q605 -130 597.0 -129.5Q589 -129 581 -128V-298Z M636 -321 667 -298V-127Q652 -130 636 -130Z M447 -199V-77Q428 -66 409.5 -51.0Q391 -36 373 -20L119 215L373 456Q391 473 409.5 487.5Q428 502 447 514V634L396 596Q401 590 407.5 578.5Q414 567 419.0 556.0Q424 545 424 540L83 215L425 -104Q425 -109 419.0 -121.0Q413 -133 406.5 -144.5Q400 -156 396 -161Z M691 -279 722 -256V-114Q715 -116 707.0 -118.5Q699 -121 691 -123Z M155 360Q178 360 194.0 376.5Q210 393 210 415Q210 438 194.0 453.5Q178 469 155 469Q133 469 116.5 453.0Q100 437 100 415Q100 393 116.5 376.5Q133 360 155 360Z M746 -238 777 -215V-89Q770 -93 762.0 -97.0Q754 -101 746 -104Z M230 391 397 546Q378 591 338.0 620.0Q298 649 254 649Q210 649 182.5 626.0Q155 603 155 566Q155 532 178.0 510.5Q201 489 237 489Q265 489 282.0 504.5Q299 520 299 545Q299 566 286.0 579.0Q273 592 251 592Q236 592 227.5 584.5Q219 577 219 566Q219 545 247 545L252 521Q221 521 208.0 534.0Q195 547 195 566Q195 588 210.5 602.0Q226 616 251 616Q283 616 303.0 596.0Q323 576 323 545Q323 511 299.0 488.0Q275 465 237 465Q231 465 225.0 465.5Q219 466 214 467Q223 457 228.5 443.5Q234 430 234 415Q234 400 230 391Z M622 -97Q681 -97 737.5 -71.0Q794 -45 848 4L1075 215L848 432Q795 484 737.5 509.5Q680 535 622 535Q504 535 397 433L169 215L396 4Q506 -97 622 -97Z M471 527Q479 532 487.0 535.5Q495 539 502 542V675L471 652Z M1088 -36Q1111 -36 1127.0 -19.5Q1143 -3 1143 19Q1143 42 1127.0 57.5Q1111 73 1088 73Q1066 73 1049.5 57.0Q1033 41 1033 19Q1033 -3 1049.5 -19.5Q1066 -36 1088 -36Z M526 551Q534 553 542.0 555.5Q550 558 557 560V715L526 692Z M801 -196 848 -161Q841 -152 831.0 -133.0Q821 -114 821 -104L1161 215L818 540Q818 547 829.0 566.5Q840 586 848 596L801 631V511Q819 499 837.0 486.0Q855 473 871 456L1119 215L871 -20Q837 -53 801 -75Z M581 564Q589 565 597.0 565.5Q605 566 612 566V756L581 733Z M667 563V733L636 756V566Q652 566 667 563Z M722 549V691L691 714V558Q708 555 722 549Z M777 525V650L746 673V540Q754 537 762.0 533.5Q770 530 777 525Z M1012 395Q1009 404 1009 415Q1009 444 1030 467Q1024 466 1018.5 465.5Q1013 465 1007 465Q970 465 945.5 488.0Q921 511 921 545Q921 576 941.5 596.0Q962 616 993 616Q1018 616 1033.5 602.0Q1049 588 1049 566Q1049 547 1036.0 534.0Q1023 521 993 521L998 545Q1025 545 1025 566Q1025 577 1016.5 584.5Q1008 592 993 592Q971 592 958.0 579.0Q945 566 945 545Q945 520 962.0 504.5Q979 489 1007 489Q1043 489 1066.0 510.5Q1089 532 1089 566Q1089 603 1061.5 626.0Q1034 649 990 649Q946 649 906.0 620.0Q866 591 847 546Z M1088 360Q1111 360 1127.0 376.5Q1143 393 1143 415Q1143 438 1127.0 453.5Q1111 469 1088 469Q1066 469 1049.5 453.0Q1033 437 1033 415Q1033 393 1049.5 376.5Q1066 360 1088 360Z M230 44Q234 33 234 20Q234 -10 214 -32Q219 -31 225.0 -30.5Q231 -30 237 -30Q275 -30 299.0 -52.5Q323 -75 323 -110Q323 -141 303.0 -161.0Q283 -181 251 -181Q226 -181 210.5 -167.0Q195 -153 195 -131Q195 -111 208.0 -98.5Q221 -86 252 -86L247 -110Q219 -110 219 -131Q219 -157 251 -157Q273 -157 286.0 -144.0Q299 -131 299 -110Q299 -86 282.0 -70.0Q265 -54 237 -54Q201 -54 178.0 -75.5Q155 -97 155 -131Q155 -168 182.5 -191.0Q210 -214 254 -214Q298 -214 338.0 -185.5Q378 -157 397 -111Z M1012 40 847 -112Q866 -157 906.0 -185.5Q946 -214 990 -214Q1034 -214 1061.5 -191.0Q1089 -168 1089 -131Q1089 -97 1066.0 -75.5Q1043 -54 1007 -54Q979 -54 962.0 -70.0Q945 -86 945 -110Q945 -131 958.0 -144.0Q971 -157 993 -157Q1025 -157 1025 -131Q1025 -110 998 -110L993 -86Q1023 -86 1036.0 -98.5Q1049 -111 1049 -131Q1049 -153 1033.5 -167.0Q1018 -181 993 -181Q962 -181 941.5 -161.0Q921 -141 921 -110Q921 -75 945.5 -52.5Q970 -30 1007 -30Q1013 -30 1018.5 -30.5Q1024 -31 1030 -32Q1009 -9 1009 20Q1009 31 1012 40Z\"/></g>";

  function ensureAyahMarkerDefs() {
    if (typeof document === "undefined" || !document.body || document.getElementById("mq-ayah-marker-defs")) return;
    if (typeof document.createElementNS !== "function") return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.id = "mq-ayah-marker-defs";
    svg.setAttribute("class", "ayah-marker-defs");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<defs><symbol id="mq-ayah-marker-001" viewBox="${AYAH_MARKER_VIEWBOX}">${AYAH_MARKER_INNER}</symbol></defs>`;
    document.body.appendChild(svg);
  }

  function createAyahMarkerElement(digits) {
    ensureAyahMarkerDefs();
    const wrap = document.createElement("span");
    wrap.className = "ayah-marker-wrap";
    wrap.setAttribute("aria-label", digits);
    if (typeof document.createElementNS !== "function") {
      wrap.textContent = `﴿${digits}﴾`;
      return wrap;
    }
    const fontSize = digits.length >= 3 ? 310 : (digits.length === 2 ? 380 : 430);
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "ayah-marker-svg");
    svg.setAttribute("viewBox", AYAH_MARKER_VIEWBOX);
    svg.innerHTML = `<use href="#mq-ayah-marker-001"></use><text class="ayah-marker-num" x="622" y="230" font-size="${fontSize}">${digits}</text>`;
    wrap.appendChild(svg);
    return wrap;
  }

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

            // Tokenize fragment into words, ayah markers, and whitespace
            const tokens = fragment.text.split(/(\s+)/);
            for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
              const token = tokens[tIdx];
              const trimmed = token.trim();
              if (trimmed.length > 0) {
                const markerMatch = /^[\u200E\u200F]*﴿([٠-٩0-9]+)﴾[\u200E\u200F]*$/.exec(trimmed);
                if (markerMatch) {
                  const markerEl = createAyahMarkerElement(markerMatch[1]);
                  markerEl.setAttribute('data-surah-number', String(fragment.surahNumber));
                  markerEl.setAttribute('data-ayah-number', String(fragment.ayahNumber));
                  span.appendChild(markerEl);
                } else {
                  const wordSpan = document.createElement('span');
                  wordSpan.className = 'quran-word';
                  wordSpan.textContent = token;
                  wordSpan.setAttribute('data-surah-number', String(fragment.surahNumber));
                  wordSpan.setAttribute('data-ayah-number', String(fragment.ayahNumber));
                  wordSpan.setAttribute('data-internal-ayah', String(fragment.internalAyahPosition));
                  span.appendChild(wordSpan);
                }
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
      const availableViewportWidth = viewportEl && viewportEl.clientWidth > 0
        ? Math.max(250, viewportEl.clientWidth - 20)
        : (typeof window !== 'undefined' ? Math.max(250, window.innerWidth - 20) : pageData.lineWidth);

      const targetWidth = Math.min(pageData.lineWidth, availableViewportWidth);

      pageDom.style.width = `${targetWidth + 8}px`;
      pageDom.style.setProperty('--target-line-width', `${targetWidth}px`);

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

        const rect = typeof lineContent.getBoundingClientRect === 'function' ? lineContent.getBoundingClientRect() : null;
        const measuredWidth = (rect && rect.width > 0) ? rect.width : lineContent.scrollWidth;
        if (measuredWidth <= 0) return;

        if (lineData.isBasmalah || lineData.stretch < 0) {
          if (measuredWidth > targetWidth) {
            const fitScale = targetWidth / measuredWidth;
            lineContent.style.transformOrigin = '50% 0%';
            lineContent.style.transform = `scaleX(${fitScale.toFixed(4)})`;
          }
          return;
        }

        // Exact Madina Mushaf block justification: stretch/compress every line to match targetWidth
        const rawScale = targetWidth / measuredWidth;
        const exactScale = Math.min(1.42, rawScale);
        lineContent.style.transformOrigin = '100% 0%';
        lineContent.style.transform = `scaleX(${exactScale.toFixed(4)})`;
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
