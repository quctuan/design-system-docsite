// 1:1 Figma Child-Layer Anatomy Extractor, Token Resolver & SwiftUI Code Generator
import { serialize } from 'parse5';

const cssName = s => '--figma-' + String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rgb = c => c ? `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${Number((c.a ?? 1).toFixed(3))})` : 'transparent';
const toHex = c => {
  if (!c || typeof c !== 'object' || !('r' in c)) return null;
  const h = '#' + [c.r, c.g, c.b].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  const a = c.a ?? c.alpha ?? 1;
  return a < 1 ? `${h} (${Math.round(a * 100)}%)` : h;
};
const attrs = n => Object.fromEntries((n.attrs || []).map(a => [a.name, a.value]));
const txt = n => n.nodeName === '#text' ? n.value : (n.childNodes || []).map(txt).join('');

function camelCase(str) {
  const s = String(str ?? '')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join('');
  return /^[0-9]/.test(s) ? 'x' + s : (s || 'value');
}

function pascalCase(str) {
  const c = camelCase(str);
  return c.charAt(0).toUpperCase() + c.slice(1);
}

export function swiftTokenName(name = '', collection = '', type = '') {
  const low = String(name).toLowerCase();
  if (/^font\/size/i.test(low)) {
    return `DSTypography.Size.${camelCase(name.replace(/^font\/size\//i, ''))}`;
  }
  if (/^font\/line-height/i.test(low)) {
    return `DSTypography.LineHeight.${camelCase(name.replace(/^font\/line-height\//i, ''))}`;
  }
  if (/^font\/weight/i.test(low)) {
    return `DSTypography.Weight.${camelCase(name.replace(/^font\/weight\//i, ''))}`;
  }
  if (/radius|corner|rounded/i.test(low) || /radius/i.test(collection)) {
    return `DSRadius.${camelCase(name.replace(/^radius[-/]/i, ''))}`;
  }
  if (/spacing|inset|inline|stack|gap/i.test(low) || /spacing/i.test(collection)) {
    return `DSSpacing.${camelCase(name.replace(/^spacing[-/]/i, ''))}`;
  }
  if (type === 'COLOR' || /color|bg\/|content\/|border\/|foreground|schemes|accents|labels|light\/|dark\/|base\//i.test(collection + ' ' + low)) {
    return `DSColor.${camelCase(name)}`;
  }
  return `DSToken.${camelCase(name)}`;
}

