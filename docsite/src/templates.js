import {renderMobileComponent} from './component-view.js';
export const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const safeJSON = x => JSON.stringify(x).replace(/</g,'\\u003c');
export const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const icon = (name, size=16) => {
 const paths={search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',code:'<path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-12-2 24"/>',preview:'<rect x="3" y="4" width="18" height="13" rx="3"/><path d="M8 21h8m-4-4v4"/>',copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',moon:'<path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z"/>',monitor:'<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 22h8m-4-4v4"/>',chevron:'<path d="m8 10 4 4 4-4"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',external:'<path d="M14 3h7v7m0-7L10 14M10 3H3v18h18v-7"/>',bookmark:'<path d="M6 3h12v18l-6-4-6 4Z"/>',toc:'<path d="M4 5h16M4 10h12M4 15h8"/>',check:'<path d="m5 12 4 4 10-10"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',figma:'<path d="M12 12a4 4 0 1 1 8 0 4 4 0 0 1-8 0ZM12 8H8a4 4 0 1 1 0-8h8a4 4 0 0 1 0 8M12 8H8a4 4 0 0 0 0 8h4M12 0v20a4 4 0 1 1-4-4"/>',github:'<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>'};
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]||paths.code}</svg>`;
};
export const codeBlock = (code, lang='json') => `<div class="code-block"><div class="code-label">${lang}<button class="icon-button" data-copy aria-label="Copy code">${icon('copy')}</button></div><pre><code>${escape(code)}</code></pre></div>`;
export const note = (text, title='Source note') => `<aside class="callout"><strong>${escape(title)}</strong><p>${text}</p></aside>`;
export const table = (headers, rows) => `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
export const section = (id,title,body) => `<section id="${id}" class="doc-section"><h2><a href="#${id}">${escape(title)}</a></h2>${body}</section>`;
export const sourceURL = id => `https://www.figma.com/design/LEPP6mucy8IwApPlDQ7VAH/-Mobile-App--Design-System?node-id=${id.replaceAll(':','-')}`;
export const sourceLink = (id, label='Figma') => `<a class="source-link" href="${sourceURL(id)}" target="_blank" rel="noreferrer">${escape(label)} ${icon('external',12)}</a>`;
export const tokenVar = t => `--ds-${slug(t.collection)}-${slug(t.name)}`;
export const cssValue = t => t.type==='color' ? `rgba(${t.value.components.map(v=>Math.round(v*255)).join(', ')}, ${Number(t.value.alpha??1).toFixed(3)})` : t.type==='string' ? `"${String(t.value).replaceAll('"','\\"')}"` : String(t.value);
export const rgba = t => t.type==='color' ? cssValue(t) : '';
const propRows = p => p.content.components.filter(c=>c.properties).flatMap(c=>Object.entries(c.properties).map(([name,v])=>[escape(c.name),`<code>${escape(name)}</code>`,`<code>${escape(v.type)}</code>`,escape(v.defaultValue),v.variantOptions?.map(x=>`<code>${escape(x)}</code>`).join(' · ')||'—']));
export function description(p) {
 const found=p.content.components.find(c=>c.type==='COMPONENT_SET' && c.description)?.description;
 if(found)return found;
 const texts=p.content.texts.filter(t=>!t.hiddenOnly && t.value.length>60 && !/^https?:/.test(t.value));
 return texts[0]?.value || `${p.displayName} trong [Mobile App] Design System.`;
}
export function pageHeader(title,desc){return `<div class="page-heading"><div><h1>${escape(title)}</h1>${desc?`<p class="lead">${escape(desc)}</p>`:''}</div><button class="icon-button" data-bookmark aria-label="Bookmark ${escape(title)}" aria-pressed="false">${icon('bookmark',18)}</button></div>`;}
export function textArchive(p){
 return `<div class="archive-controls"><input type="search" data-text-filter placeholder="Tìm nội dung trong trang…" aria-label="Tìm nội dung nguồn"><a href="/data/pages/${p.source.pageId.replace(':','-')}.json" download class="subtle-link">Download JSON ${icon('download',14)}</a></div><div class="source-texts">${p.content.texts.map(t=>`<div class="source-text" data-text-row><p>${escape(t.value).replaceAll('\n','<br>')}</p><div class="text-meta">${t.hiddenOnly?'<span class="tag">Hidden in Figma</span>':''}${sourceLink(t.nodes[0],`${t.nodes.length} text node${t.nodes.length>1?'s':''}`)}<details><summary>Source IDs</summary><code>${escape(t.nodes.join('\n'))}</code><p>Section IDs: ${escape(t.sections.join(', '))}</p></details></div></div>`).join('')}</div>`;
}
export function sourceGallery(p,I){
 const v=I.visuals.filter(v=>v.pageId===p.source.pageId);
 return v.length?`<div class="source-gallery">${v.map(v=>`<figure><a href="/${v.relativePath}" target="_blank"><img loading="lazy" src="/${v.relativePath}" alt="Figma reference: ${escape(v.nodeName)}" width="${v.image.width}" height="${v.image.height}"></a><figcaption>${escape(v.nodeName)} · ${sourceLink(v.nodeId)}<span>Figma source reference</span></figcaption></figure>`).join('')}</div>`:note('Trang nguồn không có vùng preview được xuất. Nội dung và metadata ở bên dưới.');
}
export function componentCatalog(p){return `<div class="archive-controls"><input type="search" data-component-filter placeholder="Tìm component / variant…" aria-label="Tìm variant"><span class="meta">${p.content.counts.componentSets} sets · ${p.content.counts.components} components</span></div><div class="component-catalog">${p.content.components.map(c=>`<details class="component-record" data-component-row><summary><span>${c.type==='COMPONENT_SET'?'<span class="component-symbol">◇</span>':'<span class="component-symbol">◈</span>'} ${escape(c.name)}</span><span class="meta">${Number(c.width.toFixed(2))} × ${Number(c.height.toFixed(2))}</span></summary><div class="record-body">${c.description?`<p>${escape(c.description)}</p>`:''}${sourceLink(c.id,c.id)}${codeBlock(JSON.stringify({id:c.id,key:c.key,name:c.name,type:c.type,variantProperties:c.variantProperties,properties:c.properties,dimensions:{width:c.width,height:c.height},spec:p.content.formats[c.format]},null,2))}</div></details>`).join('')}</div>`;}
export function bindingTable(p,I){
 const vars=new Map([...I.figmaVariables,...I.externalReferences.variables.map(x=>x.record),...I.externalReferences.aliasTargetVariables.map(x=>x.record)].filter(Boolean).map(v=>[v.id,v]));
 return table(['Variable','Fields','Occurrences','Source'],Object.entries(p.content.variables).map(([id,v])=>{const r=vars.get(id);return [`<code>${escape(r?.name||id)}</code>${r?.remote?'<span class="tag">Remote</span>':''}`,escape((Array.isArray(v.fields)?v.fields:Object.keys(v.fields)).join(', ')),escape(v.count),`<code class="break">${escape(id)}</code>`]}));
}

function camelToken(str){
 const s=String(str??'').replace(/[^a-zA-Z0-9]+/g,' ').trim().split(/\s+/).map((w,i)=>i===0?w.toLowerCase():w.charAt(0).toUpperCase()+w.slice(1).toLowerCase()).join('');
 return /^[0-9]/.test(s)?'x'+s:(s||'value');
}
function swiftTokenName(collection,name){
 if(collection==='1. Color modes')return `DSColor.${camelToken(name)}`;
 if(collection==='_Global Colors')return `DSPalette.${camelToken(name)}`;
 if(collection==='2. Radius')return `DSRadius.${camelToken(name.replace(/^radius-/,''))}`;
 if(collection==='3. Spacing')return `DSSpacing.${camelToken(name.replace(/^spacing-/,''))}`;
 if(collection==='_Global Dimension')return `DSDimension.${camelToken(name)}`;
 if(collection==='4. Typography')return `DSTypography.${camelToken(name.replace(/^font\//,''))}`;
 return `DSToken.${camelToken(name)}`;
}
function formatHexAlpha(val){
 if(!val||!val.hex)return '';
 const a=val.alpha??1;
 return a<0.999?`${val.hex} · ${Math.round(a*100)}%`:val.hex;
}
function isLightSwatch(val){
 if(!val?.components)return true;
 const [r,g,b]=val.components,a=val.alpha??1;
 const lum=(0.2126*r+0.7152*g+0.0722*b)*a+(1-a);
 return lum>0.62;
}

