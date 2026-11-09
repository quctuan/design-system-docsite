import {escape,icon,table,section,pageHeader,note,sourceLink,codeBlock} from './templates.js';
import {formatValue} from './component-spec.js';

function camelCase(str){
 const s=String(str??'').replace(/[^a-zA-Z0-9]+/g,' ').trim().split(/\s+/).map((w,i)=>i===0?w.toLowerCase():w.charAt(0).toUpperCase()+w.slice(1).toLowerCase()).join('');
 return /^[0-9]/.test(s)?'x'+s:(s||'value');
}
function pascalCase(str){const c=camelCase(str);return c.charAt(0).toUpperCase()+c.slice(1);}

function tokenCell(binding,brand){
 const t=binding.token,modes=t.modes.filter(m=>m.name===brand);
 const values=modes.length?modes:t.modes;
 return `<code class="break">${escape(t.name||t.id)}</code>${values.map(m=>`<span class="binding-value">${values.length>1?escape(m.name)+' · ':''}${escape(formatValue(m.value))}${m.status!=='resolved'?` <span class="tag">${escape(m.status)}</span>`:''}</span>${m.aliasChain.length?`<span class="binding-alias">→ ${escape(m.aliasChain.map(a=>[a.collection,a.name].filter(Boolean).join('/')).join(' → '))}</span>`:''}`).join('')}`;
}