export function buildTokenCatalog(I) {
  const records = [
    ...I.figmaVariables,
    ...I.externalReferences.variables.map(x => x.record),
    ...I.externalReferences.aliasTargetVariables.map(x => x.record)
  ].filter(Boolean);
  const varsById = new Map(records.map(v => [v.id, v]));
  const collections = new Map(
    I.collections.map(c => [c.sourceCollectionId, { name: c.sourceCollectionName, modes: c.sourceModes, defaultModeId: c.defaultModeId }])
  );
  for (const c of I.externalReferences.collections || []) {
    if (c.record) collections.set(c.record.id, c.record);
  }
  for (const item of [...I.externalReferences.variables, ...I.externalReferences.aliasTargetVariables]) {
    if (item.record && item.collectionMetadata) collections.set(item.record.variableCollectionId, item.collectionMetadata);
  }

  function resolveRaw(id, modeName, seen = []) {
    const v = varsById.get(id), meta = v && collections.get(v.variableCollectionId);
    if (!v || seen.includes(id)) return null;
    const entries = Object.keys(v.valuesByMode || {});
    const chosen =
      meta?.modes?.find(m => m.name === modeName && entries.includes(m.modeId))?.modeId ||
      (modeName === 'VIBE CLUB' ? meta?.modes?.find(m => /vibe/i.test(m.name) && entries.includes(m.modeId))?.modeId : null) ||
      meta?.defaultModeId ||
      entries[0];
    if (!chosen || !(chosen in v.valuesByMode)) return null;
    const val = v.valuesByMode[chosen];
    if (val?.type === 'VARIABLE_ALIAS') return resolveRaw(val.id, modeName, [...seen, id]);
    return val;
  }

  function formatResolved(val, resolvedType, name = '') {
    if (val == null) return { display: '—', css: null, swatch: null };
    if (typeof val === 'object' && 'r' in val) {
      const c = { r: val.r, g: val.g, b: val.b, a: val.a ?? val.alpha ?? 1 };
      return { display: toHex(c), css: rgb(c), swatch: rgb(c) };
    }
    if (typeof val === 'object' && Array.isArray(val.components)) {
      const c = { r: val.components[0], g: val.components[1], b: val.components[2], a: val.alpha ?? 1 };
      return { display: val.hex ? (c.a < 1 ? `${val.hex} (${Math.round(c.a * 100)}%)` : val.hex) : toHex(c), css: rgb(c), swatch: rgb(c) };
    }
    if (/font\/weight\//i.test(name)) {
      const w = { Bold: 700, Semibold: 600, Medium: 500, Regular: 400 }[val] ?? val;
      return { display: `${val} (${w})`, css: String(w), swatch: null };
    }
    if (typeof val === 'number') {
      const n = Number(val.toFixed(2));
      return { display: `${n}px`, css: `${n}px`, swatch: null };
    }
    return { display: String(val), css: String(val), swatch: null };
  }

  const byCssVar = new Map();
  const byVarId = new Map();

  const tokenGroups = new Map();
  for (const t of I.tokens) {
    if (!tokenGroups.has(t.figmaVariableId)) tokenGroups.set(t.figmaVariableId, []);
    tokenGroups.get(t.figmaVariableId).push(t);
  }
  for (const [varId, list] of tokenGroups) {
    const first = list[0];
    const vnptTok = list.find(x => x.mode === 'VNPT') || first;
    const vibeTok = list.find(x => x.mode === 'VIBE CLUB') || first;
    const vnptFmt = formatResolved(vnptTok.value, first.type.toUpperCase(), first.name);
    const vibeFmt = formatResolved(vibeTok.value, first.type.toUpperCase(), first.name);
    const entry = {
      id: varId,
      name: first.name,
      collection: first.collection,
      type: first.type === 'color' ? 'COLOR' : first.type === 'number' ? 'FLOAT' : 'STRING',
      vnptValue: vnptFmt.display,
      vibeClubValue: vibeFmt.display,
      vnptCss: vnptFmt.css,
      vibeClubCss: vibeFmt.css,
      swatchVnpt: vnptFmt.swatch,
      swatchVibe: vibeFmt.swatch,
      swiftToken: swiftTokenName(first.name, first.collection, first.type === 'color' ? 'COLOR' : '')
    };
    const cName = cssName(first.name);
    byCssVar.set(cName, entry);
    byVarId.set(varId, entry);
    if (/^spacing-/i.test(first.name)) {
      const short = cssName(first.name.replace(/^spacing-/i, ''));
      if (!byCssVar.has(short)) byCssVar.set(short, entry);
    }
    if (/^radius-/i.test(first.name)) {
      const short = cssName(first.name.replace(/^radius-/i, ''));
      if (!byCssVar.has(short)) byCssVar.set(short, entry);
    }
  }

  for (const r of records) {
    if (byVarId.has(r.id) && byCssVar.has(cssName(r.name))) continue;
    const meta = collections.get(r.variableCollectionId);
    const vnptRaw = resolveRaw(r.id, 'VNPT');
    const vibeRaw = resolveRaw(r.id, 'VIBE CLUB') ?? vnptRaw;
    const vnptFmt = formatResolved(vnptRaw, r.resolvedType, r.name);
    const vibeFmt = formatResolved(vibeRaw, r.resolvedType, r.name);
    const entry = {
      id: r.id,
      name: r.name,
      collection: meta?.name || 'External Design Token',
      type: r.resolvedType || 'FLOAT',
      vnptValue: vnptFmt.display,
      vibeClubValue: vibeFmt.display,
      vnptCss: vnptFmt.css,
      vibeClubCss: vibeFmt.css,
      swatchVnpt: vnptFmt.swatch,
      swatchVibe: vibeFmt.swatch,
      swiftToken: swiftTokenName(r.name, meta?.name || '', r.resolvedType)
    };
    if (!byVarId.has(r.id)) byVarId.set(r.id, entry);
    const cName = cssName(r.name);
    if (!byCssVar.has(cName) && entry.vnptCss != null) byCssVar.set(cName, entry);
  }

  const aliasFallbacks = [
    ['--figma-spacing-xxs', 'spacing-2x', '2px'],
    ['--figma-spacing-xs', 'spacing-4x', '4px'],
    ['--figma-spacing-sm', 'spacing-6x', '6px'],
    ['--figma-spacing-md', 'spacing-8x', '8px'],
    ['--figma-spacing-lg', 'spacing-12x', '12px'],
    ['--figma-spacing-gap-xsmall', 'spacing-8x', '8px'],
    ['--figma-radius-pill-circle', 'radius-full', '64px'],
    ['--figma-full', 'radius-full', '999px']
  ];
  for (const [cssKey, targetName, fallbackPx] of aliasFallbacks) {
    if (!byCssVar.has(cssKey)) {
      const target = byCssVar.get(cssName(targetName));
      byCssVar.set(cssKey, target ? { ...target, vnptCss: fallbackPx, vibeClubCss: fallbackPx } : {
        id: cssKey,
        name: cssKey.replace(/^--figma-/, '').replace(/-/g, '/'),
        collection: '3. Spacing / 2. Radius',
        type: 'FLOAT',
        vnptValue: fallbackPx,
        vibeClubValue: fallbackPx,
        vnptCss: fallbackPx,
        vibeClubCss: fallbackPx,
        swatchVnpt: null,
        swatchVibe: null,
        swiftToken: swiftTokenName(targetName, '3. Spacing', 'FLOAT')
      });
    }
  }

  function buildTokensCSS() {
    const rules = [];
    for (const brand of ['VNPT', 'VIBE CLUB']) {
      const pairs = [];
      for (const [cssKey, entry] of byCssVar.entries()) {
        const val = brand === 'VNPT' ? entry.vnptCss : entry.vibeClubCss;
        if (val != null) pairs.push(`${cssKey}:${val}`);
      }
      rules.push(`[data-brand="${brand}"]{${pairs.join(';')}}`);
    }
    return rules.join('\n');
  }

  return { byCssVar, byVarId, buildTokensCSS, cssName };
}

function parseInlineStyle(styleStr = '') {
  const map = {};
  for (const decl of styleStr.split(';')) {
    const idx = decl.indexOf(':');
    if (idx <= 0) continue;
    const k = decl.slice(0, idx).trim().toLowerCase();
    const v = decl.slice(idx + 1).trim();
    if (k && v) map[k] = v;
  }
  return map;
}

function cleanMetricValue(val = '') {
  if (!val) return null;
  const m = val.match(/var\((--figma-[a-z0-9-]+)(?:,\s*([^)]+))?\)/i);
  if (m) {
    const fb = m[2]?.trim();
    return fb || m[1].replace(/^--figma-/, '');
  }
  return val;
}