export function tokenRows(tokens){return tokens.map(t=>`<tr data-token-row data-name="${escape((t.name+' '+t.alias?.targetVariableName).toLowerCase())}" data-mode="${escape(t.mode)}"><td><button class="token-name" data-token="${escape(t.figmaVariableId)}" data-mode="${escape(t.mode)}"><code>${escape(t.name)}</code></button></td><td>${t.type==='color'?`<span class="swatch" style="--swatch:${rgba(t)}"></span>`:t.type==='number'?`<span class="dimension-sample" style="width:${Math.min(t.value,80)}px"></span>`:'Aa'}<code>${escape(t.type==='color'?t.value.hex:t.value)}</code>${t.type==='color'&&t.value.alpha<1?`<span class="meta"> α ${t.value.alpha.toFixed(2)}</span>`:''}</td><td>${t.alias?`<code class="alias">${escape(t.alias.targetVariableSetName)}/${escape(t.alias.targetVariableName)}</code>`:'<span class="meta">Literal</span>'}</td><td><button class="icon-button" data-copy-value="${escape(cssValue(t))}" aria-label="Copy ${escape(t.name)} value">${icon('copy',14)}</button></td></tr>`).join('');}

function renderPrimitiveColorsPage(collection,tokens){
 const groups=new Map();
 for(const t of tokens){
  const parts=t.name.split('/');
  let themeGroup='Base',family='Base';
  if(parts[0]==='Light'||parts[0]==='Dark'){
   themeGroup=parts[0];
   family=parts[1]||'Default';
  }else{
   themeGroup='Base';
   family=parts[0]||'Base';
  }
  const key=`${themeGroup}::${family}`;
  if(!groups.has(key))groups.set(key,{themeGroup,family,items:[]});
  groups.get(key).items.push(t);
 }
 const renderGroup=g=>{
  const cards=g.items.map(t=>{
   const step=t.name.split('/').pop();
   const hexLabel=formatHexAlpha(t.value);
   const copyVal=t.value.alpha!=null&&t.value.alpha<0.999?cssValue(t):t.value.hex;
   const light=isLightSwatch(t.value);
   const swiftTok=swiftTokenName(collection.sourceCollectionName,t.name);
   return `<div class="spectrum-swatch-card" data-token-row data-palette-group="${escape(g.themeGroup)}" data-mode="${escape(t.mode)}" data-name="${escape((t.name+' '+hexLabel+' '+swiftTok).toLowerCase())}">
    <button type="button" class="spectrum-swatch-surface ${light?'is-light':'is-dark'}" style="--swatch:${rgba(t)}" data-copy-value="${escape(copyVal)}" aria-label="Copy ${escape(t.name)} (${escape(copyVal)})">
     <span class="spectrum-copy-pill">${icon('copy',12)} Copy</span>
    </button>
    <div class="spectrum-swatch-info">
     <div class="spectrum-swatch-top">
      <button type="button" class="token-name spectrum-step-name" data-token="${escape(t.figmaVariableId)}" data-mode="${escape(t.mode)}">${escape(step)}</button>
      <button type="button" class="swatch-swift-copy" data-copy-value="${escape(swiftTok)}" title="Copy SwiftUI token ${escape(swiftTok)}">${icon('code',12)}</button>
     </div>
     <code class="spectrum-swatch-hex">${escape(hexLabel)}</code>
    </div>
   </div>`;
  }).join('');
  return `<div class="spectrum-palette-block" data-palette-block data-palette-theme="${escape(g.themeGroup)}">
   <div class="spectrum-palette-header">
    <div>
     <h3>${escape(g.family)}</h3>
     <code>${escape(g.themeGroup === 'Base' ? g.family : `${g.themeGroup}/${g.family}`)}</code>
    </div>
    <span class="tag">${escape(g.themeGroup)} · ${g.items.length} shades</span>
   </div>
   <div class="spectrum-scale-grid">${cards}</div>
  </div>`;
 };
 const lightBlocks=[...groups.values()].filter(g=>g.themeGroup==='Light').map(renderGroup).join('');
 const darkBlocks=[...groups.values()].filter(g=>g.themeGroup==='Dark').map(renderGroup).join('');
 const baseBlocks=[...groups.values()].filter(g=>g.themeGroup==='Base').map(renderGroup).join('');

 return pageHeader('Primitive colors','Bảng màu gốc (Light, Dark và Base Alpha) chuẩn hoá theo dải sắc độ 1–10. Nhấp vào ô màu bất kỳ để copy mã màu hoặc nhấp tên cấp độ để xem chi tiết token.')+
  `<div class="foundation-toolbar">
   <div class="foundation-search-wrap">${icon('search',15)}<input type="search" data-token-filter placeholder="Tìm bảng màu hoặc mã HEX (vd: Brand, Green, #3079FF)…" aria-label="Search primitive colors"></div>
   <div class="segmented" role="tablist" aria-label="Palette mode filter">
    <button type="button" role="tab" data-palette-filter="all" aria-selected="true">All (${tokens.length})</button>
    <button type="button" role="tab" data-palette-filter="Light" aria-selected="false">Light</button>
    <button type="button" role="tab" data-palette-filter="Dark" aria-selected="false">Dark</button>
    <button type="button" role="tab" data-palette-filter="Base" aria-selected="false">Base & Alpha</button>
   </div>
   <a href="/data/tokens.json" download class="mini-button">${icon('download',13)} Tokens JSON</a>
  </div>`+
  section('light-palettes','Light Mode Palettes',`<div class="spectrum-palettes-stack">${lightBlocks}</div>`)+
  section('dark-palettes','Dark Mode Palettes',`<div class="spectrum-palettes-stack">${darkBlocks}</div>`)+
  section('base-palettes','Base & Alpha Scales',`<div class="spectrum-palettes-stack">${baseBlocks}</div>`);
}

function renderSemanticColorsPage(collection,tokens){
 const byName=new Map();
 for(const t of tokens){
  if(!byName.has(t.name))byName.set(t.name,{});
  byName.get(t.name)[t.mode]=t;
 }
 const categories=[
  {id:'bg-tokens',title:'Background Surfaces (bg/*)',prefix:'bg/'},
  {id:'content-tokens',title:'Content & Text (content/*)',prefix:'content/'},
  {id:'border-tokens',title:'Border & Stroke (border/*)',prefix:'border/'},
  {id:'transparent-tokens',title:'Transparent Overlays (transparent/*)',prefix:'transparent/'}
 ];
 const renderCard=(name,modesObj)=>{
  const vnpt=modesObj['VNPT']||Object.values(modesObj)[0];
  const vibe=modesObj['VIBE CLUB']||vnpt;
  const swiftTok=swiftTokenName('1. Color modes',name);
  const vnptHex=formatHexAlpha(vnpt.value),vibeHex=formatHexAlpha(vibe.value);
  const vnptCopy=vnpt.value.alpha!=null&&vnpt.value.alpha<0.999?cssValue(vnpt):vnpt.value.hex;
  const vibeCopy=vibe.value.alpha!=null&&vibe.value.alpha<0.999?cssValue(vibe):vibe.value.hex;
  const vnptLight=isLightSwatch(vnpt.value),vibeLight=isLightSwatch(vibe.value);
  const searchStr=[name,swiftTok,vnptHex,vibeHex,vnpt.alias?.targetVariableName,vibe.alias?.targetVariableName].filter(Boolean).join(' ').toLowerCase();
  return `<div class="semantic-color-card" data-token-row data-mode="VNPT" data-name="${escape(searchStr)}">
   <div class="semantic-swatch-split">
    <button type="button" class="semantic-swatch-half ${vnptLight?'is-light':'is-dark'}" data-brand-pane="VNPT" style="--swatch:${rgba(vnpt)}" data-copy-value="${escape(vnptCopy)}" aria-label="Copy VNPT ${escape(name)} (${escape(vnptCopy)})">
     <span class="semantic-brand-tag">VNPT</span>
     <span class="semantic-hex-tag">${escape(vnptHex)}</span>
    </button>
    <button type="button" class="semantic-swatch-half ${vibeLight?'is-light':'is-dark'}" data-brand-pane="VIBE CLUB" style="--swatch:${rgba(vibe)}" data-copy-value="${escape(vibeCopy)}" aria-label="Copy VIBE CLUB ${escape(name)} (${escape(vibeCopy)})">
     <span class="semantic-brand-tag">VIBE CLUB</span>
     <span class="semantic-hex-tag">${escape(vibeHex)}</span>
    </button>
   </div>
   <div class="semantic-card-body">
    <div class="semantic-card-head">
     <button type="button" class="token-name" data-token="${escape(vnpt.figmaVariableId)}" data-mode="VNPT"><code>${escape(name)}</code></button>
    </div>
    <button type="button" class="swift-token-pill" data-copy-value="${escape(swiftTok)}" title="Copy SwiftUI Token">
     <code>${escape(swiftTok)}</code>${icon('copy',12)}
    </button>
    <div class="semantic-alias-list">
     <div data-brand-pane="VNPT"><span>VNPT</span><code>${escape(vnpt.alias?vnpt.alias.targetVariableName:'Literal')}</code></div>
     <div data-brand-pane="VIBE CLUB"><span>VIBE</span><code>${escape(vibe.alias?vibe.alias.targetVariableName:'Literal')}</code></div>
    </div>
   </div>
  </div>`;
 };

 const sectionsHtml=categories.map(cat=>{
  const entries=[...byName.entries()].filter(([name])=>name.startsWith(cat.prefix));
  return section(cat.id,cat.title,`<div class="semantic-color-grid">${entries.map(([n,m])=>renderCard(n,m)).join('')}</div>`);
 }).join('');

 return pageHeader('Color modes','Semantic color tokens ánh xạ tự động giữa hai thương hiệu VNPT và VIBE CLUB cho Background, Content, Border và Overlay.')+
  `<div class="foundation-toolbar">
   <div class="foundation-search-wrap">${icon('search',15)}<input type="search" data-token-filter placeholder="Tìm semantic token (vd: bg/brand, content/neutral, DSColor)…" aria-label="Search semantic color tokens"></div>
   <div class="segmented" role="tablist" aria-label="Brand view mode">
    <button type="button" role="tab" data-brand-view="both" aria-selected="true">VNPT + VIBE CLUB</button>
    <button type="button" role="tab" data-brand-view="VNPT" aria-selected="false">VNPT</button>
    <button type="button" role="tab" data-brand-view="VIBE CLUB" aria-selected="false">VIBE CLUB</button>
   </div>
   <a href="/tokens.css" download class="mini-button">${icon('download',13)} tokens.css</a>
  </div>`+sectionsHtml;
}

