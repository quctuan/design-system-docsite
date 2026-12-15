import {escape,icon,table,section,pageHeader,codeBlock} from './templates.js';

function camelCase(str){
 const s=String(str??'').replace(/[^a-zA-Z0-9]+/g,' ').trim().split(/\s+/).map((w,i)=>i===0?w.toLowerCase():w.charAt(0).toUpperCase()+w.slice(1).toLowerCase()).join('');
 return /^[0-9]/.test(s)?'x'+s:(s||'value');
}
function pascalCase(str){const c=camelCase(str);return c.charAt(0).toUpperCase()+c.slice(1);}

function cleanExampleTitle(c,hasMultipleFamilies){
 const vals=Object.entries(c.properties||{}).map(([k,v])=>{
  if(k==='Active'&&/^(off|false|no)$/i.test(v))return 'Disabled';
  if(/^(on|true|yes)$/i.test(v))return k;
  if(/^(off|false|no)$/i.test(v))return null;
  if(/disable/i.test(v))return 'Disabled';
  return v;
 }).filter(Boolean);
 const label=vals.length?vals.join(' · '):c.name.replace(/[A-Za-z0-9_ ]+=/g,'').replace(/,/g,' · ');
 return hasMultipleFamilies?`${c.family} — ${label}`:label;
}

export function renderVariantAnatomy(spec,id=spec.defaultVariantId){
 const v=spec.variants.find(v=>v.id===id)||spec.variants[0];
 return v?.compositionCode?codeBlock(v.compositionCode,'SwiftUI View Hierarchy'):'';
}

export function renderVariantSpec(spec,id=spec.defaultVariantId,brand='VNPT'){
 const v=spec.variants.find(v=>v.id===id)||spec.variants[0];
 const tokens=v?.allTokens||[];
 if(!tokens.length){
  return table(['Property','SwiftUI Value','Mode'],[
   ['Frame',`<code>${Number((v?.rootFields?.find(r=>r.property==='width')?.value||0).toFixed(1))} × ${Number((v?.rootFields?.find(r=>r.property==='height')?.value||0).toFixed(1))}pt</code>`,escape(brand)]
  ]);
 }
 const rows=tokens.map(t=>{
  const swVnpt=t.isColor&&t.swatchVnpt?`<span class="swatch mini-swatch" style="--swatch:${escape(t.swatchVnpt)}"></span>`:'';
  const swVibe=t.isColor&&t.swatchVibe?`<span class="swatch mini-swatch" style="--swatch:${escape(t.swatchVibe)}"></span>`:'';
  return [
   `<code>${escape(t.swiftToken)}</code>`,
   escape(`${t.layer} · ${t.property}`),
   `${swVnpt}<code>${escape(t.vnptValue)}</code>`,
   `${swVibe}<code>${escape(t.vibeClubValue)}</code>`
  ];
 });
 return table(['SwiftUI Token','Component Slot & Role','VNPT','VIBE CLUB'],rows);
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
  groups.push(`<div class="prop-control-group"><span class="prop-control-label">Component</span><div class="prop-pill-list" role="group" aria-label="Component family">${families.map(f=>`<button type="button" class="prop-pill" data-prop-family="${escape(f.name)}" aria-pressed="${String(f.name===defaultVariant?.family)}">${escape(f.name)}</button>`).join('')}</div></div>`);
 }
 for(const [propName,valSet] of propMap.entries()){
  const vals=[...valSet];
  if(vals.length<=1)continue;
  const current=defaultVariant?.variantProperties?.[propName]??vals[0];
  groups.push(`<div class="prop-control-group"><span class="prop-control-label">${escape(propName)}</span><div class="prop-pill-list" role="group" aria-label="${escape(propName)}">${vals.map(val=>`<button type="button" class="prop-pill" data-prop-dim="${escape(propName)}" data-prop-val="${escape(val)}" aria-pressed="${String(val===current)}">${escape(val)}</button>`).join('')}</div></div>`);
 }
 return groups.length?`<div class="prop-controls-panel" data-prop-controls><div class="prop-controls-grid">${groups.join('')}</div></div>`:'';
}