function normalizePropertyLabel(prop) {
  const p = String(prop || '');
  if (/^(cornerRadius|topLeftRadius|topRightRadius|bottomLeftRadius|bottomRightRadius|border-radius|border-.*-radius)$/i.test(p)) return 'Corner radius';
  if (/^(itemSpacing|gap|row-gap|column-gap)$/i.test(p)) return 'Item gap';
  if (/^(paddingLeft|paddingRight|padding-left|padding-right)$/i.test(p)) return 'Padding X';
  if (/^(paddingTop|paddingBottom|padding-top|padding-bottom)$/i.test(p)) return 'Padding Y';
  if (/^padding$/i.test(p)) return 'Padding';
  if (/^(fills|fills\[.*|background|background-color)$/i.test(p)) return 'Background fill';
  if (/^(strokes|strokes\[.*|outline|border-color)$/i.test(p)) return 'Border paint';
  if (/^(strokeWeight|border-width)$/i.test(p)) return 'Border width';
  if (/^color$/i.test(p)) return 'Text color';
  if (/^font-size$/i.test(p)) return 'Font size';
  if (/^line-height$/i.test(p)) return 'Line height';
  if (/^font-weight$/i.test(p)) return 'Font weight';
  if (/^font-family$/i.test(p)) return 'Font family';
  if (/^width$/i.test(p)) return 'Width';
  if (/^height$/i.test(p)) return 'Height';
  if (/^(effects|box-shadow)$/i.test(p)) return 'Shadow / Effect';
  return p;
}

const figmaNodeUrl = id => {
  const cleanId = String(id || '').split(';').at(-1).replace(/^I/, '').replaceAll(':', '-');
  return `https://www.figma.com/design/LEPP6mucy8IwApPlDQ7VAH/-Mobile-App--Design-System?node-id=${cleanId}`;
};

export function extractVariantAnatomyAndCode({ dom, p, v, variant, spec, catalog }) {
  const root = dom.childNodes.find(n => n.tagName);
  const f = p.content.formats[v.format] || {};
  const layers = [];
  const usedCssVars = new Set();

  function isInternalVectorNode(n, a, st) {
    const dName = a['data-name'] || '';
    if (/^(Live area|Vector|Group|Clip path group|Subtract|Union|Intersect|Exclude|Path|Rectangle \d+|Ellipse \d+|Line \d+|Frame \d+)$/i.test(dName)) {
      const hasVars = /var\(--figma-/.test(a.style || '');
      const hasText = n.tagName === 'p' || (n.childNodes || []).some(c => c.nodeName === '#text' && c.value.trim());
      if (!hasVars && !hasText) return true;
    }
    return false;
  }

  function isIconContainer(n, a, st, depth) {
    if (depth === 0) return false;
    const w = parseFloat(st.width), h = parseFloat(st.height);
    const dName = a['data-name'] || '';
    const hasImgChild = (n.childNodes || []).some(c => c.tagName === 'img' || (c.childNodes || []).some(cc => cc.tagName === 'img'));
    const hasLiveArea = (n.childNodes || []).some(c => /^Live area$/i.test(attrs(c)['data-name'] || ''));
    if (hasLiveArea) return true;
    if (w > 0 && w <= 56 && h > 0 && h <= 56 && hasImgChild && !txt(n).trim()) return true;
    if (w > 0 && w <= 40 && h > 0 && h <= 40 && /icon|arrow|chevron|check|xmark|close|search|star|bell|plus|minus|info|warning|exclamation|radio|checkbox/i.test(dName) && !txt(n).trim()) return true;
    return false;
  }

  function extractTokensFromNode(a, isRoot) {
    const list = [];
    const seen = new Set();

    if (isRoot && variant?.bindings?.length) {
      for (const b of variant.bindings) {
        const entry = catalog.byVarId.get(b.token.id);
        const vnptMode = b.token.modes?.find(m => m.name === 'VNPT') || b.token.modes?.[0];
        const vibeMode = b.token.modes?.find(m => m.name === 'VIBE CLUB') || vnptMode;
        const cName = b.token.name ? catalog.cssName(b.token.name) : null;
        if (cName) usedCssVars.add(cName);
        const normProp = normalizePropertyLabel(b.property);
        const tokenName = b.token.name || b.token.id;
        const key = `${normProp}|${tokenName}`;
        if (seen.has(key)) continue;
        seen.add(key);
        list.push({
          property: normProp,
          tokenName,
          collection: b.token.collection || entry?.collection || 'Token',
          variableId: b.token.id,
          swiftToken: swiftTokenName(tokenName, b.token.collection || entry?.collection || '', b.token.type || entry?.type || ''),
          vnptValue: entry?.vnptValue || (vnptMode?.value != null ? String(vnptMode.value) : '—'),
          vibeClubValue: entry?.vibeClubValue || (vibeMode?.value != null ? String(vibeMode.value) : '—'),
          isColor: b.token.type === 'COLOR' || entry?.type === 'COLOR',
          swatchVnpt: entry?.swatchVnpt || null,
          swatchVibe: entry?.swatchVibe || null
        });
      }
    }

    const styleStr = a.style || '';
    for (const decl of styleStr.split(';')) {
      const idx = decl.indexOf(':');
      if (idx <= 0) continue;
      const cssProp = decl.slice(0, idx).trim().toLowerCase();
      const cssVal = decl.slice(idx + 1).trim();
      for (const m of cssVal.matchAll(/var\((--figma-[a-z0-9-]+)(?:,\s*([^)]+))?\)/gi)) {
        const varName = m[1].toLowerCase();
        const fallback = m[2]?.trim() || '';
        usedCssVars.add(varName);
        const entry = catalog.byCssVar.get(varName);
        const tokenName = entry?.name || varName.replace(/^--figma-/, '').replace(/-/g, '/');
        const normProp = normalizePropertyLabel(cssProp);
        if ([...seen].some(k => k.startsWith(normProp + '|'))) continue;
        const dedupKey = `${normProp}|${tokenName}`;
        seen.add(dedupKey);
        list.push({
          property: normProp,
          tokenName,
          collection: entry?.collection || 'Figma Variable',
          variableId: entry?.id || varName,
          swiftToken: swiftTokenName(tokenName, entry?.collection || '', entry?.type || ''),
          vnptValue: entry?.vnptValue || fallback || '—',
          vibeClubValue: entry?.vibeClubValue || fallback || '—',
          isColor: entry?.type === 'COLOR' || /^(#|rgb|white|black)/i.test(fallback),
          swatchVnpt: entry?.swatchVnpt || (/^(#|rgb)/i.test(fallback) ? fallback : null),
          swatchVibe: entry?.swatchVibe || (/^(#|rgb)/i.test(fallback) ? fallback : null)
        });
      }
    }
    return list;
  }

  function visit(n, depth = 0) {
    if (!n || !n.tagName) return;
    const a = attrs(n);
    const st = parseInlineStyle(a.style || '');
    const isRoot = depth === 0;
    const iconBox = isIconContainer(n, a, st, depth);

    if (!isRoot && !iconBox && isInternalVectorNode(n, a, st)) {
      for (const c of n.childNodes || []) visit(c, depth);
      return;
    }

    const rawId = a['data-node-id'] || a.id?.replace(/^node-/, '').replace('_', ':') || (isRoot ? v.id : '');
    const dName = a['data-name'] || '';
    const textContent = (n.tagName === 'p' || n.tagName === 'button' && !(n.childNodes || []).some(c => c.tagName)) ? txt(n).trim() : '';
    const isInput = n.tagName === 'input' || n.tagName === 'textarea';
    const isText = n.tagName === 'p' || (!isRoot && !iconBox && !isInput && (n.childNodes || []).length === 1 && n.childNodes[0].nodeName === '#text' && txt(n).trim().length > 0);
    const isImg = n.tagName === 'img';

    const kind = iconBox
      ? 'icon'
      : isInput
      ? 'input'
      : isText
      ? 'text'
      : isImg
      ? 'image'
      : 'container';

    const role = isRoot
      ? 'Root Container'
      : kind === 'icon'
      ? 'Icon'
      : kind === 'input'
      ? 'Input'
      : kind === 'text'
      ? 'Text'
      : kind === 'image'
      ? 'Image'
      : a['data-demo-action'] !== undefined || n.tagName === 'button'
      ? 'Button'
      : 'Container';

    const name = isRoot
      ? `${p.displayName}`
      : dName || (kind === 'text' ? `Text "${(textContent || '').slice(0, 24)}"` : kind === 'input' ? (a.placeholder || a['aria-label'] || 'Input') : kind === 'image' ? 'Image' : 'Container');

    let widthStr, heightStr, sizingH = 'FIXED', sizingV = 'FIXED';
    if (isRoot) {
      sizingH = f.layoutSizingHorizontal || 'FIXED';
      sizingV = f.layoutSizingVertical || 'FIXED';
      widthStr = `${Number(v.width.toFixed(1))}px (${sizingH})`;
      heightStr = `${Number(v.height.toFixed(1))}px (${sizingV})`;
    } else {
      const wVal = cleanMetricValue(st.width);
      const hVal = cleanMetricValue(st.height);
      sizingH = wVal === '100%' || (st.flex && st.flex.startsWith('1')) ? 'FILL' : wVal && wVal !== 'auto' ? 'FIXED' : 'HUG';
      sizingV = hVal === '100%' ? 'FILL' : hVal && hVal !== 'auto' ? 'FIXED' : 'HUG';
      widthStr = wVal && wVal !== 'auto' ? `${wVal} (${sizingH})` : sizingH;
      heightStr = hVal && hVal !== 'auto' ? `${hVal} (${sizingV})` : sizingV;
    }

    let layoutMode = 'NONE', gapStr = null, paddingStr = null, radiusStr = null;
    if (isRoot && f.layoutMode && f.layoutMode !== 'NONE') {
      layoutMode = f.layoutMode === 'HORIZONTAL' ? 'HStack' : 'VStack';
      if (f.itemSpacing) gapStr = `${f.itemSpacing}pt`;
      if (f.paddingTop || f.paddingRight || f.paddingBottom || f.paddingLeft) {
        paddingStr = `${f.paddingTop || 0} ${f.paddingRight || 0} ${f.paddingBottom || 0} ${f.paddingLeft || 0}pt`;
      }
    } else if (st.display === 'flex' || st.display === 'inline-flex') {
      layoutMode = st['flex-direction'] === 'column' ? 'VStack' : 'HStack';
      if (st.gap && st.gap !== '0px') gapStr = cleanMetricValue(st.gap);
    } else if (kind === 'container') {
      layoutMode = 'ZStack';
    } else {
      layoutMode = pascalCase(kind);
    }

    if (!paddingStr) {
      const pt = cleanMetricValue(st['padding-top']), pr = cleanMetricValue(st['padding-right']), pb = cleanMetricValue(st['padding-bottom']), pl = cleanMetricValue(st['padding-left']);
      if (st.padding && st.padding !== '0' && st.padding !== '0px') paddingStr = cleanMetricValue(st.padding);
      else if (pt || pr || pb || pl) paddingStr = `${pt || '0'} ${pr || '0'} ${pb || '0'} ${pl || '0'}`;
    }

    if (isRoot && f.cornerRadius != null && f.cornerRadius > 0) {
      radiusStr = `${f.cornerRadius}pt`;
    } else if (isRoot && (f.topLeftRadius || f.topRightRadius || f.bottomLeftRadius || f.bottomRightRadius)) {
      const same4 = f.topLeftRadius === f.topRightRadius && f.topLeftRadius === f.bottomLeftRadius && f.topLeftRadius === f.bottomRightRadius;
      radiusStr = same4 ? `${f.topLeftRadius}pt` : `${f.topLeftRadius || 0}/${f.topRightRadius || 0}/${f.bottomRightRadius || 0}/${f.bottomLeftRadius || 0}pt`;
    } else if (st['border-radius'] && st['border-radius'] !== '0' && st['border-radius'] !== '0px') {
      radiusStr = cleanMetricValue(st['border-radius']);
    }

    let typography = null;
    if (kind === 'text' || kind === 'input') {
      let fSize = cleanMetricValue(st['font-size']) || '16px';
      let fLine = cleanMetricValue(st['line-height']) || '24px';
      let fWeight = cleanMetricValue(st['font-weight']) || '400';
      if (st.font && !st['font-size']) {
        const fm = st.font.match(/(\d+)\s+(\d+(?:\.\d+)?px)\/(\d+(?:\.\d+)?px)/);
        if (fm) { fWeight = fm[1]; fSize = fm[2]; fLine = fm[3]; }
      }
      const sample = isInput ? (a.placeholder || a.value || txt(n).trim() || 'Input') : txt(n).trim();
      typography = {
        fontFamily: 'SF Pro Display',
        fontSize: fSize,
        lineHeight: fLine,
        fontWeight: String(fWeight),
        color: cleanMetricValue(st.color) || 'inherit',
        sampleText: sample.slice(0, 80)
      };
    }

    const styleLiterals = {};
    const bg = cleanMetricValue(st.background || st['background-color'] || st['background-image']);
    if (bg && bg !== 'transparent' && bg !== 'none') styleLiterals.background = bg;
    if (st.outline && st.outline !== 'none') styleLiterals.border = cleanMetricValue(st.outline);
    if (st['box-shadow']) styleLiterals.shadow = cleanMetricValue(st['box-shadow']);
    if (st['backdrop-filter']) styleLiterals.backdropFilter = st['backdrop-filter'];

    const tokens = extractTokensFromNode(a, isRoot);

    const isMeaningful =
      isRoot ||
      tokens.length > 0 ||
      kind === 'text' ||
      kind === 'input' ||
      kind === 'icon' ||
      kind === 'image' ||
      Boolean(dName && (gapStr || paddingStr || radiusStr || Object.keys(styleLiterals).length > 0));

    if (isMeaningful) {
      layers.push({
        nodeId: rawId || v.id,
        figmaUrl: figmaNodeUrl(rawId || v.id),
        name,
        role,
        kind,
        depth: Math.min(depth, 4),
        dimensions: { width: widthStr, height: heightStr, sizingH, sizingV },
        layout: { mode: layoutMode, gap: gapStr, padding: paddingStr, radius: radiusStr },
        typography,
        styleLiterals,
        tokens
      });
    }

    if (iconBox) return;
    for (const c of n.childNodes || []) visit(c, isMeaningful ? depth + 1 : depth);
  }

  if (root) visit(root, 0);

  const rootLayer = layers[0] || {};
  const textLayers = layers.filter(l => l.kind === 'text' || l.kind === 'input');
  const iconLayers = layers.filter(l => l.kind === 'icon');
  const allTokens = [];
  const seenTok = new Set();
  for (const l of layers) {
    for (const t of l.tokens) {
      const k = `${t.property}|${t.tokenName}`;
      if (!seenTok.has(k)) {
        seenTok.add(k);
        allTokens.push({ layer: l.name, ...t });
      }
    }
  }

  const summaryMetrics = {
    id: v.id,
    name: v.name,
    family: variant.family,
    variantProperties: v.variantProperties || {},
    figmaUrl: variant.figmaUrl,
    dimensions: `${Number(v.width.toFixed(1))} × ${Number(v.height.toFixed(1))}pt`,
    sizing: `${f.layoutSizingHorizontal || 'FIXED'} × ${f.layoutSizingVertical || 'FIXED'}`,
    radius: rootLayer.layout?.radius || layers.find(l => l.layout?.radius)?.layout?.radius || '0pt',
    padding: rootLayer.layout?.padding || layers.find(l => l.layout?.padding)?.layout?.padding || '—',
    gap: rootLayer.layout?.gap || layers.find(l => l.layout?.gap)?.layout?.gap || '—',
    typography: textLayers.length
      ? textLayers.slice(0, 2).map(t => `${t.typography.fontSize}/${t.typography.lineHeight}`).join(' · ')
      : '—',
    iconSizes: iconLayers.length
      ? [...new Set(iconLayers.map(i => `${i.dimensions.width.split(' ')[0]}×${i.dimensions.height.split(' ')[0]}`))].join(', ')
      : '—',
    layerCount: layers.length,
    tokenCount: allTokens.length,
    primaryTokens: allTokens.slice(0, 4).map(t => ({ name: t.tokenName, swiftToken: t.swiftToken, vnpt: t.vnptValue, vibe: t.vibeClubValue, isColor: t.isColor, swatch: t.swatchVnpt }))
  };

  const { swiftuiCode, usageCode, compositionCode, tokensCode } = generateSwiftUIBundle({ p, v, variant, spec, layers, summaryMetrics, allTokens });
  const cleanHtmlCode = generateCleanHtmlCode({ p, v, variant, root, usedCssVars, catalog });

  return { anatomy: layers, allTokens, summaryMetrics, swiftuiCode, usageCode, compositionCode, tokensCode, cleanHtmlCode };
}

function swiftWeight(w) {
  const n = Number(w);
  if (n >= 700 || /bold/i.test(w)) return '.bold';
  if (n === 600 || /semibold/i.test(w)) return '.semibold';
  if (n === 500 || /medium/i.test(w)) return '.medium';
  return '.regular';
}

function extractColorFromLiteral(lit = '') {
  if (!lit) return null;
  const m = String(lit).match(/(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)|white|black)/i);
  return m ? m[1] : lit;
}

function swiftColorExpr(token, literalVal) {
  if (token) return token.swiftToken;
  const cleanColor = extractColorFromLiteral(literalVal);
  if (cleanColor) return `Color(hex: "${cleanColor}")`;
  return 'Color.primary';
}

function parsePxNumber(str, fallback = 0) {
  if (!str) return fallback;
  const s = String(str);
  if (s.includes('%') || /^(FILL|HUG|auto)$/i.test(s.trim())) return fallback;
  const m = s.match(/(-?\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) : fallback;
}

function sfSymbolForLayerName(name = '') {
  const low = name.toLowerCase();
  if (low.includes('arrow-left') || low.includes('back')) return 'arrow.left';
  if (low.includes('arrow-right') || low.includes('next')) return 'arrow.right';
  if (low.includes('chevron-right')) return 'chevron.right';
  if (low.includes('chevron-down') || low.includes('chevron')) return 'chevron.down';
  if (low.includes('search')) return 'magnifyingglass';
  if (low.includes('xmark-circle') || low.includes('clear')) return 'xmark.circle.fill';
  if (low.includes('xmark') || low.includes('close') || low.includes('dismiss')) return 'xmark';
  if (low.includes('check-circle') || low.includes('positive') || low.includes('success')) return 'checkmark.circle.fill';
  if (low.includes('check')) return 'checkmark';
  if (low.includes('exclamation') || low.includes('warning') || low.includes('alert') || low.includes('destructive')) return 'exclamationmark.circle.fill';
  if (low.includes('info')) return 'info.circle.fill';
  if (low.includes('bell') || low.includes('notification')) return 'bell.fill';
  if (low.includes('user') || low.includes('avatar') || low.includes('person')) return 'person.crop.circle.fill';
  if (low.includes('star')) return 'star.fill';
  if (low.includes('plus') || low.includes('add')) return 'plus';
  if (low.includes('minus')) return 'minus';
  if (low.includes('eye')) return 'eye';
  if (low.includes('calendar')) return 'calendar';
  return 'circle.grid.2x2.fill';
}

function generateSwiftUIBundle({ p, v, variant, spec, layers, summaryMetrics, allTokens }) {
  const structName = `DS${pascalCase(p.displayName)}`;
  const props = v.variantProperties || {};
  const propEntries = Object.entries(props);
  const rootLayer = layers[0] || {};
  const f = p.content.formats[v.format] || {};

  const callArgs = propEntries.map(([k, val]) => {
    const param = camelCase(k);
    if (/^(on|true|yes)$/i.test(val)) return `${param}: true`;
    if (/^(off|false|no)$/i.test(val)) return `${param}: false`;
    return `${param}: .${camelCase(val)}`;
  });

  const propDims = new Map();
  for (const vr of spec.variants) {
    for (const [k, val] of Object.entries(vr.variantProperties || {})) {
      if (!propDims.has(k)) propDims.set(k, new Set());
      propDims.get(k).add(val);
    }
  }

  const enumBlocks = [];
  const structProps = [];
  for (const [k, valuesSet] of propDims.entries()) {
    const values = [...valuesSet];
    const isBool = values.length <= 2 && values.every(x => /^(on|off|true|false|yes|no)$/i.test(x));
    const propIdent = camelCase(k);
    const curVal = props[k] ?? values[0];
    if (isBool) {
      const boolDefault = /^(on|true|yes)$/i.test(curVal);
      structProps.push(`    var ${propIdent}: Bool = ${boolDefault}`);
    } else {
      const enumName = `${pascalCase(k)}Option`;
      const cases = values.map(val => {
        const cIdent = camelCase(val);
        return `        case ${cIdent} = "${val.replaceAll('"', '\\"')}"`;
      });
      enumBlocks.push(`    enum ${enumName}: String, CaseIterable {\n${cases.join('\n')}\n    }`);
      structProps.push(`    var ${propIdent}: ${enumName} = .${camelCase(curVal)}`);
    }
  }

  const bodyLines = [];
  const childLayers = layers.slice(1);
  const isHorizontalRoot = f.layoutMode === 'HORIZONTAL' || rootLayer.layout?.mode?.startsWith('HStack');
  const isVerticalRoot = f.layoutMode === 'VERTICAL' || rootLayer.layout?.mode?.startsWith('VStack');
  const rootGapToken = rootLayer.tokens?.find(t => /gap|itemSpacing/i.test(t.property));
  const rootGapNum = f.itemSpacing ?? parsePxNumber(rootLayer.layout?.gap, 0);
  const rootGapExpr = rootGapToken ? rootGapToken.swiftToken : `${rootGapNum}`;

  const containerOpener = isHorizontalRoot
    ? `HStack(alignment: .center, spacing: ${rootGapExpr}) {`
    : isVerticalRoot
    ? `VStack(alignment: .leading, spacing: ${rootGapExpr}) {`
    : `ZStack {`;

  bodyLines.push(`        ${containerOpener}`);

  if (childLayers.length === 0) {
    bodyLines.push(`            Color.clear`);
  } else {
    for (const l of childLayers.slice(0, 12)) {
      if (l.kind === 'text') {
        const t = l.typography || {};
        const sizeNum = parsePxNumber(t.fontSize, 16);
        const lineNum = parsePxNumber(t.lineHeight, 24);
        const weightExpr = swiftWeight(t.fontWeight);
        const colorTok = l.tokens?.find(tk => /color|foreground/i.test(tk.property));
        const sizeTok = l.tokens?.find(tk => /font size/i.test(tk.property));
        const sizeExpr = sizeTok ? sizeTok.swiftToken : `${sizeNum}`;
        const fgExpr = swiftColorExpr(colorTok, t.color !== 'inherit' ? t.color : null);
        const textLiteral = (t.sampleText || l.name || 'Label').replaceAll('"', '\\"');
        bodyLines.push(`            Text("${textLiteral}")`);
        bodyLines.push(`                .font(.custom("SF Pro Display", size: ${sizeExpr}).weight(${weightExpr}))`);
        if (lineNum > sizeNum) bodyLines.push(`                .lineSpacing(${Math.max(0, Number((lineNum - sizeNum).toFixed(1)))})`);
        bodyLines.push(`                .foregroundStyle(${fgExpr})`);
      } else if (l.kind === 'input') {
        const t = l.typography || {};
        const sizeNum = parsePxNumber(t.fontSize, 16);
        const colorTok = l.tokens?.find(tk => /color|foreground/i.test(tk.property));
        const placeholder = (t.sampleText || 'Placeholder').replaceAll('"', '\\"');
        bodyLines.push(`            TextField("${placeholder}", text: .constant(""))`);
        bodyLines.push(`                .font(.custom("SF Pro Display", size: ${sizeNum}).weight(${swiftWeight(t.fontWeight)}))`);
        bodyLines.push(`                .foregroundStyle(${swiftColorExpr(colorTok, null)})`);
      } else if (l.kind === 'icon') {
        const wNum = parsePxNumber(l.dimensions.width, 24);
        const hNum = parsePxNumber(l.dimensions.height, 24);
        const sfName = sfSymbolForLayerName(l.name);
        bodyLines.push(`            Image(systemName: "${sfName}")`);
        bodyLines.push(`                .resizable()`);
        bodyLines.push(`                .scaledToFit()`);
        bodyLines.push(`                .frame(width: ${wNum}, height: ${hNum})`);
      } else if (l.kind === 'image') {
        const wNum = parsePxNumber(l.dimensions.width, Number(v.width.toFixed(1)));
        const hNum = parsePxNumber(l.dimensions.height, Number(v.height.toFixed(1)));
        bodyLines.push(`            Image("${camelCase(p.displayName)}_asset")`);
        bodyLines.push(`                .resizable()`);
        bodyLines.push(`                .scaledToFill()`);
        bodyLines.push(`                .frame(width: ${wNum}, height: ${hNum})`);
        bodyLines.push(`                .clipped()`);
      } else if (l.kind === 'container' && (l.tokens.length > 0 || Object.keys(l.styleLiterals).length > 0)) {
        const bgTok = l.tokens.find(tk => /background|fill/i.test(tk.property));
        const radNum = parsePxNumber(l.layout?.radius, 0);
        if (bgTok || l.styleLiterals.background) {
          bodyLines.push(`            RoundedRectangle(cornerRadius: ${radNum}, style: .continuous)`);
          bodyLines.push(`                .fill(${swiftColorExpr(bgTok, l.styleLiterals.background)})`);
        }
      }
    }
  }

  bodyLines.push(`        }`);

  const pt = f.paddingTop ?? parsePxNumber(rootLayer.layout?.padding?.split(' ')[0], 0);
  const pr = f.paddingRight ?? parsePxNumber(rootLayer.layout?.padding?.split(' ')[1], pt);
  const pb = f.paddingBottom ?? parsePxNumber(rootLayer.layout?.padding?.split(' ')[2], pt);
  const pl = f.paddingLeft ?? parsePxNumber(rootLayer.layout?.padding?.split(' ')[3], pr);
  const padXTok = rootLayer.tokens?.find(tk => tk.property === 'Padding X' || tk.property === 'Padding');
  const padYTok = rootLayer.tokens?.find(tk => tk.property === 'Padding Y' || tk.property === 'Padding');
  if (pt || pr || pb || pl) {
    if (pt === pb && pl === pr && pt === pl) {
      bodyLines.push(`        .padding(${padXTok ? padXTok.swiftToken : pt})`);
    } else if (pt === pb && pl === pr) {
      if (pl) bodyLines.push(`        .padding(.horizontal, ${padXTok ? padXTok.swiftToken : pl})`);
      if (pt) bodyLines.push(`        .padding(.vertical, ${padYTok ? padYTok.swiftToken : pt})`);
    } else {
      bodyLines.push(`        .padding(EdgeInsets(top: ${pt}, leading: ${pl}, bottom: ${pb}, trailing: ${pr}))`);
    }
  }

  const sH = f.layoutSizingHorizontal || 'FIXED';
  const sV = f.layoutSizingVertical || 'FIXED';
  const wNum = Number(v.width.toFixed(1));
  const hNum = Number(v.height.toFixed(1));
  if (sH === 'FIXED' && sV === 'FIXED') {
    bodyLines.push(`        .frame(width: ${wNum}, height: ${hNum})`);
  } else if (sH === 'FIXED' && sV === 'HUG') {
    bodyLines.push(`        .frame(width: ${wNum})`);
  } else if (sH === 'HUG' && sV === 'FIXED') {
    bodyLines.push(`        .frame(height: ${hNum})`);
  } else if (sH === 'FILL') {
    bodyLines.push(`        .frame(maxWidth: .infinity, minHeight: ${hNum})`);
  }

  const rootBgTok = rootLayer.tokens?.find(tk => /background|fill/i.test(tk.property));
  const rootRadTok = rootLayer.tokens?.find(tk => /radius|corner/i.test(tk.property));
  const radNum = f.cornerRadius ?? parsePxNumber(rootLayer.layout?.radius, 0);
  const radExpr = rootRadTok ? rootRadTok.swiftToken : `${radNum}`;

  if (rootBgTok || rootLayer.styleLiterals?.background) {
    bodyLines.push(`        .background(${swiftColorExpr(rootBgTok, rootLayer.styleLiterals?.background)})`);
  }
  if (radNum >= 999) {
    bodyLines.push(`        .clipShape(Capsule())`);
  } else if (radNum > 0) {
    bodyLines.push(`        .clipShape(RoundedRectangle(cornerRadius: ${radExpr}, style: .continuous))`);
  }

  const rootStrokeTok = rootLayer.tokens?.find(tk => /border|stroke/i.test(tk.property));
  const strokeWeight = f.strokeWeight || (rootLayer.styleLiterals?.border ? 1 : 0);
  if (rootStrokeTok || (strokeWeight > 0 && rootLayer.styleLiterals?.border)) {
    const shapeExpr = radNum >= 999 ? 'Capsule()' : `RoundedRectangle(cornerRadius: ${radExpr}, style: .continuous)`;
    bodyLines.push(`        .overlay(`);
    bodyLines.push(`            ${shapeExpr}`);
    bodyLines.push(`                .stroke(${swiftColorExpr(rootStrokeTok, rootLayer.styleLiterals?.border)}, lineWidth: ${strokeWeight || 1})`);
    bodyLines.push(`        )`);
  }

  // 1. Clean Usage Snippet (like shadcn/ui Usage section)
  const usageCode = [
    `import SwiftUI`,
    ``,
    `struct ${structName}Example: View {`,
    `    var body: some View {`,
    callArgs.length
      ? `        ${structName}(\n            ${callArgs.join(',\n            ')}\n        )`
      : `        ${structName}()`,
    `    }`,
    `}`
  ].join('\n');

  // 2. Clean Composition Tree (like shadcn/ui Composition section)
  const compLines = [`${structName} (${rootLayer.layout?.mode || 'View'}${rootLayer.layout?.gap ? ` · spacing: ${rootLayer.layout.gap}` : ''})`];
  childLayers.slice(0, 10).forEach((l, idx, arr) => {
    const isLast = idx === arr.length - 1;
    const branch = l.depth > 1 ? `│   ${isLast ? '└── ' : '├── '}` : `${isLast ? '└── ' : '├── '}`;
    const detail = l.kind === 'text'
      ? `Text · ${l.typography?.fontSize || '16px'}/${l.typography?.lineHeight || '24px'}`
      : l.kind === 'icon'
      ? `Image · ${l.dimensions.width.split(' ')[0]}×${l.dimensions.height.split(' ')[0]}`
      : l.kind === 'input'
      ? `TextField`
      : `${l.layout?.mode || 'View'}${l.layout?.gap ? ` · spacing: ${l.layout.gap}` : ''}`;
    compLines.push(`${branch}${pascalCase(l.name)} (${detail})`);
  });
  const compositionCode = compLines.join('\n');

  // 3. Clean DSTokens.swift snippet for this component
  const colorToks = allTokens.filter(t => t.swiftToken.startsWith('DSColor.'));
  const spaceToks = allTokens.filter(t => t.swiftToken.startsWith('DSSpacing.'));
  const radToks = allTokens.filter(t => t.swiftToken.startsWith('DSRadius.'));
  const typoToks = allTokens.filter(t => t.swiftToken.startsWith('DSTypography.'));

  const tokensCode = [
    `import SwiftUI`,
    ``,
    `enum DSBrand: String, CaseIterable {`,
    `    case vnpt = "VNPT"`,
    `    case vibeClub = "VIBE CLUB"`,
    `}`,
    ...(colorToks.length ? [
      ``,
      `enum DSColor {`,
      ...([...new Map(colorToks.map(t => [t.swiftToken, t])).values()].map(t =>
        `    /// ${t.tokenName} — VNPT: ${t.vnptValue} | VIBE CLUB: ${t.vibeClubValue}\n    static let ${t.swiftToken.split('.').pop()} = Color(hex: "${extractColorFromLiteral(t.vnptValue) || '#3079FF'}")`
      )),
      `}`
    ] : []),
    ...(spaceToks.length ? [
      ``,
      `enum DSSpacing {`,
      ...([...new Map(spaceToks.map(t => [t.swiftToken, t])).values()].map(t =>
        `    static let ${t.swiftToken.split('.').pop()}: CGFloat = ${parsePxNumber(t.vnptValue, 8)}`
      )),
      `}`
    ] : []),
    ...(radToks.length ? [
      ``,
      `enum DSRadius {`,
      ...([...new Map(radToks.map(t => [t.swiftToken, t])).values()].map(t =>
        `    static let ${t.swiftToken.split('.').pop()}: CGFloat = ${parsePxNumber(t.vnptValue, 12)}`
      )),
      `}`
    ] : []),
    ...(typoToks.length ? [
      ``,
      `enum DSTypography {`,
      `    enum Size {`,
      ...([...new Map(typoToks.filter(t => t.swiftToken.includes('.Size.')).map(t => [t.swiftToken, t])).values()].map(t =>
        `        static let ${t.swiftToken.split('.').pop()}: CGFloat = ${parsePxNumber(t.vnptValue, 16)}`
      )),
      `    }`,
      `}`
    ] : [])
  ].join('\n');

  // 4. Full SwiftUI Component Code
  const swiftuiCode = [
    `import SwiftUI`,
    ``,
    `struct ${structName}: View {`,
    ...(enumBlocks.length ? [enumBlocks.join('\n\n'), ''] : []),
    ...(structProps.length ? structProps : []),
    ``,
    `    var body: some View {`,
    ...bodyLines,
    `    }`,
    `}`,
    ``,
    `#Preview {`,
    `    ${structName}(${callArgs.join(', ')})`,
    `}`
  ].join('\n');

  return { swiftuiCode, usageCode, compositionCode, tokensCode };
}

function formatHtmlTree(node, indent = 0) {
  const pad = '  '.repeat(indent);
  if (node.nodeName === '#text') {
    const t = node.value.trim();
    return t ? `${pad}${t}\n` : '';
  }
  if (!node.tagName) {
    return (node.childNodes || []).map(c => formatHtmlTree(c, indent)).join('');
  }
  const a = attrs(node);
  const keepAttrs = ['data-node-id', 'data-name', 'data-variant', 'data-component', 'role', 'type', 'aria-label', 'aria-checked', 'aria-pressed', 'placeholder', 'value', 'src', 'width', 'height', 'disabled', 'style']
    .filter(k => k in a && a[k] !== '')
    .map(k => `${k}="${String(a[k]).replaceAll('"', '&quot;')}"`)
    .join(' ');
  const open = `<${node.tagName}${keepAttrs ? ' ' + keepAttrs : ''}>`;
  if (['img', 'input', 'br', 'hr'].includes(node.tagName)) {
    return `${pad}${open}\n`;
  }
  const children = (node.childNodes || []).filter(c => c.nodeName !== '#text' || c.value.trim());
  if (children.length === 1 && children[0].nodeName === '#text') {
    return `${pad}${open}${children[0].value.trim()}</${node.tagName}>\n`;
  }
  const inner = children.map(c => formatHtmlTree(c, indent + 1)).join('');
  return `${pad}${open}\n${inner}${pad}</${node.tagName}>\n`;
}

function generateCleanHtmlCode({ p, v, variant, root, usedCssVars, catalog }) {
  const vnptVars = [];
  const vibeVars = [];
  for (const cssKey of usedCssVars) {
    const entry = catalog.byCssVar.get(cssKey);
    if (entry) {
      vnptVars.push(`  ${cssKey}: ${entry.vnptCss};`);
      vibeVars.push(`  ${cssKey}: ${entry.vibeClubCss};`);
    }
  }
  const cssHeader = vnptVars.length
    ? `<style>\n[data-brand="VNPT"] {\n${vnptVars.join('\n')}\n}\n[data-brand="VIBE CLUB"] {\n${vibeVars.join('\n')}\n}\n</style>\n\n`
    : '';
  const htmlBody = root ? formatHtmlTree(root, 0).trim() : '';
  return `${cssHeader}${htmlBody}`;
}