function renderRadiusTokensPage(collection,tokens){
 const cards=tokens.map(t=>{
  const swiftTok=swiftTokenName(collection.sourceCollectionName,t.name);
  const px=Number(t.value)||0;
  const previewRadius=Math.min(px,44);
  return `<div class="foundation-visual-card radius-card" data-token-row data-mode="${escape(t.mode)}" data-name="${escape((t.name+' '+swiftTok+' '+px).toLowerCase())}">
   <div class="radius-stage">
    <div class="radius-preview-box" style="border-radius:${previewRadius}px">
     <span>${px}pt</span>
    </div>
   </div>
   <div class="foundation-card-meta">
    <div class="foundation-card-row">
     <button type="button" class="token-name" data-token="${escape(t.figmaVariableId)}" data-mode="${escape(t.mode)}"><code>${escape(t.name)}</code></button>
     <span class="tag">${px}pt</span>
    </div>
    <button type="button" class="swift-token-pill" data-copy-value="${escape(swiftTok)}"><code>${escape(swiftTok)}</code>${icon('copy',12)}</button>
   </div>
  </div>`;
 }).join('');
 return pageHeader('Radius','Hệ thống bo góc (Corner Radius) từ 0pt đến Pill/Circle (999pt) đồng bộ trực tiếp với SwiftUI RoundedRectangle.')+
  `<div class="foundation-toolbar">
   <div class="foundation-search-wrap">${icon('search',15)}<input type="search" data-token-filter placeholder="Tìm token radius (vd: radius-16x, DSRadius.full)…" aria-label="Search radius tokens"></div>
  </div>`+
  section('radius-scale','Corner Radius Scale',`<div class="foundation-cards-grid">${cards}</div>`);
}

function renderSpacingOrDimensionPage(collection,tokens){
 const isSpacing=collection.sourceCollectionName==='3. Spacing';
 const title=isSpacing?'Spacing':'Primitive dimensions';
 const lead=isSpacing
  ?'Khoảng cách chuẩn (Inset, Inline, Stack) dùng cho padding và gap trong Auto Layout / SwiftUI Stack.'
  :'Thang kích thước cơ sở (Base Dimension Scale) làm gốc cho Spacing, Radius và Typography.';
 const rows=tokens.map(t=>{
  const swiftTok=swiftTokenName(collection.sourceCollectionName,t.name);
  const px=Number(t.value)||0;
  const barWidth=px===0?2:Math.min(Math.round(px*1.75),360);
  return `<div class="spacing-scale-row" data-token-row data-mode="${escape(t.mode)}" data-name="${escape((t.name+' '+swiftTok+' '+px).toLowerCase())}">
   <div class="spacing-row-id">
    <button type="button" class="token-name" data-token="${escape(t.figmaVariableId)}" data-mode="${escape(t.mode)}"><code>${escape(t.name)}</code></button>
    <button type="button" class="swift-token-pill" data-copy-value="${escape(swiftTok)}"><code>${escape(swiftTok)}</code>${icon('copy',12)}</button>
   </div>
   <div class="spacing-row-value">
    <strong>${px}pt</strong>
    <span>${(px/16).toFixed(px%4===0?2:3).replace(/\.?0+$/,'')}rem</span>
   </div>
   <div class="spacing-row-visual">
    <div class="spacing-ruler-bar" style="width:${barWidth}px"></div>
    <span class="spacing-ruler-label">${px}px</span>
   </div>
  </div>`;
 }).join('');
 return pageHeader(title,lead)+
  `<div class="foundation-toolbar">
   <div class="foundation-search-wrap">${icon('search',15)}<input type="search" data-token-filter placeholder="Tìm kích thước (vd: 16x, 24x, DSSpacing)…" aria-label="Search spacing tokens"></div>
  </div>`+
  section('scale','Visual Scale',`<div class="spacing-scale-list">${rows}</div>`);
}