export function renderVariantAnatomy(spec,id=spec.defaultVariantId,brand='VNPT'){
 const v=spec.variants.find(v=>v.id===id);
 if(!v||!v.anatomy||!v.anatomy.length)return '<p class="meta">Đang tải cấu trúc layer…</p>';
 const totalTokens=v.allTokens?.length||0;
 const layerRows=v.anatomy.map(l=>{
  const indent=l.depth?`<span class="anatomy-indent" style="padding-left:${l.depth*14}px">├─ </span>`:'';
  const roleBadge=`<span class="anatomy-role role-${escape(l.kind)}">${escape(l.role)}</span>`;
  const layerCell=`<div class="anatomy-layer-cell">${indent}<div><strong>${escape(l.name)}</strong><div class="anatomy-node-meta">${roleBadge} <a class="source-link" href="${l.figmaUrl}" target="_blank" rel="noreferrer">${escape(l.nodeId)} ${icon('external',11)}</a></div></div></div>`;
  const boxParts=[`<div><strong>${escape(l.dimensions.width)}</strong> × <strong>${escape(l.dimensions.height)}</strong></div>`];
  if(l.layout?.mode&&l.layout.mode!=='NONE')boxParts.push(`<span class="binding-alias">Layout: ${escape(l.layout.mode)}</span>`);
  if(l.layout?.gap)boxParts.push(`<span class="binding-alias">Gap: <code>${escape(l.layout.gap)}</code></span>`);
  if(l.layout?.padding)boxParts.push(`<span class="binding-alias">Padding: <code>${escape(l.layout.padding)}</code></span>`);
  if(l.layout?.radius)boxParts.push(`<span class="binding-alias">Radius: <code>${escape(l.layout.radius)}</code></span>`);
  if(l.typography){
   boxParts.push(`<div class="anatomy-typo-box"><code>${escape(l.typography.fontFamily)}</code> · <strong>${escape(l.typography.fontSize)}/${escape(l.typography.lineHeight)}</strong> · w${escape(l.typography.fontWeight)}${l.typography.sampleText?`<span class="binding-alias">“${escape(l.typography.sampleText)}”</span>`:''}</div>`);
  }
  const tokenItems=[];
  for(const t of l.tokens||[]){
   const activeVal=brand==='VIBE CLUB'?t.vibeClubValue:t.vnptValue;
   const otherBrand=brand==='VIBE CLUB'?'VNPT':'VIBE CLUB';
   const otherVal=brand==='VIBE CLUB'?t.vnptValue:t.vibeClubValue;
   const swatchColor=brand==='VIBE CLUB'?(t.swatchVibe||t.swatchVnpt):(t.swatchVnpt||t.swatchVibe);
   const swatch=t.isColor&&swatchColor?`<span class="swatch mini-swatch" style="--swatch:${escape(swatchColor)}"></span>`:'';
   tokenItems.push(`<div class="anatomy-token-item"><div class="anatomy-token-head"><span class="anatomy-prop-label">${escape(t.property)}:</span> ${swatch}<code>${escape(t.tokenName)}</code></div><div class="anatomy-token-vals"><span class="swift-token-pill">${escape(t.swiftToken)}</span> <span class="binding-value">${escape(brand)}: <strong>${escape(activeVal)}</strong>${otherVal!==activeVal?` <span class="meta">(${otherBrand}: ${escape(otherVal)})</span>`:''}</span></div></div>`);
  }
  for(const [k,val] of Object.entries(l.styleLiterals||{})){
   if(!l.tokens?.some(t=>t.property.toLowerCase().includes(k))){
    const isHex=/^(#|rgb)/i.test(val);
    const sw=isHex?`<span class="swatch mini-swatch" style="--swatch:${escape(val)}"></span>`:'';
    tokenItems.push(`<div class="anatomy-token-item literal-item"><span class="anatomy-prop-label">${escape(k)}:</span> ${sw}<code>${escape(val)}</code> <span class="meta">(Figma literal)</span></div>`);
   }
  }
  return [layerCell,boxParts.join(''),tokenItems.length?tokenItems.join(''):'<span class="meta">Inherited / Container layout</span>'];
 });

 return `<div class="anatomy-summary-bar"><div class="anatomy-summary-badges"><span class="tag">${v.anatomy.length} layers in node tree</span><span class="tag">${totalTokens} bound tokens (Root + Sub-layers)</span><span class="tag">Brand mode: ${escape(brand)}</span></div>${sourceLink(v.id,'Inspect Node Tree in Figma')}</div>
 ${table(['Layer / Figma Node (1:1 Hierarchy)','Geometry, Auto-Layout & Typography',`Sub-layer Tokens & SwiftUI Mapping (${brand})`],layerRows)}`;
}

export function renderVariantSpec(spec,id=spec.defaultVariantId,brand='VNPT'){
 const v=spec.variants.find(v=>v.id===id);
 if(!v)return '<p class="meta">Chưa có root specification trong snapshot.</p>';
 const corners=['topLeftRadius','topRightRadius','bottomLeftRadius','bottomRightRadius'];
 const cornerFields=v.rootFields.filter(r=>corners.includes(r.property));
 const cornerBindings=v.bindings.filter(b=>corners.includes(b.property));
 const sameCorners=cornerFields.length===4&&cornerFields.every(r=>r.value===cornerFields[0].value)&&(!cornerBindings.length||(cornerBindings.length===4&&cornerBindings.every(b=>b.token.id===cornerBindings[0].token.id)));
 const fields=v.rootFields.filter(r=>{
  if(sameCorners&&corners.includes(r.property))return false;
  if(!sameCorners&&r.property==='cornerRadius'&&cornerFields.length)return false;
  if(r.property==='counterAxisSpacing'&&r.value===0)return false;
  if(r.property==='clipsContent'&&r.value===false)return false;
  if(r.property==='layoutWrap'&&r.value==='NO_WRAP')return false;
  if(r.property==='effects'&&Array.isArray(r.value)&&!r.value.length)return false;
  return true;
 });
 const rows=fields.map(r=>{
  const bindings=r.property==='cornerRadius'&&sameCorners&&cornerBindings.length?[cornerBindings[0]]:v.bindings.filter(b=>b.property===r.property);
  return [escape(r.label)+(r.sampleOnly?'<span class="binding-alias">Kích thước mẫu trong Figma</span>':''),`<code class="break">${escape(formatValue(r.value,r.unit))}</code>`,bindings.length?bindings.map(b=>tokenCell(b,brand)).join('<br>'):'<span class="meta">Literal</span>'];
 });
 const paintBindings=v.bindings.filter(b=>b.property.includes('.'));
 const properties=v.properties.map(p=>[escape(p.name),`<code>${escape(p.type)}</code>`,escape(v.variantProperties[p.sourceName]??p.defaultValue),p.variantOptions?.map(escape).join(' · ')||'—']);
 return `<div class="selected-variant"><div><span class="eyebrow">${escape(v.family)}</span><h3>${escape(v.name)}</h3></div>${sourceLink(v.id,'Variant in Figma')}</div>
 ${Object.keys(v.variantProperties).length?`<div class="chips variant-tuple">${Object.entries(v.variantProperties).map(([key,value])=>`<span>${escape(key)}: <strong>${escape(value)}</strong></span>`).join('')}</div>`:''}
 ${table(['Root property','Figma value',`Token · ${brand}`],rows)}
 ${paintBindings.length?`<details class="paint-binding-details"><summary>Paint & effect bindings · ${paintBindings.length}</summary>${table(['Root property','Token / resolved value'],paintBindings.map(b=>[`<code class="break">${escape(b.property)}</code>`,tokenCell(b,brand)]))}</details>`:''}
 ${properties.length?`<h3>Design properties</h3><p class="meta">Các thuộc tính trong Figma; tên gốc và ID được giữ trong file spec JSON.</p>${table(['Property','Type','Selected / default','Options'],properties)}`:''}`;
}

function renderPropControlsBar(spec,defaultVariant){
 const families=spec.families||[];
 const propMap=new Map();
 for(const v of spec.variants){
  for(const [k,val] of Object.entries(v.variantProperties||{})){
   if(!propMap.has(k))propMap.set(k,new Set());
   propMap.get(k).add(val);
  }
 }
 const groups=[];
 if(families.length>1){
  groups.push(`<div class="prop-control-group"><span class="prop-control-label">Set / Family</span><div class="prop-pill-list" role="group" aria-label="Component family">${families.map(f=>`<button type="button" class="prop-pill" data-prop-family="${escape(f.name)}" aria-pressed="${String(f.name===defaultVariant?.family)}">${escape(f.name)}</button>`).join('')}</div></div>`);
 }
 for(const [propName,valSet] of propMap.entries()){
  const vals=[...valSet];
  const current=defaultVariant?.variantProperties?.[propName]??vals[0];
  groups.push(`<div class="prop-control-group"><span class="prop-control-label">${escape(propName)}</span><div class="prop-pill-list" role="group" aria-label="${escape(propName)}">${vals.map(val=>`<button type="button" class="prop-pill" data-prop-dim="${escape(propName)}" data-prop-val="${escape(val)}" aria-pressed="${String(val===current)}">${escape(val)}</button>`).join('')}</div></div>`);
 }
 return groups.length?`<div class="prop-controls-panel" data-prop-controls><div class="prop-controls-header"><span class="eyebrow">Interactive Variant Controls (1:1 Figma Properties)</span><span class="meta" data-active-variant-badge>Node ${escape(defaultVariant?.id||'')} · ${escape(defaultVariant?.dimensions||((defaultVariant?.rootFields?.find(r=>r.property==='width')?.value||'')+'×'+(defaultVariant?.rootFields?.find(r=>r.property==='height')?.value||'')))}</span></div><div class="prop-controls-grid">${groups.join('')}</div></div>`:'';
}

function renderSizeVariantMatrix(spec){
 const matrix=spec.variantMatrix||[];
 if(!matrix.length)return '';
 const rows=matrix.map(m=>{
  const tupleStr=Object.entries(m.variantProperties||{}).map(([k,v])=>`<span class="matrix-chip">${escape(k)}: <strong>${escape(v)}</strong></span>`).join(' ')||`<code>${escape(m.name)}</code>`;
  const tokHtml=m.primaryTokens?.length
   ?m.primaryTokens.map(t=>`<div class="matrix-token-row">${t.isColor&&t.swatch?`<span class="swatch mini-swatch" style="--swatch:${escape(t.swatch)}"></span>`:''}<code>${escape(t.name)}</code> <span class="meta">(${escape(t.vnpt)})</span></div>`).join('')
   :'<span class="meta">Literal values</span>';
  return [
   `<div class="matrix-variant-cell">${spec.families.length>1?`<span class="eyebrow">${escape(m.family)}</span>`:''}<div class="matrix-chips">${tupleStr}</div><div class="matrix-actions"><button type="button" class="source-link" data-select-matrix="${escape(m.id)}">${icon('code',12)} Load in Playground</button> <a class="source-link" href="${m.figmaUrl}" target="_blank" rel="noreferrer">${escape(m.id)} ${icon('external',11)}</a></div></div>`,
   `<code>${escape(m.dimensions)}</code><span class="binding-alias">${escape(m.sizing)}</span>`,
   `<code>${escape(m.radius)}</code>`,
   `<div>Gap: <code>${escape(m.gap)}</code></div><span class="binding-alias">Pad: <code>${escape(m.padding)}</code></span>`,
   `<div>${escape(m.typography)}</div>${m.iconSizes!=='—'?`<span class="binding-alias">Icon: <code>${escape(m.iconSizes)}</code></span>`:''}`,
   tokHtml
  ];
 });
 return section('size-variant-matrix',`Size & Variant Comparison Matrix (${matrix.length})`,`<p class="meta">Bảng đối chiếu kích thước (Width × Height), hành vi co giãn (Fixed/Hug/Fill), bo góc, khoảng cách (Padding/Gap), Typography và Design Tokens giữa tất cả ${matrix.length} variants trong Figma.</p>${table(['Variant / Figma Tuple','Dimensions & Sizing','Radius','Gap & Padding','Typography & Icons','Primary Tokens (VNPT)'],rows)}`);
}

function renderSwiftUIApiReference(spec){
 const structName=`DS${pascalCase(spec.name)}`;
 const propMap=new Map();
 for(const v of spec.variants){
  for(const p of v.properties||[]){
   if(!propMap.has(p.name))propMap.set(p.name,{name:p.name,sourceName:p.sourceName,type:p.type,defaultValue:p.defaultValue,options:new Set(p.variantOptions||[])});
   else for(const opt of p.variantOptions||[])propMap.get(p.name).options.add(opt);
  }
  for(const [k,val] of Object.entries(v.variantProperties||{})){
   if(!propMap.has(k))propMap.set(k,{name:k,sourceName:k,type:'VARIANT',defaultValue:val,options:new Set([val])});
   else propMap.get(k).options.add(val);
  }
 }
 const apiRows=[];
 for(const [,info] of propMap){
  const opts=[...info.options];
  const isBool=info.type==='BOOLEAN'||(opts.length<=2&&opts.every(x=>/^(on|off|true|false|yes|no)$/i.test(x)));
  const swiftProp=camelCase(info.name);
  const swiftType=isBool?'Bool':info.type==='TEXT'?'String':`${pascalCase(info.name)}Option`;
  const swiftDefault=isBool?String(/^(on|true|yes)$/i.test(String(info.defaultValue))):info.type==='TEXT'?`"${info.defaultValue||''}"`:`.${camelCase(info.defaultValue||opts[0]||'default')}`;
  const swiftOpts=isBool?'true · false':opts.length?opts.map(o=>`<code>.${escape(camelCase(o))}</code> <span class="meta">("${escape(o)}")</span>`).join(' · '):'—';
  apiRows.push([
   `<code>${escape(swiftProp)}</code>`,
   `<code>${escape(swiftType)}</code>`,
   `<code>${escape(swiftDefault)}</code>`,
   swiftOpts,
   `<code>${escape(info.sourceName)}</code> (${escape(info.type)})`
  ]);
 }
 apiRows.push([
  `<code>brand</code>`,
  `<code>DSBrand</code>`,
  `<code>.vnpt</code>`,
  `<code>.vnpt</code> · <code>.vibeClub</code>`,
  `Figma Variable Mode (<code>1. Color modes</code>)`
 ]);
 return section('api-reference',`SwiftUI Props & API Reference (${structName})`,`<p class="meta">Cấu hình props gợi ý cho <code>struct ${escape(structName)}: View</code> trong SwiftUI, ánh xạ 1:1 từ bộ Component Properties trên Figma.</p>${table(['SwiftUI Prop','Type','Default','Options / Enum Cases','Figma Property Source'],apiRows)}`);
}

export function renderMobileComponent(p,I,spec){
 const first=spec.usage[0],long=first&&(first.text.includes('\n')||first.text.length>250);
 const lead=first?(long?first.text.split(/[\n\u2028]/)[0]:first.text):`${spec.variants.length} component variants từ Figma.`;
 const remaining=spec.usage.slice(long?0:1);
 const preview=spec.preview,codePreview=I.codePreviews[spec.slug],defaultCase=codePreview.cases.find(c=>c.id===spec.defaultVariantId);
 const defaultVariant=spec.variants.find(v=>v.id===spec.defaultVariantId)||spec.variants[0];
 const toolbar=`<div class="component-actions"><a class="mini-button" href="${p.source.figmaUrl}" target="_blank" rel="noreferrer">${icon('figma',14)} Figma</a><a class="mini-button" href="${spec.downloads.spec}" download>${icon('download',13)} Spec JSON</a><details class="component-download"><summary class="mini-button">${icon('download',13)} Assets ${icon('chevron',12)}</summary><div class="component-download-menu">${preview?`<a href="${preview.url}" download>Preview PNG · Figma export</a>`:''}<a href="${spec.downloads.assets}" download>Asset manifest JSON</a><a href="${spec.downloads.rawSource}" download>Full source JSON</a><a href="${spec.downloads.context}" download>Agent context Markdown</a></div></details><button class="mini-button" data-copy-agent-context>${icon('copy',12)} Copy agent context</button></div>`;
 const propControls=renderPropControlsBar(spec,defaultVariant);
 const initialSwiftCode=defaultVariant?.swiftuiCode||'// Đang tải SwiftUI code…';
 const initialCleanHtml=defaultVariant?.cleanHtmlCode||'<!-- Đang tải HTML/CSS… -->';
 const previewBody=`<div data-preview class="component-code-preview"><div class="preview-toolbar"><div class="segmented" role="tablist" aria-label="Component preview"><button role="tab" data-preview-tab="preview" aria-selected="true" aria-controls="component-preview-panel">${icon('preview',15)} Preview</button><button role="tab" data-preview-tab="code" aria-selected="false" aria-controls="component-code-panel">${icon('code',15)} Code (SwiftUI / HTML)</button></div><div class="preview-Quick-controls"><label class="inline-picker">Brand<select data-playground-brand aria-label="Playground brand mode"><option value="VNPT">VNPT</option><option value="VIBE CLUB">VIBE CLUB</option></select></label><label class="inline-picker">Canvas<select data-canvas-bg aria-label="Preview canvas background"><option value="auto">Auto</option><option value="#ffffff">Light (#FFF)</option><option value="#f3f4f6">Neutral (#F3F4F6)</option><option value="#18181b">Dark (#18181B)</option></select></label><button class="mini-button" data-copy-component-prompt>${icon('copy',13)} Copy Prompt</button></div></div>${propControls}<div class="preview-panel live-preview-panel${spec.name==='Bottomsheet'?' bottomsheet-canvas':''}" data-panel="preview" id="component-preview-panel" role="tabpanel" style="height:${Math.max(400,Math.min(defaultCase.height+80,880))}px"><iframe data-component-frame title="${escape(spec.name)} live preview" src="${defaultCase.url}" class="live-preview-frame"></iframe></div><div class="code-panel" data-panel="code" id="component-code-panel" role="tabpanel" hidden><div class="code-subtabs" role="tablist" aria-label="Code language"><button type="button" role="tab" data-code-lang="swiftui" aria-selected="true">SwiftUI (iOS 1:1)</button><button type="button" role="tab" data-code-lang="clean-html" aria-selected="false">HTML · Scoped CSS</button><button type="button" role="tab" data-code-lang="full-html" aria-selected="false">Full Preview Runtime</button></div><div data-code-view="swiftui">${codeBlock(initialSwiftCode,'SwiftUI · iOS 1:1 Figma Mapping')}</div><div data-code-view="clean-html" hidden>${codeBlock(initialCleanHtml,'HTML · Scoped Figma CSS Variables')}</div><div data-code-view="full-html" hidden><div data-component-code>${codeBlock('Đang tải code…','HTML · CSS · JavaScript')}</div></div><div class="code-links"><a class="source-link" data-download-preview href="${defaultCase.url}" download>${icon('download',13)} Download HTML source</a><a class="source-link" data-open-preview href="${defaultCase.url}" target="_blank">Open standalone preview ${icon('external',12)}</a></div></div><p class="meta preview-code-note">Tab <strong>SwiftUI (iOS 1:1)</strong> sinh code SwiftUI bám sát 1:1 cây layer, kích thước, auto-layout và Design Tokens từ Figma. Tab <strong>Preview</strong> chạy trực tiếp trên trình duyệt theo đúng mode thương hiệu <code>VNPT</code> hoặc <code>VIBE CLUB</code>.</p></div>${toolbar}
 <div class="variant-picker"><label>Variant tuple (Figma)<select data-variant-select aria-label="Variant specification">${spec.variants.map(v=>`<option value="${escape(v.id)}"${v.id===spec.defaultVariantId?' selected':''}>${escape((spec.families.length>1?v.family+' · ':'')+v.name)}</option>`).join('')}</select></label><span class="meta">${spec.variants.length} actual variants</span></div>`;

 const anatomySection=section('component-anatomy','Component Anatomy & Sub-layer Tokens',`<p class="meta">Cấu trúc chi tiết từng layer (Root container, Sub-container, Icon, Typography, Input, Action) được trích xuất 1:1 từ node Figma của variant đang chọn.</p><div data-variant-anatomy>${renderVariantAnatomy(spec,spec.defaultVariantId,'VNPT')}</div>`);
 const matrixSection=renderSizeVariantMatrix(spec);
 const apiSection=renderSwiftUIApiReference(spec);
 const usageGrid=codePreview.cases.length>1?section('usage-examples',`All Variants Showcase (${codePreview.cases.length})`,`<div class="usage-toolbar"><input data-usage-filter type="search" placeholder="Tìm state, size, type…" aria-label="Filter usage states"><span class="meta" data-usage-count>${codePreview.cases.length} variants</span></div><div class="usage-grid">${codePreview.cases.map(c=>`<article class="usage-card" data-usage-case="${c.id}" data-name="${escape((c.family+' '+c.name).toLowerCase())}"><div class="usage-stage" style="background:${c.canvas}"><iframe class="usage-frame" title="${escape(c.family+' · '+c.name)}" src="${c.url}" loading="lazy" tabindex="-1" data-width="${c.width+64}" data-height="${Math.max(c.height+64,96)}"></iframe></div><div class="usage-label"><span>${escape(c.family)} · ${Number(c.width.toFixed(0))}×${Number(c.height.toFixed(0))}px</span><strong>${escape(c.name)}</strong><button class="source-link" data-select-example="${c.id}">${icon('code',12)} Inspect SwiftUI & Spec</button></div></article>`).join('')}</div><p class="meta usage-empty" hidden>Không tìm thấy state.</p>`):'';
 const usage=remaining.length?section('usage-behavior','Usage & Behavior Guidelines',remaining.map(u=>`<div class="usage-rule"><p>${escape(u.text).replace(/[\n\u2028]/g,'<br>')}</p><a class="source-link" href="${u.figmaUrl}" target="_blank" rel="noreferrer">Figma source ${icon('external',12)}</a></div>`).join('')):'';
 const notes=spec.notes.map(n=>note(escape(n.text)+(n.sources?`<details><summary>Hai mô tả gốc</summary>${n.sources.map(s=>`<p>${escape(s.text)} <a class="source-link" href="${s.figmaUrl}" target="_blank" rel="noreferrer">Figma ${icon('external',12)}</a></p>`).join('')}</details>`:''),n.title)).join('');
 const design=`<div class="spec-heading"><p class="meta">Spec gốc của component root trong Figma. Width/height là kích thước mẫu; giữ đúng hành vi Fixed/Hug/Fill khi triển khai.</p><label class="brand-picker">Brand<select data-spec-brand aria-label="Token brand"><option>VNPT</option><option>VIBE CLUB</option></select></label></div><div data-variant-spec>${renderVariantSpec(spec)}</div><p class="spec-boundary">Đơn vị trên canvas: Figma px (ánh xạ 1:1 sang pt trên iOS SwiftUI). Chi tiết node trên Figma: <a class="subtle-link" data-selected-figma href="${defaultVariant?.figmaUrl||p.source.figmaUrl}" target="_blank" rel="noreferrer">xem variant trong Figma ${icon('external',12)}</a>.</p>${notes}`;
 const accessibility=spec.accessibility?section('accessibility','Accessibility (VoiceOver & TalkBack)',`<p class="meta">Hướng dẫn triển khai Accessibility cho iOS VoiceOver (`+`<code>.accessibilityLabel</code>, <code>.accessibilityValue</code>, <code>.accessibilityAddTraits</code>`+`) và Android TalkBack.</p><ul>${spec.accessibility.recommendations.map(r=>`<li>${escape(r)}</li>`).join('')}</ul><div class="a11y-sources">${spec.accessibility.sources.map(s=>`<a class="source-link" href="${s.url}" target="_blank" rel="noreferrer">${escape(s.title)} ${icon('external',12)}</a>`).join('')}</div>`):'';
 return pageHeader(spec.name,lead,p)+`<div class="component-meta"><span>iOS · SwiftUI (1:1 Mapping)</span><span>Android · Kotlin / Compose</span><span>${spec.variants.length} Variants · ${spec.families.length} Set${spec.families.length>1?'s':''}</span>${first&&!long?`<a class="source-link" href="${first.figmaUrl}" target="_blank" rel="noreferrer">Usage source ${icon('external',12)}</a>`:''}</div>`+section('preview-variants','Interactive Playground & SwiftUI Code',previewBody)+anatomySection+matrixSection+apiSection+usageGrid+section('design-spec','Root Figma Contract & Token Bindings',design)+usage+accessibility;
}
