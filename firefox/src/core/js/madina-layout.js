/**
 * Madina Mushaf 15-Line Layout Engine
 * Conforms to the standard King Fahd Complex (1405 AH Old Madina Mushaf)
 * Pure text-based layout using rasm_uthmani fonts, Kashida justification, and dynamic scaling.
 */

(function (global) {
  'use strict';

  const RLM = '\u200F'; // Right-to-Left Mark for UAX #9 BiDi safety
  const BASMALAH_LIGATURE = '\uFDFD'; // ﷽
  // Ayah-mark rosette from quranpedia/ayah-markers (015-regular), adapted from syrianzone/syrianzone.
  // Inner disc (fill-base) spans x: 186.2..986.1 (cx=586.2), y: -108.3..690.65 (cy=291.2).
  // Arabic-Indic digits sit on the alphabetic baseline with ~0.68 cap height and no descenders,
  // so placing alphabetic baseline at cy + 0.34 * fontSize centers the digits visually in the disc.
  const AYAH_MARKER_VIEWBOX = "-70.338 -310.688 1312.98 1229.38";
  const AYAH_MARKER_VIEW_W = 1312.98;
  const AYAH_MARKER_VIEW_H = 1229.38;
  const AYAH_MARKER_NUM_CX = 586.2;
  const AYAH_MARKER_DISC_CY = 291.2;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const AYAH_MARKER_PARTS = [["fill-base", "fill:var(--fill-base,#fff8e7)", "M586.1501007080078 -108.29998779296875C806.1800689697266 -108.29998779296875 986.1000518798828 67.77001953125 986.1000518798828 286.9000244140625C986.1000518798828 509.2000427246094 807.7300567626953 690.6500549316406 586.1501007080078 690.6500549316406C586.1501007080078 690.6500549316406 586.1501007080078 690.6500549316406 586.1501007080078 690.6500549316406C364.57008361816406 690.6500549316406 186.2000732421875 509.2000427246094 186.2000732421875 286.9000244140625C186.2000732421875 67.77001953125 366.1200714111328 -108.29998779296875 586.1501007080078 -108.29998779296875C586.1501007080078 -108.29998779296875 586.1501007080078 -108.29998779296875 586.1501007080078 -108.29998779296875Z"], ["fill-1", "fill:var(--fill-1,#f4e9bc)", "M586.1500549316406 -217.54998779296875C853.7500305175781 -217.54998779296875 1072.5500793457031 -3.3799896240234375 1072.5500793457031 263.15000915527344C1072.5500793457031 278.02000427246094 1072.9200744628906 290.02000427246094 1070.6500549316406 310.65000915527344C1083.9700012207031 294.90000915527344 1095.6700744628906 274.5500030517578 1116.2500305175781 274.5500030517578C1176.8100891113281 274.5500030517578 1124.8000793457031 351.0500030517578 1124.8000793457031 403.75001525878906C1124.8000793457031 439.7200164794922 1126.6200256347656 476.5800018310547 1143.8000793457031 508.25001525878906C1096.4599914550781 512.9500274658203 1063.6000061035156 449.86000061035156 1058.3000793457031 417.0500030517578C1057.9200744628906 439.12001037597656 1052.3100891113281 450.4800262451172 1057.3500061035156 466.4500274658203C1062.5899963378906 483.0600128173828 1076.1899719238281 494.4400177001953 1086.8000793457031 506.3500213623047C1071.2500305175781 528.6900177001953 1027.4300842285156 559.6200103759766 1001.3000183105469 589.9500274658203C976.5000305175781 618.7400054931641 969.6500549316406 644.1699981689453 958.5500183105469 693.5000152587891C900.3600158691406 668.4199981689453 923.4900207519531 544.3100128173828 928.1500549316406 531.0500030517578C925.6800231933594 531.0500030517578 912.9700012207031 548.0300445556641 908.2000427246094 555.7500152587891C904.4000549316406 561.9000396728516 902.4700012207031 606.0600128173828 904.4000549316406 631.7500152587891C872.3100280761719 663.4900054931641 783.7900085449219 702.8600006103516 713.4500427246094 710.5999908447266C730.8800354003906 723.0300445556641 739.1000061035156 744.1900177001953 739.1000061035156 765.7000274658203C739.1000061035156 802.4300079345703 707.9700012207031 831.2500152587891 670.7000427246094 831.2500152587891C634.5000305175781 831.2500152587891 605.1500549316406 801.9000396728516 605.1500549316406 765.7000274658203C605.1500549316406 694.3499908447266 680.3200378417969 709.4799957275391 760.0000305175781 673.5500030517578C805.8200378417969 652.8900299072266 871.4800109863281 600.7600250244141 913.9000549316406 549.0999908447266C974.3900451660156 475.4400177001953 1005.1000061035156 382.2300262451172 1005.1000061035156 286.90000915527344C1005.1000061035156 57.28001403808594 816.6700134277344 -127.29998779296875 586.1500549316406 -127.29998779296875C586.1500549316406 -127.29998779296875 586.1500549316406 -127.29998779296875 586.1500549316406 -127.29998779296875C355.6300354003906 -127.29998779296875 167.2000274658203 57.28001403808594 167.2000274658203 286.90000915527344C167.2000274658203 382.2300262451172 197.9100341796875 475.4400177001953 258.4000244140625 549.0999908447266C300.8200378417969 600.7600250244141 366.48004150390625 652.8900299072266 412.3000183105469 673.5500030517578C491.98004150390625 709.4799957275391 567.1500549316406 694.3499908447266 567.1500549316406 765.7000274658203C567.1500549316406 801.9000396728516 537.8000183105469 831.2500152587891 501.60003662109375 831.2500152587891C464.33001708984375 831.2500152587891 433.2000427246094 802.4300079345703 433.2000427246094 765.7000274658203C433.2000427246094 744.1900177001953 441.4200439453125 723.0300445556641 458.85003662109375 710.5999908447266C388.5100402832031 702.8600006103516 299.9900207519531 663.4900054931641 267.9000244140625 631.7500152587891C269.83001708984375 606.0600128173828 267.9000244140625 561.9000396728516 264.10003662109375 555.7500152587891C259.33001708984375 548.0300445556641 246.62002563476562 531.0500030517578 244.1500244140625 531.0500030517578C248.81002807617188 544.3100128173828 271.9400329589844 668.4199981689453 213.75003051757812 693.5000152587891C202.6500244140625 644.1699981689453 195.80003356933594 618.7400054931641 171.00003051757812 589.9500274658203C144.87002563476562 559.6200103759766 101.05003356933594 528.6900177001953 85.50003051757812 506.3500213623047C96.11003112792969 494.4400177001953 109.71003723144531 483.0600128173828 114.95004272460938 466.4500274658203C119.99005126953125 450.4800262451172 114.38005065917969 439.12001037597656 114.00004577636719 417.0500030517578C108.70004272460938 449.86000061035156 75.84004211425781 512.9500274658203 28.500045776367188 508.25001525878906C45.6800537109375 476.5800018310547 47.50006103515625 439.7200164794922 47.50006103515625 403.75001525878906C47.50006103515625 351.0500030517578 -4.50994873046875 274.5500030517578 56.050048828125 274.5500030517578C76.63005065917969 274.5500030517578 88.33006286621094 294.90000915527344 101.65007019042969 310.65000915527344C99.38006591796875 290.02000427246094 99.75007629394531 278.02000427246094 99.75007629394531 263.15000915527344C99.75007629394531 -3.3799896240234375 318.55006408691406 -217.54998779296875 586.1501007080078 -217.54998779296875C586.1501007080078 -217.54998779296875 586.1501007080078 -217.54998779296875 586.1501007080078 -217.54998779296875Z"], ["ink-base", "fill:var(--ink-base,#083a3a)", "M586.1500244140625 709.6500244140625C594.4199829101562 709.6500244140625 602.5800170898438 707.75 610.8499755859375 707.75C593.8200073242188 721.9199829101562 585.2000122070312 743.510009765625 585.2000122070312 765.7000122070312C585.2000122070312 811.8699951171875 623.989990234375 848.3499755859375 670.7000122070312 848.3499755859375C718.489990234375 848.3499755859375 759.0499877929688 812.4199829101562 759.0499877929688 765.7000122070312C759.0499877929688 749.989990234375 754.6900024414062 734.280029296875 743.8499755859375 722.9500122070312C809.2899780273438 709.3200073242188 860.4199829101562 688.1099853515625 908.2000122070312 650.75C917.52001953125 687.9500122070312 944.719970703125 722.6199951171875 975.6500244140625 727.7000122070312C973.9000244140625 688.5499877929688 990.219970703125 637.0700073242188 1019.3499755859375 601.3499755859375C1044.97998046875 569.9199829101562 1090.1400146484375 539.5499877929688 1104.8499755859375 515.8499755859375C1130.469970703125 533.6300048828125 1152.6199951171875 531.6500244140625 1172.300048828125 533.9000244140625C1151.469970703125 492.75 1144.75 453.7900085449219 1144.75 411.3500061035156C1144.75 361.45001220703125 1185.6600341796875 308.1199951171875 1151.4000244140625 267.8999938964844C1143.5 258.6199951171875 1132.219970703125 252.6999969482422 1120.050048828125 252.6999969482422C1109.52001953125 252.6999969482422 1102.530029296875 255.33999633789062 1091.550048828125 264.1000061035156C1091.550048828125 -14.670013427734375 865.0999755859375 -240.3500213623047 586.1500244140625 -240.3500213623047C586.1500244140625 -240.3500213623047 586.1500244140625 -240.3500213623047 586.1500244140625 -240.3500213623047C307.20001220703125 -240.3500213623047 80.75 -14.670013427734375 80.75 264.1000061035156C69.76998901367188 255.33999633789062 62.77998352050781 252.6999969482422 52.24998474121094 252.6999969482422C40.079986572265625 252.6999969482422 28.79998779296875 258.6199951171875 20.899993896484375 267.8999938964844C-13.360000610351562 308.1199951171875 27.550003051757812 361.45001220703125 27.550003051757812 411.3500061035156C27.550003051757812 453.7900085449219 20.830001831054688 492.75 0.0 533.9000244140625C19.680007934570312 531.6500244140625 41.83001708984375 533.6300048828125 67.45001220703125 515.8499755859375C82.16001892089844 539.5499877929688 127.32002258300781 569.9199829101562 152.9500274658203 601.3499755859375C182.0800323486328 637.0700073242188 198.4000244140625 688.5499877929688 196.6500244140625 727.7000122070312C227.5800323486328 722.6199951171875 254.780029296875 687.9500122070312 264.10003662109375 650.75C311.8800354003906 688.1099853515625 363.0100402832031 709.3200073242188 428.4500427246094 722.9500122070312C417.6100158691406 734.280029296875 413.2500305175781 749.989990234375 413.2500305175781 765.7000122070312C413.2500305175781 812.4199829101562 453.8100280761719 848.3499755859375 501.60003662109375 848.3499755859375C548.3100280761719 848.3499755859375 587.1000061035156 811.8699951171875 587.1000061035156 765.7000122070312C587.1000061035156 743.510009765625 578.4800109863281 721.9199829101562 561.4500427246094 707.75C569.7200012207031 707.75 577.8800354003906 709.6500244140625 586.1500549316406 709.6500244140625C586.1500549316406 709.6500244140625 586.1500549316406 709.6500244140625 586.1500549316406 709.6500244140625Z M586.1500549316406 -217.54998779296875C853.7500305175781 -217.54998779296875 1072.5500793457031 -3.3799896240234375 1072.5500793457031 263.15000915527344C1072.5500793457031 278.02000427246094 1072.9200744628906 290.02000427246094 1070.6500549316406 310.65000915527344C1083.9700012207031 294.90000915527344 1095.6700744628906 274.5500030517578 1116.2500305175781 274.5500030517578C1176.8100891113281 274.5500030517578 1124.8000793457031 351.0500030517578 1124.8000793457031 403.75001525878906C1124.8000793457031 439.7200164794922 1126.6200256347656 476.5800018310547 1143.8000793457031 508.25001525878906C1096.4599914550781 512.9500274658203 1063.6000061035156 449.86000061035156 1058.3000793457031 417.0500030517578C1057.9200744628906 439.12001037597656 1052.3100891113281 450.4800262451172 1057.3500061035156 466.4500274658203C1062.5899963378906 483.0600128173828 1076.1899719238281 494.4400177001953 1086.8000793457031 506.3500213623047C1071.2500305175781 528.6900177001953 1027.4300842285156 559.6200103759766 1001.3000183105469 589.9500274658203C976.5000305175781 618.7400054931641 969.6500549316406 644.1699981689453 958.5500183105469 693.5000152587891C900.3600158691406 668.4199981689453 923.4900207519531 544.3100128173828 928.1500549316406 531.0500030517578C925.6800231933594 531.0500030517578 912.9700012207031 548.0300445556641 908.2000427246094 555.7500152587891C904.4000549316406 561.9000396728516 902.4700012207031 606.0600128173828 904.4000549316406 631.7500152587891C872.3100280761719 663.4900054931641 783.7900085449219 702.8600006103516 713.4500427246094 710.5999908447266C730.8800354003906 723.0300445556641 739.1000061035156 744.1900177001953 739.1000061035156 765.7000274658203C739.1000061035156 802.4300079345703 707.9700012207031 831.2500152587891 670.7000427246094 831.2500152587891C634.5000305175781 831.2500152587891 605.1500549316406 801.9000396728516 605.1500549316406 765.7000274658203C605.1500549316406 694.3499908447266 680.3200378417969 709.4799957275391 760.0000305175781 673.5500030517578C805.8200378417969 652.8900299072266 871.4800109863281 600.7600250244141 913.9000549316406 549.0999908447266C974.3900451660156 475.4400177001953 1005.1000061035156 382.2300262451172 1005.1000061035156 286.90000915527344C1005.1000061035156 57.28001403808594 816.6700134277344 -127.29998779296875 586.1500549316406 -127.29998779296875C586.1500549316406 -127.29998779296875 586.1500549316406 -127.29998779296875 586.1500549316406 -127.29998779296875C355.6300354003906 -127.29998779296875 167.2000274658203 57.28001403808594 167.2000274658203 286.90000915527344C167.2000274658203 382.2300262451172 197.9100341796875 475.4400177001953 258.4000244140625 549.0999908447266C300.8200378417969 600.7600250244141 366.48004150390625 652.8900299072266 412.3000183105469 673.5500030517578C491.98004150390625 709.4799957275391 567.1500549316406 694.3499908447266 567.1500549316406 765.7000274658203C567.1500549316406 801.9000396728516 537.8000183105469 831.2500152587891 501.60003662109375 831.2500152587891C464.33001708984375 831.2500152587891 433.2000427246094 802.4300079345703 433.2000427246094 765.7000274658203C433.2000427246094 744.1900177001953 441.4200439453125 723.0300445556641 458.85003662109375 710.5999908447266C388.5100402832031 702.8600006103516 299.9900207519531 663.4900054931641 267.9000244140625 631.7500152587891C269.83001708984375 606.0600128173828 267.9000244140625 561.9000396728516 264.10003662109375 555.7500152587891C259.33001708984375 548.0300445556641 246.62002563476562 531.0500030517578 244.1500244140625 531.0500030517578C248.81002807617188 544.3100128173828 271.9400329589844 668.4199981689453 213.75003051757812 693.5000152587891C202.6500244140625 644.1699981689453 195.80003356933594 618.7400054931641 171.00003051757812 589.9500274658203C144.87002563476562 559.6200103759766 101.05003356933594 528.6900177001953 85.50003051757812 506.3500213623047C96.11003112792969 494.4400177001953 109.71003723144531 483.0600128173828 114.95004272460938 466.4500274658203C119.99005126953125 450.4800262451172 114.38005065917969 439.12001037597656 114.00004577636719 417.0500030517578C108.70004272460938 449.86000061035156 75.84004211425781 512.9500274658203 28.500045776367188 508.25001525878906C45.6800537109375 476.5800018310547 47.50006103515625 439.7200164794922 47.50006103515625 403.75001525878906C47.50006103515625 351.0500030517578 -4.50994873046875 274.5500030517578 56.050048828125 274.5500030517578C76.63005065917969 274.5500030517578 88.33006286621094 294.90000915527344 101.65007019042969 310.65000915527344C99.38006591796875 290.02000427246094 99.75007629394531 278.02000427246094 99.75007629394531 263.15000915527344C99.75007629394531 -3.3799896240234375 318.55006408691406 -217.54998779296875 586.1501007080078 -217.54998779296875C586.1501007080078 -217.54998779296875 586.1501007080078 -217.54998779296875 586.1501007080078 -217.54998779296875Z M586.1501007080078 -108.29998779296875C806.1800689697266 -108.29998779296875 986.1000518798828 67.77001953125 986.1000518798828 286.9000244140625C986.1000518798828 509.2000427246094 807.7300567626953 690.6500549316406 586.1501007080078 690.6500549316406C586.1501007080078 690.6500549316406 586.1501007080078 690.6500549316406 586.1501007080078 690.6500549316406C364.57008361816406 690.6500549316406 186.2000732421875 509.2000427246094 186.2000732421875 286.9000244140625C186.2000732421875 67.77001953125 366.1200714111328 -108.29998779296875 586.1501007080078 -108.29998779296875C586.1501007080078 -108.29998779296875 586.1501007080078 -108.29998779296875 586.1501007080078 -108.29998779296875Z"]];

  const MARKER_RE = /﴿([٠-٩0-9]{1,3})﴾/g;

  function normalizeArabicWord(word) {
    return word
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06E4\u06E7-\u06ED\u0640\u08F0-\u08FF]/g, "")
      .replace(/\u06E5/g, "و")
      .replace(/\u06E6/g, "ي")
      .replace(/[\u200B-\u200F\u2066-\u2069\uFEFF]/g, "")
      .replace(/[أإآٱٲٳ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/ئ/g, "ي")
      .replace(/ؤ/g, "و")
      .replace(/ء/g, "")
      .replace(/[^\u0621-\u064A]/g, "")
      .replace(/(.)\1+/g, "$1");
  }

  /**
   * Split a part display text into markers, whole words, standalone symbols
   * (waqf marks, rubu_al_hizb ۞, sajdah ۩, BiDi marks) and whitespace runs.
   * Splitting happens only around markers and whitespace so Arabic letter joining is never broken.
   */
  function splitPartTokens(text) {
    const out = [];
    const pushText = (s) => {
      let i = 0;
      while (i < s.length) {
        const isSpace = /\s/.test(s[i]);
        let j = i;
        while (j < s.length && /\s/.test(s[j]) === isSpace) j += 1;
        const value = s.slice(i, j);
        if (isSpace) out.push({ kind: "space", value });
        else if (normalizeArabicWord(value) === "") out.push({ kind: "symbol", value });
        else out.push({ kind: "word", value });
        i = j;
      }
    };
    let last = 0;
    MARKER_RE.lastIndex = 0;
    let m;
    while ((m = MARKER_RE.exec(text)) !== null) {
      if (m.index > last) pushText(text.slice(last, m.index));
      out.push({ kind: "marker", digits: m[1] });
      last = m.index + m[0].length;
    }
    if (last < text.length) pushText(text.slice(last));
    return out;
  }

  function ensureAyahMarkerDefs() {
    if (typeof document === "undefined" || !document.body || document.getElementById("mq-ayah-marker-defs")) return;
    if (typeof document.createElementNS !== "function") return;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.id = "mq-ayah-marker-defs";
    svg.setAttribute("class", "ayah-marker-defs");
    svg.setAttribute("aria-hidden", "true");
    const defs = document.createElementNS(SVG_NS, "defs");
    const rootG = document.createElementNS(SVG_NS, "g");
    rootG.setAttribute("id", "mq-ayah-marker-015");
    for (const [part, styleStr, d] of AYAH_MARKER_PARTS) {
      const g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("data-part", part);
      g.setAttribute("fill-rule", "evenodd");
      g.setAttribute("style", styleStr);
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", d);
      g.appendChild(p);
      rootG.appendChild(g);
    }
    defs.appendChild(rootG);
    svg.appendChild(defs);
    document.body.appendChild(svg);
  }

  function createAyahMarkerElement(digits, fontSize) {
    ensureAyahMarkerDefs();
    const wrap = document.createElement("span");
    wrap.className = "ayah-mark-svg";
    wrap.setAttribute("data-digits-len", String(digits.length));
    wrap.setAttribute("aria-label", digits);
    if (typeof document.createElementNS !== "function") {
      wrap.textContent = `﴿${digits}﴾`;
      return wrap;
    }
    const baseSize = fontSize || 24;
    const width = baseSize * 1.18;
    const height = (width * AYAH_MARKER_VIEW_H) / AYAH_MARKER_VIEW_W;
    wrap.style.width = `${width.toFixed(2)}px`;
    wrap.style.height = `${height.toFixed(2)}px`;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", AYAH_MARKER_VIEWBOX);
    const numFontSize = digits.length >= 3 ? 350 : (digits.length === 2 ? 410 : 450);
    const numY = Math.round(AYAH_MARKER_DISC_CY + numFontSize * 0.34);
    const useEl = document.createElementNS(SVG_NS, "use");
    useEl.setAttribute("href", "#mq-ayah-marker-015");
    const textEl = document.createElementNS(SVG_NS, "text");
    textEl.setAttribute("x", String(AYAH_MARKER_NUM_CX));
    textEl.setAttribute("y", String(numY));
    textEl.setAttribute("text-anchor", "middle");
    textEl.setAttribute("font-size", String(numFontSize));
    textEl.setAttribute("class", "ayah-mark-num");
    textEl.textContent = digits;
    svg.appendChild(useEl);
    svg.appendChild(textEl);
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

      const paths = this._buildDbPaths(datasetName, 'db-meta.json');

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
      pageDiv.style.width = `${pageData.lineWidth + 8}px`;
      pageDiv.style.setProperty('--target-line-width', `${pageData.lineWidth}px`);
      pageDiv.style.setProperty('--quran-font-family', `'${pageData.cssFamily}', serif`);
      pageDiv.style.setProperty('--quran-font-size', `${this.fontSize}px`);

      // 1. Page Header (Surah name right, Juz name left)
      const headerDiv = document.createElement('div');
      headerDiv.className = 'mushaf-page-header';
      const headerSurah = document.createElement('span');
      headerSurah.className = 'mushaf-header-surah';
      headerSurah.textContent = pageData.surahName;
      const headerJuz = document.createElement('span');
      headerJuz.className = 'mushaf-header-juz';
      headerJuz.textContent = `الجزء ${toArabicDigits(pageData.juzNumber)}`;
      headerDiv.appendChild(headerSurah);
      headerDiv.appendChild(headerJuz);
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
          const titleSpan = document.createElement('span');
          titleSpan.className = 'surah-title-text';
          titleSpan.textContent = lineData.titleText;
          titleFrame.appendChild(titleSpan);
          lineDiv.appendChild(titleFrame);
        } else if (lineData.isBasmalah) {
          const lineContent = document.createElement('div');
          lineContent.className = 'line-content centered';
          const basmalahSpan = document.createElement('span');
          basmalahSpan.className = 'basmalah-ligature';
          basmalahSpan.textContent = BASMALAH_LIGATURE;
          lineContent.appendChild(basmalahSpan);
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

            // Tokenize fragment into markers, whole words, standalone symbols, and whitespace runs
            const tokens = splitPartTokens(fragment.text);
            for (let tIdx = 0; tIdx < tokens.length; tIdx++) {
              const seg = tokens[tIdx];
              if (seg.kind === "marker") {
                const markerEl = createAyahMarkerElement(seg.digits, this.fontSize);
                markerEl.setAttribute("data-surah-number", String(fragment.surahNumber));
                markerEl.setAttribute("data-ayah-number", String(fragment.ayahNumber));
                span.appendChild(markerEl);
              } else if (seg.kind === "space" || seg.kind === "symbol") {
                const chunkSpan = document.createElement("span");
                chunkSpan.className = "quran-chunk";
                chunkSpan.textContent = seg.value;
                span.appendChild(chunkSpan);
              } else {
                const wordSpan = document.createElement("span");
                wordSpan.className = "quran-word";
                wordSpan.textContent = seg.value;
                wordSpan.setAttribute("data-surah-number", String(fragment.surahNumber));
                wordSpan.setAttribute("data-ayah-number", String(fragment.ayahNumber));
                wordSpan.setAttribute("data-internal-ayah", String(fragment.internalAyahPosition));
                span.appendChild(wordSpan);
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
      const footerSpan = document.createElement('span');
      footerSpan.textContent = toArabicDigits(pageData.pageNumber);
      footerDiv.appendChild(footerSpan);
      pageDiv.appendChild(footerDiv);

      return pageDiv;
    }

    measureAndJustifyLines(pageDom, pageData) {
      // 1. Reset page-level transform so all measurements occur in unscaled canonical coordinates
      pageDom.style.transform = "none";

      const targetWidth = pageData.lineWidth;
      const frameWidth = targetWidth + 8; // line box + 4px horizontal padding each side
      pageDom.style.width = `${frameWidth}px`;
      pageDom.style.setProperty("--target-line-width", `${targetWidth}px`);

      // 2. Keep SVG ayah rosettes at clean proportional Mushaf size (1.18em)
      const rosetteW = (this.fontSize || 24) * 1.18;
      const rosetteH = (rosetteW * AYAH_MARKER_VIEW_H) / AYAH_MARKER_VIEW_W;
      pageDom.querySelectorAll(".ayah-mark-svg").forEach((markEl) => {
        markEl.style.width = `${rosetteW.toFixed(2)}px`;
        markEl.style.height = `${rosetteH.toFixed(2)}px`;
      });

      // 3. Justify every line to exact targetWidth (with flex-shrink: 0 so overflowing lines measure accurately)
      const lineElements = pageDom.querySelectorAll(".quran-line");

      lineElements.forEach((lineEl, index) => {
        const lineData = pageData.lines[index];
        if (!lineData || lineData.isTitle) {
          return;
        }

        const lineContent = lineEl.querySelector(".line-content");
        if (!lineContent) return;

        lineContent.style.fontFamily = "var(--quran-font-family)";
        lineContent.style.fontSize = "var(--quran-font-size)";
        lineContent.style.transform = "none";

        const rect = typeof lineContent.getBoundingClientRect === "function" ? lineContent.getBoundingClientRect() : null;
        const measuredWidth = Math.max(lineContent.scrollWidth || 0, (rect && rect.width) ? rect.width : 0);
        if (measuredWidth <= 0) return;

        if (lineData.isBasmalah || lineData.stretch < 0) {
          if (measuredWidth > targetWidth) {
            const fitScale = targetWidth / measuredWidth;
            lineContent.style.transformOrigin = "50% 0%";
            lineContent.style.transform = `scaleX(${fitScale.toFixed(4)})`;
          }
          return;
        }

        // Exact Madina Mushaf block justification: stretch/compress every line to match targetWidth
        const rawScale = targetWidth / measuredWidth;
        const exactScale = Math.min(1.42, rawScale);
        lineContent.style.transformOrigin = "100% 0%";
        lineContent.style.transform = `scaleX(${exactScale.toFixed(4)})`;
      });

      // 4. Uniformly scale the entire canonical page to fill the viewport cleanly (both width and height)
      const viewportEl = typeof pageDom.closest === "function"
        ? (pageDom.closest(".mushaf-viewport") || pageDom.parentElement)
        : pageDom.parentElement;
      if (viewportEl && viewportEl.clientWidth > 0) {
        const availW = Math.max(240, viewportEl.clientWidth - 8);
        const availH = viewportEl.clientHeight > 0 ? Math.max(200, viewportEl.clientHeight - 8) : 0;
        const naturalH = pageDom.offsetHeight || 0;
        const wFit = availW / frameWidth;
        const hFit = (availH > 0 && naturalH > 0) ? (availH / naturalH) : wFit;
        const fitScale = Math.min(wFit, hFit);

        if (fitScale > 0 && Math.abs(fitScale - 1) > 0.002) {
          pageDom.style.transformOrigin = "top center";
          pageDom.style.transform = `scale(${fitScale.toFixed(4)})`;
          if (pageDom.parentElement && naturalH > 0) {
            pageDom.parentElement.style.height = `${Math.ceil(naturalH * fitScale)}px`;
          }
        } else if (pageDom.parentElement) {
          pageDom.parentElement.style.height = "";
        }
      }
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