function renderTypographyTokensPage(collection,tokens){
 const families=tokens.filter(t=>t.name.startsWith('font/Family/'));
 const weights=tokens.filter(t=>t.name.startsWith('font/Weight/'));
 const sizes=tokens.filter(t=>t.name.startsWith('font/Size/'));
 const lineHeights=tokens.filter(t=>t.name.startsWith('font/Line-height/'));

 const familyCards=families.map(t=>{
  const platform=t.name.split('/').pop();
  const swiftTok=swiftTokenName(collection.sourceCollectionName,t.name);
  return `<div class="type-token-card family-card" data-token-row data-mode="${escape(t.mode)}" data-name="${escape((t.name+' '+t.value+' '+swiftTok).toLowerCase())}">
   <div class="family-card-top">
    <div>
     <span class="tag">${escape(platform)}</span>
     <h3>${escape(t.value)}</h3>
    </div>
    <span class="family-big-aa" style="font-family:'${escape(t.value)}',-apple-system,sans-serif">Aa</span>
   </div>
   <p class="family-alphabet" style="font-family:'${escape(t.value)}',-apple-system,sans-serif">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz · 0123456789</p>
   <div class="foundation-card-row">
    <button type="button" class="token-name" data-token="${escape(t.figmaVariableId)}" data-mode="${escape(t.mode)}"><code>${escape(t.name)}</code></button>
    <button type="button" class="swift-token-pill" data-copy-value="${escape(swiftTok)}"><code>${escape(swiftTok)}</code>${icon('copy',12)}</button>
   </div>
  </div>`;
 }).join('');

 const weightCards=weights.map(t=>{
  const wNum=/Bold/i.test(t.value)?700:/Medium/i.test(t.value)?500:400;
  const swiftTok=swiftTokenName(collection.sourceCollectionName,t.name);
  return `<div class="type-token-card weight-card" data-token-row data-mode="${escape(t.mode)}" data-name="${escape((t.name+' '+t.value+' '+swiftTok).toLowerCase())}">
   <div class="weight-aa" style="font-weight:${wNum}">Aa</div>
   <div class="weight-info">
    <strong>${escape(t.value)} (${wNum})</strong>
    <button type="button" class="token-name" data-token="${escape(t.figmaVariableId)}" data-mode="${escape(t.mode)}"><code>${escape(t.name)}</code></button>
    <button type="button" class="swift-token-pill" data-copy-value="${escape(swiftTok)}"><code>${escape(swiftTok)}</code>${icon('copy',12)}</button>
   </div>
  </div>`;
 }).join('');

 const sizeRows=sizes.map(t=>{
  const px=Number(t.value)||14;
  const swiftTok=swiftTokenName(collection.sourceCollectionName,t.name);
  return `<div class="type-size-row" data-token-row data-mode="${escape(t.mode)}" data-name="${escape((t.name+' '+px+' '+swiftTok).toLowerCase())}">
   <div class="type-size-meta">
    <button type="button" class="token-name" data-token="${escape(t.figmaVariableId)}" data-mode="${escape(t.mode)}"><code>${escape(t.name)}</code></button>
    <span class="tag">${px}pt</span>
    <button type="button" class="swift-token-pill" data-copy-value="${escape(swiftTok)}"><code>${escape(swiftTok)}</code>${icon('copy',12)}</button>
   </div>
   <div class="type-size-sample" style="font-size:${px}px;line-height:1.25">Trải nghiệm số My VNPT (${px}pt)</div>
  </div>`;
 }).join('');

 const lhCards=lineHeights.map(t=>{
  const px=Number(t.value)||20;
  const swiftTok=swiftTokenName(collection.sourceCollectionName,t.name);
  return `<div class="foundation-visual-card lh-card" data-token-row data-mode="${escape(t.mode)}" data-name="${escape((t.name+' '+px+' '+swiftTok).toLowerCase())}">
   <div class="lh-visual-box" style="height:${Math.min(px*1.4,76)}px">
    <span style="line-height:${px}px">Aa · ${px}pt</span>
   </div>
   <div class="foundation-card-meta">
    <div class="foundation-card-row">
     <button type="button" class="token-name" data-token="${escape(t.figmaVariableId)}" data-mode="${escape(t.mode)}"><code>${escape(t.name)}</code></button>
     <span class="tag">${px}pt</span>
    </div>
    <button type="button" class="swift-token-pill" data-copy-value="${escape(swiftTok)}"><code>${escape(swiftTok)}</code>${icon('copy',12)}</button>
   </div>
  </div>`;
 }).join('');

 return pageHeader('Typography tokens','Các nguyên tử chữ (Font Family, Weight, Size và Line Height) cho iOS (SF Pro Display) và Android (Inter Tight).')+
  `<div class="foundation-toolbar">
   <div class="foundation-search-wrap">${icon('search',15)}<input type="search" data-token-filter placeholder="Tìm token chữ (vd: font/Size/lg, Bold, SF Pro Display)…" aria-label="Search typography tokens"></div>
  </div>`+
  section('font-family','Font Family',`<div class="family-cards-grid">${familyCards}</div>`)+
  section('font-weight','Font Weight',`<div class="weight-cards-grid">${weightCards}</div>`)+
  section('font-size','Font Size Scale',`<div class="type-size-list">${sizeRows}</div>`)+
  section('line-height','Line Height Scale',`<div class="foundation-cards-grid">${lhCards}</div>`);
}

export function tokensPage(collection,I){
 const tokens=I.tokens.filter(t=>t.collection===collection.sourceCollectionName);
 if(collection.sourceCollectionName==='_Global Colors')return renderPrimitiveColorsPage(collection,tokens);
 if(collection.sourceCollectionName==='1. Color modes')return renderSemanticColorsPage(collection,tokens);
 if(collection.sourceCollectionName==='2. Radius')return renderRadiusTokensPage(collection,tokens);
 if(collection.sourceCollectionName==='3. Spacing'||collection.sourceCollectionName==='_Global Dimension')return renderSpacingOrDimensionPage(collection,tokens);
 if(collection.sourceCollectionName==='4. Typography')return renderTypographyTokensPage(collection,tokens);
 return pageHeader(collection.title||collection.sourceCollectionName,'');
}

function stopRgba(c){
 const r=Math.round((c.r||0)*255),g=Math.round((c.g||0)*255),b=Math.round((c.b||0)*255),a=Number((c.a??1).toFixed(3));
 return a<1?`rgba(${r}, ${g}, ${b}, ${a})`:`rgb(${r}, ${g}, ${b})`;
}
function stopHex(c){
 const hex='#'+['r','g','b'].map(k=>Math.round((c[k]||0)*255).toString(16).padStart(2,'0')).join('').toUpperCase();
 return c.a!=null&&c.a<0.999?`${hex} (${Math.round(c.a*100)}%)`:hex;
}
function paintToCss(p){
 if(!p||!p.gradientStops)return '#f4f4f4';
 const stops=p.gradientStops.map(s=>`${stopRgba(s.color)} ${Math.round((s.position||0)*100)}%`).join(', ');
 if(p.type==='GRADIENT_RADIAL')return `radial-gradient(circle at 50% 50%, ${stops})`;
 if(p.type==='GRADIENT_ANGULAR')return `conic-gradient(from 0deg at 50% 50%, ${stops})`;
 return `linear-gradient(135deg, ${stops})`;
}
function paintToSwiftUI(s){
 const p=s.paints?.[0];
 if(!p?.gradientStops)return `Color.clear`;
 const stops=p.gradientStops.map(st=>{
  const hex='#'+['r','g','b'].map(k=>Math.round((st.color[k]||0)*255).toString(16).padStart(2,'0')).join('').toUpperCase();
  return `.init(color: Color(hex: "${hex}")${st.color.a!=null&&st.color.a<0.999?`.opacity(${Number(st.color.a.toFixed(2))})`:''}, location: ${Number((st.position||0).toFixed(2))})`;
 }).join(', ');
 return `LinearGradient(stops: [${stops}], startPoint: .topLeading, endPoint: .bottomTrailing)`;
}

function renderTypographyStylesPage(group){
 const cats=[
  {id:'display-styles',title:'Display',prefix:'Display/'},
  {id:'title-styles',title:'Title',prefix:'Title/'},
  {id:'body-styles',title:'Body',prefix:'Body/'},
  {id:'button-styles',title:'Button & Action Links',prefix:'Button/'},
  {id:'caption-styles',title:'Caption',prefix:'Caption/'}
 ];
 const renderStyleCard=s=>{
  const weightNum=/Bold/i.test(s.fontName.style)?700:/Medium/i.test(s.fontName.style)?500:400;
  const weightSwift=/Bold/i.test(s.fontName.style)?'bold':/Medium/i.test(s.fontName.style)?'medium':'regular';
  const lh=s.lineHeight.value;
  const underline=s.textDecoration==='UNDERLINE';
  const swiftCode=`.font(.custom("${s.fontName.family}", size: ${s.fontSize}).weight(.${weightSwift}))${underline?'.underline()':''}`;
  return `<div class="type-specimen-card" data-style-card data-name="${escape((s.name+' '+s.fontSize+' '+s.fontName.style).toLowerCase())}">
   <div class="type-specimen-header">
    <div class="type-specimen-title">
     <code>${escape(s.name)}</code>
     <div class="type-specimen-badges">
      <span class="tag">${s.fontSize}pt / ${lh}pt</span>
      <span class="tag">${escape(s.fontName.style)} (${weightNum})</span>
      ${underline?'<span class="tag">Underline</span>':''}
     </div>
    </div>
    <button type="button" class="swift-token-pill" data-copy-value="${escape(swiftCode)}" title="Copy SwiftUI Font Modifier">
     <code>${escape(swiftCode)}</code>${icon('copy',12)}
    </button>
   </div>
   <p class="type-specimen-sample" style="font-size:${s.fontSize}px;line-height:${lh}px;font-weight:${weightNum};text-decoration:${underline?'underline':'none'}">Thiết kế đồng nhất cho hệ sinh thái số My VNPT</p>
  </div>`;
 };
 return pageHeader('Typography styles','40 kiểu chữ chuẩn hoá theo phân cấp Display, Title, Body, Button và Caption dùng font SF Pro Display.')+
  `<div class="foundation-toolbar">
   <div class="foundation-search-wrap">${icon('search',15)}<input type="search" data-style-filter placeholder="Tìm kiểu chữ (vd: Display xl, Title md, Caption, Bold)…" aria-label="Search typography styles"></div>
   <a href="/data/styles.json" download class="mini-button">${icon('download',13)} Styles JSON</a>
  </div>`+
  cats.map(c=>{
   const items=group.filter(s=>s.name.startsWith(c.prefix));
   return section(c.id,c.title,`<div class="type-specimen-stack">${items.map(renderStyleCard).join('')}</div>`);
  }).join('');
}