function renderSwiftUIApiReference(spec){
 const propMap=new Map();
 for(const v of spec.variants){
  for(const p of v.properties||[]){
   if(!propMap.has(p.name))propMap.set(p.name,{name:p.name,type:p.type,defaultValue:p.defaultValue,options:new Set(p.variantOptions||[])});
   else for(const opt of p.variantOptions||[])propMap.get(p.name).options.add(opt);
  }
  for(const [k,val] of Object.entries(v.variantProperties||{})){
   if(!propMap.has(k))propMap.set(k,{name:k,type:'VARIANT',defaultValue:val,options:new Set([val])});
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
  const swiftOpts=isBool?'<code>true</code> · <code>false</code>':opts.length?opts.map(o=>`<code>.${escape(camelCase(o))}</code>`).join(' · '):'—';
  apiRows.push([
   `<code>${escape(swiftProp)}</code>`,
   `<code>${escape(swiftType)}</code>`,
   `<code>${escape(swiftDefault)}</code>`,
   swiftOpts
  ]);
 }
 apiRows.push([
  `<code>brand</code>`,
  `<code>DSBrand</code>`,
  `<code>.vnpt</code>`,
  `<code>.vnpt</code> · <code>.vibeClub</code>`
 ]);
 return section('api-reference','Props',table(['Prop','Type','Default','Options'],apiRows));
}

function pickDistinctExamples(cases){
 if(cases.length<=8)return {primary:cases,extra:[]};
 const chosen=[],seenKeys=new Set();
 for(const c of cases){
  const key=`${c.family}|${Object.values(c.properties||{}).slice(0,2).join('|')}`;
  if(!seenKeys.has(key)&&chosen.length<8){
   seenKeys.add(key);
   chosen.push(c);
  }
 }
 for(const c of cases){
  if(chosen.length>=8)break;
  if(!chosen.includes(c))chosen.push(c);
 }
 const extra=cases.filter(c=>!chosen.includes(c));
 return {primary:chosen,extra};
}

function renderExampleBlock(c,spec,hasMultipleFamilies){
 const title=cleanExampleTitle(c,hasMultipleFamilies);
 const height=Math.max(220,Math.min(c.height+72,560));
 const code=c.usageCode||c.swiftuiCode||'';
 return `<div class="example-item" data-usage-case="${escape(c.id)}" data-name="${escape((c.family+' '+c.name).toLowerCase())}">
  <h3 class="example-title">${escape(title)}</h3>
  <div data-preview class="component-code-preview example-preview-box">
   <div class="preview-toolbar">
    <div class="segmented" role="tablist" aria-label="${escape(title)} preview">
     <button type="button" role="tab" data-preview-tab="preview" aria-selected="true">${icon('preview',14)} Preview</button>
     <button type="button" role="tab" data-preview-tab="code" aria-selected="false">${icon('code',14)} Code</button>
    </div>
    <div class="preview-Quick-controls">
     <button type="button" class="mini-button" data-select-example="${escape(c.id)}">${icon('code',12)} Open in Playground</button>
    </div>
   </div>
   <div class="preview-panel live-preview-panel${spec.name==='Bottomsheet'?' bottomsheet-canvas':(['Progress Bar','Steps'].includes(spec.name)?' soft-gray-canvas':'')}" data-panel="preview" style="height:${height}px;background:${c.canvas||(['Progress Bar','Steps'].includes(spec.name)?'#eaecf0':'#fff')}">
    <iframe title="${escape(spec.name+' · '+title)}" src="${c.url}" loading="lazy" class="live-preview-frame"></iframe>
   </div>
   <div class="code-panel" data-panel="code" hidden>
    ${codeBlock(code,`SwiftUI · ${title}`)}
   </div>
  </div>
 </div>`;
}

// Banner family sections: design structure + one representative preview per type
// (structure/description transcribed from the Figma Banner page annotations and variant anatomy).
const BANNER_FAMILY_INFO={
 'Cross Sale Banner':{
  description:'Banner ngang dẫn dắt khách hàng đến những sản phẩm liên quan — mua thêm data, nâng cấp gói, dùng gói VIP, roaming… Mỗi Type là một kịch bản cross-sale trên cùng một khung layout.',
  repId:'11034:81239',
  structure:[
   ['Cross banner Icon','Slot “Cross banner Icon” đặt đầu banner — minh hoạ thay đổi theo Type (Buy more, VIP package, Roaming, Upgrade…)'],
   ['Content','Khối text 14px/20px ở giữa: thông điệp chính của kịch bản, kèm mô tả quyền lợi khi cần'],
   ['Action','Cụm nút “Xem ngay” (text 12px/16px) đặt ngay dưới nội dung'],
   ['Nền & trang trí','Gradient theo Type, hoạ tiết trang trí bên phải; bo góc 20px, padding 12px, gap 12px']
  ]},
 'Banner/ Feed news':{
  description:'Banner nằm trong một bài đăng Feed/News: bài gồm header người đăng, tiêu đề chương trình, mô tả và một banner design ở giữa. Khối Banner design có 3 template (Template 01/02/03) dùng chung một cấu trúc slot.',
  repId:'20281:12281',repName:'Mẫu bài đăng Feed/News',
  anatomyImage:'/source-previews/banner-feed-news-anatomy.png',
  anatomyCaption:'Cấu trúc Feed/News, các variant Banner/Feed news và 3 template (Template 01 / 02 / 03) từ Figma.',
  structure:[
   ['Header','Cụm Avatar + Tên Ami + Thời gian đăng bài — nằm trên cùng của bài Feed'],
   ['Title','Tên chương trình — giới hạn tối đa 2 dòng'],
   ['Description','Mô tả chương trình — giới hạn tối đa 2 dòng'],
   ['Banner design','Khối banner ở giữa bài: nhãn “Nội dung tính năng” + nội dung phụ (Content phụ). Template 01, 02, 03 khác nhau ở màu nhãn và minh hoạ'],
   ['Cụm Action đề xuất','Hàng action dưới banner (ví dụ “Xem chi tiết”, “Đặt vé ngay”) — bật/tắt tuỳ từng feed']
  ]},
 'Banner/ Onboard gói cước':{
  description:'Banner giới thiệu gói cước trong luồng onboard, gồm hai Type — Gói VIP và Gói GTGT — dùng chung một khung minh hoạ, chỉ đổi thông điệp quyền lợi.',
  repId:'20288:9848',
  structure:[
   ['Minh hoạ','Khối hình gói cước phủ toàn bộ banner (ZStack), bo góc 16px'],
   ['Badge','Chỉ Gói VIP: nhãn “Chỉ có ở gói VIP” kèm icon 20px — tạo yếu tố khan hiếm/độc quyền'],
   ['Thông điệp quyền lợi','Text 16px/22px liệt kê quyền lợi — Gói VIP: “Chia sẻ Data, Truyền hình theo cá tính, Trò chuyện công nghệ cao”; Gói GTGT: “Liên lạc thông minh, giải trí mọi lúc, nhạc chờ theo gu”']
  ]},
 'Banner/ Slider':{
  description:'Slider banner quảng cáo và ưu đãi (template 1200×630px) hiển thị tại Home & Shop và Rewards. Cấu trúc gồm logo, heading, sub text và ảnh thay thế từ đối tác; màu nền theo mục đích banner (color rule).',
  repId:'20309:18080',
  anatomyImage:'/source-previews/banner-promotional-anatomy.png',
  anatomyCaption:'Cấu trúc Promotional Banner (Home & Shop · Rewards), 6 variant Banner/Slider và Color rule đã define trong Figma.',
  structure:[
   ['Logo','Logo VNPT đặt trên cùng; hiển thị kèm logo đối tác khi có (“Có logo đối tác”)'],
   ['Heading','Độ dài tối đa 4 dòng'],
   ['Sub text','Độ dài tối đa 1 dòng'],
   ['Ảnh đối tác — Home & Shop','Replace ảnh từ đối tác, tỉ lệ 1:1 (khối ảnh bên phải banner)'],
   ['Ảnh đối tác — Rewards','Replace ảnh từ đối tác, tỉ lệ 1200×630px (ảnh phủ toàn bộ banner)'],
   ['Color rule — Formal','Dịch vụ, giới thiệu, hướng dẫn của VNPT — <span class="swatch mini-swatch" style="--swatch:#9ec5fe"></span>Type 01: xanh dương · <span class="swatch mini-swatch" style="--swatch:#9ee6bf"></span>Type 02: xanh lá',true],
   ['Color rule — Promotion','Ưu đãi, khuyến mại, quyền lợi — <span class="swatch mini-swatch" style="--swatch:#fcd177"></span>Type 01: vàng · <span class="swatch mini-swatch" style="--swatch:#f38a7c"></span>Type 02: đỏ',true],
   ['Color rule — Partner','Random cho các đối tác khác — <span class="swatch mini-swatch" style="--swatch:#b5a4f7"></span>Type 01: tím · <span class="swatch mini-swatch" style="--swatch:#f9c3f5"></span>Type 02: hồng',true]
  ]}
};

function renderBannerFamilySection(f,codePreview,spec,slugify){
 const info=BANNER_FAMILY_INFO[f.name];
 if(!info)return '';
 const rep=codePreview.cases.find(c=>c.id===info.repId)||codePreview.cases.find(c=>c.family===f.name);
 if(!rep)return '';
 const repCase=info.repName?{...rep,name:info.repName}:rep;
 const anatomyFigure=info.anatomyImage
  ?`<figure class="banner-anatomy-figure"><a href="${info.anatomyImage}" target="_blank" rel="noopener"><img src="${info.anatomyImage}" alt="${escape(info.anatomyCaption||f.name)}" loading="lazy"></a>${info.anatomyCaption?`<figcaption>${escape(info.anatomyCaption)}</figcaption>`:''}</figure>`
  :'';
 const body=`<p class="banner-family-desc">${escape(info.description)}</p>`
  +`<h3 class="banner-structure-title">Cấu trúc design</h3>`
  +anatomyFigure
  +table(['Slot','Nội dung · Quy tắc'],info.structure.map(([slot,rule,isHtml])=>[`<strong>${escape(slot)}</strong>`,isHtml?rule:escape(rule)]))
  +renderExampleBlock(repCase,spec,false);
 return section('banner-'+slugify(f.name),f.name,body);
}

export function renderMobileComponent(p,I,spec){
 const structName=`DS${pascalCase(spec.name)}`;
 const codePreview=I.codePreviews[spec.slug],defaultCase=codePreview.cases.find(c=>c.id===spec.defaultVariantId)||codePreview.cases[0];
 const defaultVariant=spec.variants.find(v=>v.id===spec.defaultVariantId)||spec.variants[0];
 const propControls=renderPropControlsBar(spec,defaultVariant);
 const initialSwiftCode=defaultVariant?.swiftuiCode||'';
 const initialCleanHtml=defaultVariant?.cleanHtmlCode||'';
 const initialUsageCode=defaultVariant?.usageCode||'';
 const initialTokensCode=defaultVariant?.tokensCode||'';
 const initialCompCode=defaultVariant?.compositionCode||'';

 // 1. Hero Preview & Code (shadcn / Spectrum style — directly under title)
 const heroBlock=`<section id="preview-variants" class="hero-preview-section">
  <div data-preview class="component-code-preview">
   <div class="preview-toolbar">
    <div class="segmented" role="tablist" aria-label="Component preview">
     <button type="button" role="tab" data-preview-tab="preview" aria-selected="true" aria-controls="component-preview-panel">${icon('preview',15)} Preview</button>
     <button type="button" role="tab" data-preview-tab="code" aria-selected="false" aria-controls="component-code-panel">${icon('code',15)} Code</button>
    </div>
    <div class="preview-Quick-controls">
     <label class="inline-picker">Brand<select data-playground-brand aria-label="Brand mode"><option value="VNPT">VNPT</option><option value="VIBE CLUB">VIBE CLUB</option></select></label>
     <button type="button" class="mini-button" data-copy-component-prompt>${icon('copy',13)} Copy Prompt</button>
    </div>
   </div>
   ${propControls}
   <div class="preview-panel live-preview-panel${spec.name==='Bottomsheet'?' bottomsheet-canvas':(['Progress Bar','Steps'].includes(spec.name)?' soft-gray-canvas':'')}" data-panel="preview" id="component-preview-panel" role="tabpanel" style="height:${Math.max(360,Math.min(defaultCase.height+80,760))}px;background:${defaultCase.canvas||(['Progress Bar','Steps'].includes(spec.name)?'#eaecf0':'#fff')}">
    <iframe data-component-frame title="${escape(spec.name)} live preview" src="${defaultCase.url}" class="live-preview-frame"></iframe>
   </div>
   <div class="code-panel" data-panel="code" id="component-code-panel" role="tabpanel" hidden>
    <div class="code-subtabs" role="tablist" aria-label="Code language">
     <button type="button" role="tab" data-code-lang="swiftui" aria-selected="true">SwiftUI</button>
     <button type="button" role="tab" data-code-lang="clean-html" aria-selected="false">HTML & CSS</button>
     <button type="button" role="tab" data-code-lang="full-html" aria-selected="false">Runtime HTML</button>
    </div>
    <div data-code-view="swiftui">${codeBlock(initialSwiftCode,`${structName}.swift`)}</div>
    <div data-code-view="clean-html" hidden>${codeBlock(initialCleanHtml,'HTML · CSS')}</div>
    <div data-code-view="full-html" hidden><div data-component-code>${codeBlock('Loading…','HTML')}</div></div>
    <div class="code-links" hidden><a data-download-preview href="${defaultCase.url}" download>Download</a><a data-open-preview href="${defaultCase.url}">Open</a></div>
   </div>
  </div>
  <div hidden>
   <select data-variant-select aria-label="Variant specification">${spec.variants.map(v=>`<option value="${escape(v.id)}"${v.id===spec.defaultVariantId?' selected':''}>${escape(v.name)}</option>`).join('')}</select>
   <select data-spec-brand aria-label="Token brand"><option>VNPT</option><option>VIBE CLUB</option></select>
   <a data-selected-figma href="${defaultVariant?.figmaUrl||p.source.figmaUrl}">Figma</a>
   <button data-copy-agent-context>Copy context</button>
  </div>
 </section>`;

 // 2. Installation (SwiftUI Component Source + DSTokens.swift + Agent Context)
 const installSection=section('component-setup','Installation',`<div data-install class="install-tabs-wrap">
  <div class="code-subtabs" role="tablist" aria-label="Installation method">
   <button type="button" role="tab" data-install-tab="swift-source" aria-selected="true">${escape(structName)}.swift</button>
   <button type="button" role="tab" data-install-tab="swift-tokens" aria-selected="false">DSTokens.swift</button>
   <button type="button" role="tab" data-install-tab="agent-cli" aria-selected="false">AI Agent Context</button>
  </div>
  <div data-install-panel="swift-source" data-install-swift-source>${codeBlock(initialSwiftCode,`Components/${structName}.swift`)}</div>
  <div data-install-panel="swift-tokens" data-install-swift-tokens hidden>${codeBlock(initialTokensCode,'DesignSystem/DSTokens.swift')}</div>
  <div data-install-panel="agent-cli" hidden>${codeBlock(`# Read full component contract & SwiftUI implementation for AI Agents:\ncurl -sL https://vnpt-design-system.vercel.app${spec.downloads.context}`,'bash')}</div>
 </div>`);

 // 3. Usage (shadcn/ui style)
 const usageSection=section('component-usage','Usage',`<div data-variant-usage>${codeBlock(initialUsageCode,'SwiftUI')}</div>`);

 // 4. Composition (shadcn/ui style)
 const compositionSection=section('component-composition','Composition',`<div data-variant-anatomy>${codeBlock(initialCompCode,'Component Structure')}</div>`);

 // 5. Examples (shadcn/ui & Spectrum UI style — individual Preview / Code cards)
 const hasMultipleFamilies=spec.families.length>1;
 const {primary,extra}=pickDistinctExamples(codePreview.cases);
 const examplesBody=primary.map(c=>renderExampleBlock(c,spec,hasMultipleFamilies)).join('')+(extra.length?`<details class="more-examples"><summary>View ${extra.length} more variants</summary><div class="more-examples-list">${extra.map(c=>renderExampleBlock(c,spec,hasMultipleFamilies)).join('')}</div></details>`:'');
 const slugify=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const bannerSections=spec.name==='Banner'&&hasMultipleFamilies?spec.families.map(f=>renderBannerFamilySection(f,codePreview,spec,slugify)).join(''):'';
 const examplesSection=spec.name==='Banner'?'':(codePreview.cases.length>1?section('usage-examples','Examples',examplesBody):'');

 // 6. Props / API Reference
 const apiSection=renderSwiftUIApiReference(spec);

 // 7. Design Tokens
 const designSection=section('design-spec','Design Tokens',`<div data-variant-spec>${renderVariantSpec(spec,spec.defaultVariantId,'VNPT')}</div>`);

 // 8. Accessibility (Figma Component Descriptions)
 const a11yBlocks=spec.accessibility?.recommendations||spec.usage?.map(u=>u.text)||[];
 const hasMultiLine=a11yBlocks.some(b=>/[\r\n\u2028\u2029]/.test(b));
 const a11yHtml=hasMultiLine
  ?a11yBlocks.map(block=>{
   const lines=String(block).split(/[\r\n\u2028\u2029]+/).map(l=>l.trim().replace(/^[•\-+]\s*/,'')).filter(Boolean);
   if(!lines.length)return '';
   if(lines.length===1)return `<ul><li>${escape(lines[0])}</li></ul>`;
   return `<div class="a11y-block"><p class="a11y-lead">${escape(lines[0])}</p><ul>${lines.slice(1).map(l=>`<li>${escape(l)}</li>`).join('')}</ul></div>`;
  }).join('')
  :(a11yBlocks.length?`<ul>${a11yBlocks.map(r=>`<li>${escape(String(r).trim().replace(/^[•\-+]\s*/,''))}</li>`).join('')}</ul>`:'');
 const accessibility=a11yHtml?section('accessibility','Accessibility',a11yHtml):'';

 return pageHeader(spec.name,'',p)+heroBlock+bannerSections+installSection+usageSection+compositionSection+examplesSection+apiSection+designSection+accessibility;
}