function renderPaintStylesPage(group){
 const cats=[
  {id:'brand-gradients',title:'Brand Gradients',test:n=>n.startsWith('Gradient/Brand/')},
  {id:'linear-backgrounds',title:'Background Gradients',test:n=>n.startsWith('Gradient/Linear Background/')},
  {id:'icon-gradients',title:'Icon Gradients',test:n=>n.startsWith('Gradient/Icon/')},
  {id:'gray-gradients',title:'Neutral & Gray Gradients',test:n=>n.startsWith('Gradient/Gray/')},
  {id:'border-paints',title:'Border & AI Glow Gradients',test:n=>n.startsWith('Border/')}
 ];
 const renderPaintCard=s=>{
  const p=s.paints?.[0];
  const cssGrad=paintToCss(p);
  const swiftGrad=paintToSwiftUI(s);
  const stops=(p?.gradientStops||[]).map(st=>`<span class="gradient-stop-chip"><span class="swatch mini-swatch" style="--swatch:${stopRgba(st.color)}"></span><code>${escape(stopHex(st.color))} · ${Math.round((st.position||0)*100)}%</code></span>`).join('');
  return `<div class="paint-style-card" data-style-card data-name="${escape(s.name.toLowerCase())}">
   <button type="button" class="paint-swatch-banner" style="background:${escape(cssGrad)}" data-copy-value="${escape(swiftGrad)}" aria-label="Copy SwiftUI Gradient for ${escape(s.name)}">
    <span class="spectrum-copy-pill">${icon('copy',12)} Copy SwiftUI</span>
   </button>
   <div class="paint-card-body">
    <div class="paint-card-head">
     <strong>${escape(s.name)}</strong>
     <span class="tag">${escape((p?.type||'GRADIENT').replace('GRADIENT_',''))}</span>
    </div>
    <div class="gradient-stops-row">${stops}</div>
    <button type="button" class="swift-token-pill" data-copy-value="${escape(cssGrad)}" title="Copy CSS Gradient">
     <code>${escape(cssGrad.slice(0,58))}${cssGrad.length>58?'…':''}</code>${icon('copy',12)}
    </button>
   </div>
  </div>`;
 };
 return pageHeader('Gradients & paints','30 mẫu dải màu (Linear, Radial, Angular Gradients) dùng cho Background, Brand Surface, Icon và AI Border.')+
  `<div class="foundation-toolbar">
   <div class="foundation-search-wrap">${icon('search',15)}<input type="search" data-style-filter placeholder="Tìm gradient (vd: brand-01, icon, border-AI, linear)…" aria-label="Search paint styles"></div>
  </div>`+
  cats.map(c=>{
   const items=group.filter(s=>c.test(s.name));
   return section(c.id,c.title,`<div class="paint-cards-grid">${items.map(renderPaintCard).join('')}</div>`);
  }).join('');
}

function renderEffectStylesPage(group){
 const cats=[
  {id:'elevation-shadows',title:'Elevation Drop Shadows',test:n=>n.startsWith('Shadows/')},
  {id:'blur-glass',title:'Background Blur & Liquid Glass',test:n=>n.startsWith('Background blur/')||n.startsWith('Glass/')},
  {id:'inner-shadows',title:'Inner Shadows (Embossed & Debossed)',test:n=>n.startsWith('Inner shadow/')}
 ];
 const renderEffectCard=s=>{
  const boxShadows=[];
  let blurPx=0,isGlass=false;
  for(const ef of s.effects||[]){
   if(ef.type==='DROP_SHADOW'||ef.type==='INNER_SHADOW'){
    const x=ef.offset?.x||0,y=ef.offset?.y||0,r=ef.radius||0,sp=ef.spread||0;
    boxShadows.push(`${ef.type==='INNER_SHADOW'?'inset ':''}${x}px ${y}px ${r}px ${sp}px ${stopRgba(ef.color||{r:0,g:0,b:0,a:0.12})}`);
   }else if(ef.type==='BACKGROUND_BLUR'||ef.type==='GLASS'){
    blurPx=Math.max(blurPx,ef.radius||16);
    if(ef.type==='GLASS')isGlass=true;
   }
  }
  const cssShadow=boxShadows.join(', ');
  const firstShadow=(s.effects||[]).find(e=>e.type==='DROP_SHADOW'||e.type==='INNER_SHADOW');
  const swiftCode=blurPx
   ?`.background(.ultraThinMaterial) // blur ${blurPx}pt`
   :firstShadow
    ?`.shadow(color: Color.black.opacity(${Number((firstShadow.color?.a||0.08).toFixed(2))}), radius: ${firstShadow.radius||8}, x: ${firstShadow.offset?.x||0}, y: ${firstShadow.offset?.y||0})`
    :`.shadow(radius: 8)`;
  const specs=(s.effects||[]).map(ef=>{
   if(ef.type==='DROP_SHADOW'||ef.type==='INNER_SHADOW'){
    return `<span class="tag">${ef.type==='INNER_SHADOW'?'Inset':'Drop'} · Blur ${ef.radius}pt · Y ${ef.offset?.y||0}pt</span>`;
   }
   return `<span class="tag">${ef.type} · Blur ${ef.radius}pt</span>`;
  }).join('');
  const stageClass=blurPx?'effect-stage is-blur-stage':'effect-stage';
  const boxStyle=[
   cssShadow?`box-shadow:${cssShadow}`:'',
   blurPx?`backdrop-filter:blur(${Math.min(blurPx,24)}px);-webkit-backdrop-filter:blur(${Math.min(blurPx,24)}px);background:rgba(255,255,255,${isGlass?0.55:0.68});border:1px solid rgba(255,255,255,0.65)`:''
  ].filter(Boolean).join(';');
  return `<div class="effect-style-card" data-style-card data-name="${escape(s.name.toLowerCase())}">
   <div class="${stageClass}">
    ${blurPx?'<div class="blur-stage-orb orb-1"></div><div class="blur-stage-orb orb-2"></div>':''}
    <div class="effect-preview-box" style="${escape(boxStyle)}">
     <span>${escape(s.name.split('/').pop())}</span>
    </div>
   </div>
   <div class="paint-card-body">
    <strong>${escape(s.name)}</strong>
    <div class="type-specimen-badges">${specs}</div>
    <button type="button" class="swift-token-pill" data-copy-value="${escape(swiftCode)}" title="Copy SwiftUI Effect">
     <code>${escape(swiftCode)}</code>${icon('copy',12)}
    </button>
   </div>
  </div>`;
 };
 return pageHeader('Shadows & effects','16 hiệu ứng đổ bóng phân tầng (Elevation Shadows), làm mờ nền (Background Blur), Liquid Glass và Inner Shadow.')+
  `<div class="foundation-toolbar">
   <div class="foundation-search-wrap">${icon('search',15)}<input type="search" data-style-filter placeholder="Tìm hiệu ứng (vd: shadow-md, blur, glass, embossed)…" aria-label="Search effect styles"></div>
  </div>`+
  cats.map(c=>{
   const items=group.filter(s=>c.test(s.name));
   return section(c.id,c.title,`<div class="paint-cards-grid">${items.map(renderEffectCard).join('')}</div>`);
  }).join('');
}

function renderGridStylesPage(group){
 const presets=[
  {name:'Mobile · 4 Columns',cols:4,gutter:16,margin:16,desc:'Bố cục chuẩn cho màn hình điện thoại (375pt – 430pt).'},
  {name:'Tablet · 6 Columns',cols:6,gutter:20,margin:24,desc:'Bố cục chuẩn cho iPad / Tablet màn hình trung bình.'},
  {name:'Desktop / Grid/4 Col (Source Style)',cols:12,gutter:32,margin:32,desc:'Thông số thực tế trong Figma style Grid/4 Col: 12 cột, gutter 32pt, margin 32pt.'}
 ];
 const cards=presets.map(g=>`<div class="grid-preview-card">
  <div class="grid-card-header">
   <div>
    <h3>${escape(g.name)}</h3>
    <p>${escape(g.desc)}</p>
   </div>
   <div class="type-specimen-badges">
    <span class="tag">${g.cols} Columns</span>
    <span class="tag">Gutter ${g.gutter}pt</span>
    <span class="tag">Margin ${g.margin}pt</span>
   </div>
  </div>
  <div class="grid-visual-frame" style="padding:0 ${Math.min(g.margin,28)}px;gap:${Math.min(g.gutter,16)}px">
   ${Array.from({length:g.cols},(_,i)=>`<div class="grid-visual-col"><span>${i+1}</span></div>`).join('')}
  </div>
 </div>`).join('');
 return pageHeader('Grid styles','Hệ thống lưới cột (Column Layout Grids) căn chỉnh khoảng cách lề (Margin) và rãnh cột (Gutter) trên các kích thước màn hình.')+
  section('grids','Layout Grid Specifications',`<div class="grid-cards-stack">${cards}</div>`);
}

export function stylePages(kind,I){
 const group=I.styles[kind];
 if(kind==='text')return renderTypographyStylesPage(group);
 if(kind==='paint')return renderPaintStylesPage(group);
 if(kind==='effect')return renderEffectStylesPage(group);
 if(kind==='grid')return renderGridStylesPage(group);
 return '';
}
export function previewBox(p,I,live){
 const spec={source:p.source,componentSets:p.content.components.filter(c=>c.type==='COMPONENT_SET').map(c=>({...c,spec:p.content.formats[c.format]})),implementationStatus:'Figma specification; code adapters are identified separately'};
 const proto=I.prototypes?.[p.displayName];
 const initial=live?live.html:proto?`<div class="reference-preview"><a href="${proto.image}" target="_blank"><img src="${proto.image}" alt="Figma source prototype ${escape(proto.nodeId)}" style="width:${proto.width}px" width="${proto.width}" height="${proto.height}"></a></div>`:`<div class="reference-preview">${I.visuals.filter(v=>v.pageId===p.source.pageId&&v.previewGroup==='variant-previews').slice(0,1).map(v=>`<a href="/${v.relativePath}" target="_blank"><img src="/${v.relativePath}" alt="${escape(v.nodeName)} — Figma source reference" width="${v.image.width}" height="${v.image.height}"></a>`).join('')||'<p>Source specification available below.</p>'}</div>`;
 return `<div class="preview-block" data-preview><div class="preview-toolbar"><div class="segmented" role="tablist" aria-label="Preview or code"><button role="tab" aria-selected="true" data-preview-tab="preview">${icon('preview',14)} Preview</button><button role="tab" aria-selected="false" data-preview-tab="code">${icon('code',14)} Code</button></div><div class="preview-actions"><a class="mini-button" href="/data/pages/${p.source.pageId.replace(':','-')}.json" download>${icon('code',13)} <span>@vnpt/${slug(p.displayName)}</span></a><button class="mini-button" data-copy-prompt>${icon('copy',12)} Copy Prompt</button></div></div><div class="preview-panel" data-panel="preview">${initial}${!live?'<span class="preview-caption">Figma source reference</span>':''}</div><div class="code-panel" data-panel="code" hidden>${proto&&!live?`<p class="meta">Figma visual prototype · ${sourceLink(proto.nodeId)} · TSX source; adapt to your project stack.</p>`:''}${codeBlock(live?.code||proto?.code||JSON.stringify(spec,null,2),live?'html':proto?'tsx':'json')}</div>${live?`<div class="preview-controls">${live.controls||''}<span class="meta">Web adapter · Figma ${escape(live.nodeId)}</span></div>`:''}</div>`;
}
export function componentPage(p,I){return renderMobileComponent(p,I,I.componentSpecs[p.source.pageId]);}
function relatedCards(p,I){const all=I.pages.filter(x=>x.pageKind===p.pageKind),idx=all.indexOf(p);return `<div class="link-cards">${all.filter(x=>x!==p).slice(Math.max(0,idx-2),Math.max(0,idx-2)+4).map(x=>`<a href="${x.route}"><strong>${escape(x.displayName)}</strong><span>${escape(description(x).slice(0,110))}</span></a>`).join('')}</div>`;}
function renderAssetCard(a,extraClass=''){
 const baseW=Math.round(a.pixelWidth/a.masterScale),baseH=Math.round(a.pixelHeight/a.masterScale);
 const isBanner=baseW>baseH*1.4;
 const isPortrait=baseH>baseW*1.3;
 const shapeClass=isBanner?'asset-card-banner':isPortrait?'asset-card-portrait':'asset-card-square';
 return `<article class="asset-card ${shapeClass} ${extraClass}" data-asset-row data-name="${escape((a.name+' '+(a.subtitle||'')+' '+(a.category||'')).toLowerCase())}">
  <a class="asset-image" href="/${a.path}" target="_blank" aria-label="Xem ${escape(a.name)}">
   <img src="/${a.thumbnail||a.path}" width="${a.pixelWidth}" height="${a.pixelHeight}" alt="${escape(a.name)}" loading="lazy">
  </a>
  <div class="asset-card-body">
   <div class="asset-card-title-row">
    <h3>${escape(a.name)}</h3>
    ${a.platform?`<span class="tag">${escape(a.platform)}</span>`:''}
   </div>
   ${a.subtitle?`<p class="asset-card-subtitle">${escape(a.subtitle)}</p>`:''}
   <div class="asset-card-specs">
    <span>${baseW} × ${baseH} px</span>
    <span>·</span>
    <span>${a.format==='jpg'?'JPG':'PNG'} @${a.masterScale}× (${a.pixelWidth} × ${a.pixelHeight})</span>
   </div>
   <div class="asset-card-actions">
    ${sourceLink(a.id)}
    <details class="asset-download" name="asset-download">
     <summary>${icon('download',14)} Download ${icon('chevron',12)}</summary>
     <div class="asset-download-menu">${[1,2,4].filter(s=>s<=a.masterScale).map(s=>`<button data-asset-download="${escape(a.id)}" data-scale="${s}"><span>${a.format==='jpg'?'JPG':'PNG'} ${s}×</span><span>${Math.round(a.pixelWidth*s/a.masterScale)} × ${Math.round(a.pixelHeight*s/a.masterScale)}</span></button>`).join('')}</div>
    </details>
   </div>
  </div>
 </article>`;
}

export function assetsPage(p,I){
 const items=I.assetGallery?.pages.find(g=>g.pageId===p.source.pageId)?.items||[];
 const labels={'Logo & App icon':'Hệ thống App Icon chuẩn của ứng dụng My VNPT trên iOS và Android theo các chủ đề Default, Lễ Quốc Khánh và Tết.','Screenshots on Store':'Bộ hình ảnh giới thiệu ứng dụng My VNPT chính thức trên App Store (iOS), Google Play (Android) và màn hình khởi động (Splash screen).','Icons':'Thư viện icon của design system.','Illustrations':'Thư viện illustration của design system.'};
 const toolbar=`<div class="asset-toolbar"><input type="search" data-asset-filter placeholder="Tìm asset…" aria-label="Tìm asset"><span class="asset-count-badge" data-asset-count>${items.length} assets</span>${sourceLink(p.source.pageId,'Mở Figma')}</div>`;
 if(p.source.pageId==='11647:32064'){
  const groups=[
   ['default','Default','Phiên bản App Icon mặc định cho iOS (Square) và Android (Round).',items.filter(x=>x.category==='Default')],
   ['le-quoc-khanh','Lễ Quốc Khánh','Phiên bản App Icon sự kiện Lễ Quốc Khánh 2/9.',items.filter(x=>x.category==='Lễ Quốc Khánh')],
   ['tet','Tết','Phiên bản App Icon sự kiện Tết Nguyên Đán.',items.filter(x=>x.category==='Tết')]
  ];
  return pageHeader(p.displayName,labels[p.displayName])+toolbar+
   groups.map(([id,title,desc,list])=>section(id,title,`<p class="section-lead">${escape(desc)}</p><div class="asset-gallery logo-gallery">${list.map(a=>renderAssetCard(a,'logo-asset-card')).join('')}</div>`)).join('')+
   `<p class="asset-empty" hidden>Không tìm thấy ảnh.</p>`;
 }
 if(p.source.pageId==='6144:2616'){
  const iosItems=items.filter(x=>x.category==='App Store (iOS)');
  const gpBanner=items.filter(x=>x.category==='Google Play (Android)'&&x.name.includes('Feature image'));
  const gpScreens=items.filter(x=>x.category==='Google Play (Android)'&&!x.name.includes('Feature image'));
  const splashItems=items.filter(x=>x.category==='Splash screen');
  return pageHeader(p.displayName,labels[p.displayName])+toolbar+
   section('app-store-ios','App Store (iOS · 1320 × 2868)',`<p class="section-lead">Bộ 7 màn hình giới thiệu ứng dụng My VNPT trên Apple App Store (tỉ lệ 6.9" Display · 1320 × 2868 px).</p><div class="asset-gallery store-portrait-gallery">${iosItems.map(a=>renderAssetCard(a,'store-asset-card')).join('')}</div>`)+
   section('google-play-android','Google Play (Android · 1080 × 1920 & Feature Image)',`<p class="section-lead">Ảnh bìa Feature Image (1024 × 500 px) và bộ 7 màn hình giới thiệu ứng dụng trên Google Play Store (1080 × 1920 px · export @2x 2160 × 3840 px).</p>${gpBanner.length?`<div class="store-banner-wrap">${gpBanner.map(a=>renderAssetCard(a,'store-banner-card')).join('')}</div>`:''}<div class="asset-gallery store-portrait-gallery">${gpScreens.map(a=>renderAssetCard(a,'store-asset-card')).join('')}</div>`)+
   section('splash-screen','Splash Screen & Motion Steps',`<p class="section-lead">Màn hình khởi động ứng dụng (375 × 812 px) và chuỗi 5 bước chuyển động giọt nước lan tỏa (393 × 852 px).</p><div class="asset-gallery store-splash-gallery">${splashItems.map(a=>renderAssetCard(a,'store-asset-card')).join('')}</div>`)+
   `<p class="asset-empty" hidden>Không tìm thấy ảnh.</p>`;
 }
 const groupOrder=p.source.pageId==='6:4698'?['Icon/ Country','Icon/Bank','Icon/ Weather','Icon/ Xbanner','Icon/ Social','Icon/ Utilities','Icon/Payment method','Icon/ International card',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c=>'Icon system — '+c),'Icon system — #']:p.source.pageId==='6:4697'?['Illustration/ Empty state','Illustration/ Meaning','Illustration/ Depth','Illustration/ Context','Illustration/ Gradient ORB']:null;
 const assetCard=a=>`<article class="asset-card" data-asset-row data-name="${escape((a.name+' '+(a.group||'')).toLowerCase())}"><a class="asset-image" href="/${a.path}" target="_blank" aria-label="Xem ${escape(a.name)}"><img src="/${a.thumbnail||a.path}" width="${a.pixelWidth}" height="${a.pixelHeight}" alt="${escape(a.name)}" loading="lazy"></a><div class="asset-card-body"><h3>${escape(a.name)}</h3><p class="meta">${Math.round(a.pixelWidth/a.masterScale)} × ${Math.round(a.pixelHeight/a.masterScale)}</p><div class="asset-card-actions">${sourceLink(a.id)}<details class="asset-download" name="asset-download"><summary>${icon('download',14)} Download ${icon('chevron',12)}</summary><div class="asset-download-menu">${[1,2,4].filter(s=>s<=a.masterScale).map(s=>`<button data-asset-download="${escape(a.id)}" data-scale="${s}"><span>${a.format==='jpg'?'JPG':'PNG'} ${s}×</span><span>${Math.round(a.pixelWidth*s/a.masterScale)} × ${Math.round(a.pixelHeight*s/a.masterScale)}</span></button>`).join('')}</div></details></div></div></article>`;
 const slugify=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const grouped=groupOrder?groupOrder.map(g=>[g,items.filter(a=>a.group===g)]).filter(([,l])=>l.length):null;
 return pageHeader(p.displayName,labels[p.displayName]||'Assets của design system.')+toolbar+(grouped?grouped.map(([g,list])=>section('gallery-'+slugify(g),g,`<p class="section-lead">${list.length} assets</p><div class="asset-gallery ${p.displayName==='Icons'?'icon-gallery':''}">${list.map(assetCard).join('')}</div>`)).join(''):section('gallery','Gallery',`<div class="asset-gallery ${p.displayName==='Icons'?'icon-gallery':''}">${items.map(assetCard).join('')}</div>`))+`<p class="asset-empty" hidden>Không tìm thấy ảnh.</p>`;
}
export function sourcePage(p,I){
 if(p.group==='assets')return assetsPage(p,I);
 let body=pageHeader(p.displayName,description(p),p);
 if(p.pageKind==='cover')body+=section('overview','Overview',`<p>Tài liệu [Mobile App] Design System cho các sản phẩm VNPT. Các foundations, components, assets và guideline được tổ chức từ file Figma và token export.</p><div class="spec-stats"><div><strong>420</strong><span>Tokens</span></div><div><strong>34</strong><span>Component pages</span></div><div><strong>6</strong><span>Application pages</span></div></div><div class="link-cards"><a href="/docs/components/alert"><strong>Components</strong><span>Preview, props, variants và token bindings.</span></a><a href="/docs/foundations-and-tokens/semantic-colors"><strong>Foundations & tokens</strong><span>Color, spacing, radius và typography.</span></a><a href="/docs/integrations/agents"><strong>For agents</strong><span>Machine-readable specifications và rules.</span></a></div>`);
 if(p.pageKind==='index')body+=section('contents','Contents',`<div class="link-cards">${I.pages.filter(x=>x.pageKind!=='separator' && (p.group==='getting-started'||x.group===p.group)&&x!==p).map(x=>`<a href="${x.route}"><strong>${escape(x.displayName)}</strong><span>${escape(x.group)}</span></a>`).join('')}</div>`);
 if(p.pageKind==='guideline')body+=section('rules','Do & Don’t',`<div class="rule-grid">${['do','dont'].map(t=>`<div class="rule-column ${t}"><h3>${t==='do'?'Do':'Don’t'}</h3><ul>${I.guidelineContext.rules.filter(r=>r.polarity===t).map(r=>`<li>${escape(r.exactSourceText)} ${sourceLink(r.textNodeIds[0])}</li>`).join('')}</ul></div>`).join('')}</div>${note('Các illustration ví dụ Do/Don’t trong guideline đang WIP ở nguồn. Các rule text được giữ nguyên.','Source status')}`);
 body+=section('source-reference','Source reference',sourceGallery(p,I));
 if(p.pageKind==='cover')return body;
 if(p.content.components.length)body+=section('catalogue',p.group==='assets'?'Asset catalogue':'Component catalogue',componentCatalog(p));
 if(p.pageKind!=='guideline'&&p.group!=='guidelines-and-history'){
  body+=section('source-content','Source content',textArchive(p));
  if(Object.keys(p.content.variables).length)body+=section('token-bindings','Token bindings',bindingTable(p,I));
  body+=section('source','Source',`<p>${sourceLink(p.source.pageId,p.source.pageName)} · Snapshot ${escape(I.generatedAt)}</p><a href="/data/pages/${p.source.pageId.replace(':','-')}.json" download class="subtle-link">Download page JSON ${icon('download',14)}</a>`);
 }
 return body;
}
export function integrationPage(I){return pageHeader('Agent integration','Dữ liệu chuẩn để tạo design và code theo [Mobile App] Design System.')+section('quick-start','Quick start',`<p>Đọc rules, chọn mode thương hiệu, lấy component specification và sử dụng đúng actual variant.</p>${codeBlock(`Read /agents.md and /llms.txt.\nUse /data/tokens.json for exact values and alias targets.\nUse /data/manifest.json to find the source page JSON.\nFollow source IDs, component properties and actual variant tuples.\nRead source notes before implementing.\nKeep Draft and WIP separate from adopted design rules.`,'text')}`)+section('endpoints','Endpoints',table(['Resource','Purpose'],[['<a href="/llms.txt">llms.txt</a>','Danh mục nội dung cho agent'],['<a href="/llms-full.txt">llms-full.txt</a>','Toàn bộ tài liệu và source text'],['<a href="/agents.md">agents.md</a>','Quy tắc sử dụng nguồn'],['<a href="/data/manifest.json">data/manifest.json</a>','Pages và đường dẫn dữ liệu'],['<a href="/data/component-index.json">data/component-index.json</a>','40 component specs: actual variants, root values và exact root bindings'],['<a href="/data/tokens.json">data/tokens.json</a>','420 tokens / 506 values / 222 aliases'],['<a href="/data/styles.json">data/styles.json</a>','87 local styles'],['<a href="/data/external-references.json">data/external-references.json</a>','Dependency definitions và provenance'],['<a href="/data/inventory.json">data/inventory.json</a>','Full semantic source snapshot'],['<a href="/registry.json">registry.json</a>','Catalogue specifications và downloads']]))+section('source-policy','Source policy',`<ul><li>Giữ tên, mode, ID và alias gốc. Không gộp token trùng value.</li><li>VNPT / VIBE CLUB là brands; Light / Dark là primitive palettes.</li><li>Component matrix dùng các variants thực tế.</li><li>Source text và implementation guidance được ghi rõ provenance.</li><li>Draft/WIP cần xác nhận trước khi áp dụng.</li></ul>`)+section('coverage','Coverage',note('Snapshot gồm toàn bộ văn bản plain text, component/set catalogue, root specs, assets metadata, token/style definitions và reference closure. Native asset binaries, rich text/hyperlink runs và toàn bộ leaf geometry chưa được export trong semantic inventory.','Snapshot scope')+`<p>Tham chiếu Figma trên từng trang khi cần thông tin layer chi tiết. Trang component có spec JSON và agent context dành cho iOS Swift, Android Kotlin/Java; chưa có SDK native được kiểm chứng.</p>`)+section('source-review','Source notes',sourceIssues(I));}
export function sourceIssues(I){const f=I.findings.tokens;return [...f.sourceIssues,...f.sourceGaps].map(x=>note(escape(x.fact),x.title)).join('')+note('570 variable reference IDs và 192 style reference IDs ngoài danh sách local ban đầu đã được tra cứu. 191 styles resolve; 1 style lookup trả null. Các reference này được công bố như dependencies với provenance.','Referenced dependencies');}
export const groups=[['getting-started','Getting Started'],['foundations-and-tokens','Foundations & Tokens'],['assets','Assets'],['components','Components'],['application','Application Components']];
export function sidebar(nav,current){const active=nav.find(n=>n.route===current)?.group;return `<nav aria-label="Docs navigation">${groups.map(([id,label])=>`<details class="nav-group" name="docs-sections" ${id===(groups.some(([id])=>id===active)?active:'getting-started')?'open':''}><summary>${escape(label)} ${icon('chevron',13)}</summary><div class="nav-tree">${nav.filter(n=>n.group===id).map(n=>`<a href="${n.route}" class="nav-item${current===n.route?' active':''}" ${current===n.route?'aria-current="page"':''}>${escape(n.title)}${n.draft?'<span class="tag draft">Draft</span>':''}</a>`).join('')}</div></details>`).join('')}</nav>`;}
export function shell({title,description:desc,body,route,nav,data,toc}){
 const isNavActive = href => {
  if(href==='/docs/getting-started/overview') return route.startsWith('/docs/getting-started') || route==='/docs';
  if(href==='/docs/components/overview') return route.startsWith('/docs/components') || route.startsWith('/docs/application');
  if(href==='/docs/guidelines-and-history/adapting-liquid-glass') return route.startsWith('/docs/guidelines');
  if(href==='/docs/foundations-and-tokens/semantic-colors') return route.startsWith('/docs/foundations');
  if(href==='/docs/assets/icons') return route.startsWith('/docs/assets');
  return route===href;
 };
 const mainNav = [
  ['/docs/getting-started/overview','Overview'],
  ['/docs/components/overview','Components'],
  ['/docs/guidelines-and-history/adapting-liquid-glass','Guidelines'],
  ['/docs/foundations-and-tokens/semantic-colors','Tokens'],
  ['/docs/assets/icons','Assets']
 ];
 return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)} — VNPT Design System</title><meta name="description" content="${escape(desc.slice(0,250))}"><meta name="color-scheme" content="light dark"><link rel="icon" href="/brand/vnpt-app-icon.png" type="image/png"><link rel="apple-touch-icon" href="/brand/vnpt-app-icon.png"><link rel="preload" href="/fonts/SF-Pro-Display-Bold.otf" as="font" type="font/otf" crossorigin><link rel="preload" href="/fonts/geist-sans.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="/tokens.css"><script>try{const t=localStorage.getItem('ds-theme')||'system';document.documentElement.dataset.theme=t==='system'?(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'):t}catch{}</script></head><body><a class="skip-link" href="#main">Skip to content</a><header class="site-header"><div class="site-header-panel" aria-hidden="true"></div><svg class="site-header-left-join" viewBox="-16 0 258 8" fill="none" aria-hidden="true"><path d="M-16 8H224Q240 8 240 0H242V8H-16Z" fill="var(--background)"/><path d="M-16 8H224Q240 8 240 0" stroke="var(--border)" vector-effect="non-scaling-stroke"/></svg><svg class="site-header-curve" viewBox="0 0 400 44" preserveAspectRatio="none" fill="none" aria-hidden="true"><path d="M410 0H1.5" stroke="var(--site-chrome)" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M0 0q10 0 20 10l24 24q10 10 20 10H410V0Z" fill="var(--site-chrome)"/><path d="M0 0q10 0 20 10l24 24q10 10 20 10H410" stroke="var(--border)" vector-effect="non-scaling-stroke"/></svg><button class="icon-button mobile-menu site-menu-trigger" data-menu aria-label="Open navigation" aria-expanded="false">${icon('menu',20)}</button><a class="site-brand" href="/docs" aria-label="VNPT Design System"><img class="brand-mark" src="/brand/vnpt-app-icon.png" width="26" height="26" alt=""><span>VNPT DS</span></a><div class="site-header-navigation"><nav class="header-nav" aria-label="Main navigation">${mainNav.map(([href,label])=>`<a href="${href}" class="${isNavActive(href)?'active':''}" ${isNavActive(href)?'aria-current="page"':''}>${escape(label)}</a>`).join('')}</nav><div class="site-header-search"><button class="search-button" data-search-open aria-label="Search documentation">${icon('search',14)}<span>Search…</span><kbd>⌘K</kbd></button></div></div><div class="site-header-actions"><a class="site-action-link source-header" href="${sourceURL('10373:36110')}" target="_blank" rel="noreferrer">${icon('figma',14)} <span>Figma</span></a><a class="site-action-pill primary-pill" href="/docs/integrations/agents">For agents</a><div class="theme-switch" role="group" aria-label="Theme"><button data-theme="light" aria-label="Light theme">${icon('sun',14)}</button><button data-theme="system" aria-label="System theme">${icon('monitor',14)}</button><button data-theme="dark" aria-label="Dark theme">${icon('moon',14)}</button></div><span class="site-header-divider" aria-hidden="true"></span><a href="https://github.com/quctuan/design-system-docsite" target="_blank" rel="noreferrer" class="site-github-link" aria-label="GitHub repository">${icon('github',16)}</a></div></header><div class="docs-layout"><aside class="sidebar" id="navigation">${sidebar(nav,route)}</aside><main id="main" class="document" data-route="${route}">${body}<nav class="pagination" aria-label="Docs pagination">${pagination(nav,route)}</nav></main><aside class="toc"><div class="toc-title">${icon('toc',14)} On This Page</div><nav aria-label="On this page"><div class="toc-tree">${toc.map(([id,label],i)=>`<a href="#${id}"${i===0?' class="active"':''}>${escape(label)}</a>`).join('')}</div></nav></aside></div><footer class="site-footer"><a class="brand" href="/docs">VNPT DESIGN SYSTEM</a><span>From Figma · ${data.summary.tokenCount} tokens · ${data.summary.pageCount} source pages</span><a href="/llms.txt">LLM Info</a><a href="/data/manifest.json">Source manifest</a></footer><dialog id="search-dialog" aria-label="Search documentation"><div class="search-input-row">${icon('search',20)}<input id="search-input" placeholder="Search documentation…" type="search" autocomplete="off" aria-label="Search documentation"><button data-search-close class="key-button">Esc</button></div><div id="search-results"></div><div class="search-footer">↑ ↓ navigate · Enter open · Esc close</div></dialog><dialog id="token-dialog" aria-label="Token details"><button class="icon-button dialog-close" data-token-close aria-label="Close token details">${icon('close',20)}</button><div id="token-detail"></div></dialog><div id="toast" role="status" aria-live="polite"></div><script type="application/json" id="page-data">${safeJSON(data)}</script><script type="module" src="/app.js"></script></body></html>`;
}
function pagination(nav,route){const index=nav.findIndex(n=>n.route===route);return [nav[index-1],nav[index+1]].map((n,i)=>n?`<a href="${n.route}" class="${i===1?'next':''}"><span>${i?'Next':'Previous'}</span><strong>${escape(n.title)}</strong></a>`:'<span></span>').join('');}
