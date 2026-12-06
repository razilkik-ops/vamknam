'use strict';
const IG='https://www.instagram.com/vamknam.by/';
const PHONE='+375 44 753-53-10';
const PHONE_URL='tel:+375447535310';
const SITE=window.VAMKNAM_SITE||{};
const TELEGRAM_BOT=SITE.telegramBot;
const TG=TELEGRAM_BOT?`https://t.me/${TELEGRAM_BOT.username}`:'https://t.me/+375447535310';
const A='assets/reference/';
const params=new URLSearchParams(location.search);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(name,cls='')=>`<img class="icon ${cls}" src="${A+name}.svg" alt="" width="24" height="24">`;
const photo=(name,alt,cls='',eager=false)=>`<img class="${cls}" src="${A+name}.webp" alt="${esc(alt)}" ${eager?'fetchpriority="high" loading="eager"':'loading="lazy"'} decoding="async" width="${name==='hero'?1400: name==='key-product-portrait'?1166:1400}" height="${name==='hero'?700:name==='key-product-portrait'?1400:933}">`;
const products=[
 {id:'leaves',name:'Ключница «Листья»',price:45,category:'Ключницы',image:'key-product',homeImage:'leaves',size:'Примерно 30×12 см',description:'Изготовлена из качественной фанеры. Резьба выполнена лазером. Можно добавить имя или надпись. Размер примерно 30×12 см. Каждое изделие делается индивидуально.'},
 {id:'house',name:'Копилка «Домик»',price:38,category:'Копилки',image:'house-bank',description:'Деревянная копилка в форме уютного домика. Аккуратная лазерная резка и натуральная фактура дерева. Можно добавить имя или памятную надпись.'},
 {id:'tree',name:'Панель «Дерево жизни»',price:55,category:'Декор',image:'life-panel',description:'Ажурная деревянная панель «Дерево жизни» для вашего дома. Детальный узор выполнен лазерной резкой. Размер и оформление согласовываются при заказе.'},
 {id:'custom',name:'Идея на заказ',price:40,from:true,category:'На заказ',image:'custom',description:'Ваш дизайн или идея. Расскажите, что хочется создать: подберём форму, размер и персональную надпись, согласуем макет и стоимость.'},
 ...[['leaves','Листья',25],['house','Домик',27],['mountains','Горы',28],['diamond','Орнамент',24],['life','Дерево жизни',29],['owl','Сова',26],['deer','Олень',27],['minimal','Минимализм',23],['heart','Сердце',24],['city','Город',28]].map(([id,name,price])=>({id:'key-'+id,name:'Ключница '+name,price,from:true,category:'Ключницы',image:id==='leaves'?'leaves':'key-'+id,catalog:true,description:'Деревянная ключница с аккуратной лазерной резкой и металлическими крючками. Дизайн, размер и возможность добавить имя или надпись обсудим перед изготовлением.'})),
 {id:'notebook',name:'Деревянный блокнот',category:'Блокноты',image:'notebook',price:null,description:'Блокнот с деревянной обложкой и гравировкой. Рисунок, надпись и стоимость согласовываются индивидуально.'},
 {id:'pig',name:'Копилка «Свинка»',category:'Копилки',image:'pig-bank',price:null,description:'Деревянная копилка с гравировкой. Можно согласовать персональное оформление. Стоимость уточняется при заказе.'},
 {id:'mini-bar',name:'Деревянный мини-бар',category:'Мини-бары',image:'mini-bar',price:null,description:'Компактный деревянный шкафчик для подарка. Размер, наполнение, оформление и цена согласовываются индивидуально. Напитки на изображении показаны для примера.'}
];
const categories=[
 ['Ключницы','leaves'],
 ['Копилки','pig-bank'],
 ['Декор','life-panel'],
 ['На заказ','custom'],
 ['Блокноты','notebook'],
 ['Мини-бары','mini-bar']
];
const catalogURL=(category='')=>category?`catalog/?category=${encodeURIComponent(category)}`:'catalog/';
const getProduct=id=>products.find(p=>p.id===id);
const consultationURL=p=>p?'how-to-order/?product='+encodeURIComponent(p.id)+'#request':'how-to-order/#request';
const productURL=p=>p.id==='leaves'?'product/klyuchnitsa-listya/':`product/?id=${encodeURIComponent(p.id)}`;
const priceHTML=p=>p.price===null?'По запросу':`${p.from?'от ':''}${p.price} ${p.catalog?'руб.':'BYN'}`;
const app=document.querySelector('#app');
const basePath=new URL(document.baseURI).pathname;
const path=('/'+location.pathname.slice(basePath.length)).replace(/\/+$/,'')||'/';
let cart=[];
try {cart=JSON.parse(localStorage.getItem('vamknam-reference-cart-v1')||'[]').filter(x=>getProduct(x.id)&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=99).map(x=>({...x,text:String(x.text||'').slice(0,140)}));}catch{}
function saveCart(){
 try{localStorage.setItem('vamknam-reference-cart-v1',JSON.stringify(cart));}catch{}
 const count=itemCount();
 document.querySelectorAll('[data-cart-count]').forEach(el=>{el.textContent=count;if(el.classList.contains('cart-badge'))el.hidden=count===0;});
 document.querySelector('#header-cart').setAttribute('aria-label',count?'Обсудить с мастером, '+itemCountText(count):'Обсудить с мастером');
}
function toast(text){const el=document.querySelector('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),3500);}
function title(text,id=''){return `<h2 class="ornament-heading"${id?` id="${id}"`:''}><span>${icon('diamond')}</span>${text}<span>${icon('diamond')}</span></h2>`;}
function productCard(p,compact=false){return `<article class="product-card ${compact?'compact-card':''}"><a class="card-image" href="${productURL(p)}">${photo(p.homeImage||p.image,p.name)}</a><div class="card-info"><h3><a href="${productURL(p)}">${esc(p.name)}</a></h3>${p.id==='custom'?'<p class="card-subtitle">Ваш дизайн или идея</p>':''}<p class="card-price">${priceHTML(p)}</p><a class="order-button" href="${p.id==='custom'?consultationURL(p):productURL(p)}"${p.id==='custom'?' data-discuss-product="custom" aria-haspopup="dialog"':''}>${p.id==='custom'?'Обсудить идею':'Подробнее'}</a></div></article>`;}
function home(){
 document.title='vamknam.by — именные сувениры с душой';
 const hits=['leaves','house','tree','custom','notebook','pig','mini-bar','key-mountains','key-owl','key-heart'].map(getProduct);
 const media=SITE.heroVideo
  ? `<video class="hero-video" id="hero-video" muted loop playsinline preload="none" poster="${esc(SITE.heroVideoPoster||A+'hero.webp')}" aria-label="Лазерное выжигание узора на фанере"><source src="${esc(SITE.heroVideo)}" type="${esc(SITE.heroVideoType||'video/mp4')}"></video>`
  : photo('hero','Ключница из дерева с веткой и листьями','',true);
 app.innerHTML=`<section class="hero${SITE.heroVideo?' hero-with-video':''}"><div class="hero-photo">${media}</div><div class="home-container hero-inner"><div class="hero-copy"><h1>Создаём то, что<br>не купишь в магазине.</h1><p class="hero-subtitle">Именные сувениры с душой.</p></div></div></section>
 <div class="home-container home-sections"><section class="hits" aria-labelledby="hits-heading">${title('Хиты сезона','hits-heading')}<div class="hits-carousel" role="region" aria-roledescription="карусель" aria-label="10 хитов сезона"><button type="button" class="carousel-arrow carousel-prev" data-hit-direction="-1" aria-label="Предыдущие изделия" disabled><img src="assets/reference/carousel-prev.svg" width="24" height="24" alt=""></button><div class="featured-track" id="hits-track" role="list" tabindex="0" aria-label="Хиты сезона — прокрутка стрелками или свайпом">${hits.map(p=>`<div class="featured-slide" role="listitem">${productCard(p,true)}</div>`).join('')}</div><button type="button" class="carousel-arrow carousel-next" data-hit-direction="1" aria-label="Следующие изделия"><img src="assets/reference/carousel-next.svg" width="24" height="24" alt=""></button></div></section>
 <section class="categories" aria-labelledby="home-catalog-heading">${title('Каталог изделий','home-catalog-heading')}<div class="category-grid">${categories.map(([name,image])=>`<a class="category-card" href="${catalogURL(name)}">${photo(image,'')}<span class="category-card-label">${esc(name)}</span></a>`).join('')}</div></section>
 <section class="how-works">${title('Как это работает')}<div class="steps">${[['choose','Выбираете изделие','Смотрите каталог и выбираете то, что нравится.'],['discuss','Обсуждаем детали и цену','Согласовываем дизайн, материалы и сроки.'],['deliver','Творю с теплом и заботой,','чтобы порадовать вас готовым результатом.']].map(([i,h,p],n)=>`<div class="step"><span class="step-icon"><img class="process-icon" src="assets/process/${i}.webp" alt="" width="88" height="88" loading="lazy"></span><span class="step-number">${n+1}</span><div><h3>${h}</h3><p>${p}</p></div>${n<2?icon('arrow','step-arrow'):''}</div>`).join('')}</div></section></div>`;
 if(SITE.heroVideo)setupHeroVideo();
 setupHomeCarousel();
}
function setupHeroVideo(){
 const video=document.querySelector('#hero-video');
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 reducedMotion.addEventListener('change',event=>{if(event.matches)video.pause();});
 if(!reducedMotion.matches)video.play().catch(()=>{});
}
function setupHomeCarousel(){
 const track=document.querySelector('#hits-track');
 if(!track)return;
 const previous=document.querySelector('.carousel-prev'),next=document.querySelector('.carousel-next');
 const update=()=>{previous.disabled=track.scrollLeft<=2;next.disabled=track.scrollLeft+track.clientWidth>=track.scrollWidth-2;};
 const move=(direction,page=true)=>{const slide=track.querySelector('.featured-slide'),gap=parseFloat(getComputedStyle(track).columnGap)||0,step=slide.getBoundingClientRect().width+gap;const visible=page?Math.max(1,Math.round(track.clientWidth/step)):1;track.scrollBy({left:direction*step*visible,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});};
 document.querySelectorAll('[data-hit-direction]').forEach(button=>button.addEventListener('click',()=>move(Number(button.dataset.hitDirection))));
 track.addEventListener('scroll',update,{passive:true});
 track.addEventListener('keydown',e=>{if(e.target===track&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();move(e.key==='ArrowLeft'?-1:1,false);}});
 window.addEventListener('resize',update);
 update();
}
function breadcrumb(last,extra=''){return `<div class="breadcrumb"><a href="./">Главная</a><span>›</span>${extra}${esc(last)}</div>`;}
function catalog(){
 const requestedCategory=params.get('category');
 const category=categories.find(([name])=>name===requestedCategory)?.[0]||'';
 const heading=category||'Каталог изделий';
 const items=category?products.filter(p=>p.category===category):products;
 const navigation=[['','Все изделия'],...categories.map(([name])=>[name,name])];
 document.title=heading+' — vamknam.by';
 app.innerHTML=`<div class="catalog-container">
 ${breadcrumb(heading,category?'<a href="catalog/">Каталог</a><span>›</span>':'')}
 <h1>${esc(heading)}</h1>
 <nav class="catalog-categories" aria-label="Разделы каталога">${navigation.map(([value,label])=>`<a href="${catalogURL(value)}"${value===category?' aria-current="page"':''}>${esc(label)}</a>`).join('')}</nav>
 <div class="catalog-grid">${items.map(p=>productCard(p)).join('')}</div></div>`;
}
function productPage(id){const p=getProduct(id);if(!p)return notFound();document.title=p.name+' — vamknam.by';const leaves=id==='leaves';const mainImage=leaves?'key-product-portrait':p.image;app.innerHTML=`<section class="product-layout"><div class="product-gallery"><div class="gallery-primary"><button class="main-photo ${leaves?'portrait-photo':''}" type="button" aria-label="Увеличить фотографию" aria-haspopup="dialog">${photo(mainImage,p.name,'',true)}</button><span class="photo-magnifier" hidden aria-hidden="true"></span></div><div class="thumbnails"><button class="thumb active" data-photo="${mainImage}" aria-label="Основной вид">${photo(mainImage,'Основной вид изделия')}</button>${leaves?`<button class="thumb" data-photo="key-product-flat" aria-label="Вид под углом">${photo('key-product-flat','Изделие под углом')}</button>`:''}</div></div><div class="product-info">${breadcrumb(p.name,`<a href="catalog/">Каталог</a><span>/</span><a href="${catalogURL(p.category)}">${p.category}</a><span>/</span>`)}<h1>${esc(p.name)}</h1><p class="product-price">${priceHTML(p)}</p><p class="price-note">${p.price===null?'Мастер уточнит стоимость после обсуждения':'Ориентировочная стоимость. Итог зависит от размера и персонализации.'}</p><p class="product-description">${esc(p.description)}</p><dl class="product-specs">${[['leaf','Материал','Качественная фанера (берёза)'],['ruler','Размер',p.size||'Согласовывается при заказе'],['edit','Персонализация','Можно добавить имя или надпись'],['clock','Срок изготовления','Уточняйте у мастера']].map(([i,label,value])=>`<div>${icon(i)}<dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl><div class="product-request-actions"><a class="add-to-cart" href="${consultationURL(p)}" data-discuss-product="${p.id}" aria-haspopup="dialog">Обсудить с мастером ${icon('chat')}</a><button type="button" class="button save-for-discussion" data-save-product="${p.id}">Сохранить для обсуждения</button></div></div></section><dialog id="photo-dialog" aria-labelledby="photo-viewer-title">
 <div class="photo-viewer-header">
  <h2 id="photo-viewer-title">${esc(p.name)}</h2>
  <button class="photo-viewer-button" type="button" data-photo-close aria-label="Закрыть фотографию" autofocus>${icon('close')}</button>
 </div>
 <div class="photo-viewer-viewport" tabindex="0" role="region" aria-label="Фотография товара">
  <div class="photo-viewer-canvas">${photo(mainImage,p.name)}</div>
 </div>
 <div class="photo-viewer-controls" role="group" aria-label="Масштаб фотографии">
  <button class="photo-viewer-button" type="button" data-photo-step="-0.5" aria-label="Уменьшить масштаб">${icon('minus')}</button>
  <output aria-live="off">100%</output>
  <button class="photo-viewer-button" type="button" data-photo-step="0.5" aria-label="Увеличить масштаб">${icon('plus')}</button>
 </div>
 </dialog>`;
 setupProductGallery();
}
function setupProductGallery(){
 const mainPhoto=document.querySelector('.main-photo');
 const mainImage=mainPhoto.querySelector('img');
 const dialog=document.querySelector('#photo-dialog');
 const viewport=dialog.querySelector('.photo-viewer-viewport');
 const image=viewport.querySelector('img');
 const hideMagnifier=setupPhotoMagnifier(mainPhoto,mainImage);
 const scaleLabel=dialog.querySelector('output');
 const zoomButtons=[...dialog.querySelectorAll('[data-photo-step]')];
 const thumbnails=[...document.querySelectorAll('.thumbnails [data-photo]')];
 let zoom=1;
 let drag;
 let pinch;

 function setZoom(value,x=viewport.clientWidth/2,y=viewport.clientHeight/2){
  const previous=image.getBoundingClientRect();
  const bounds=viewport.getBoundingClientRect();
  const relativeX=previous.width?Math.min(1,Math.max(0,(x+bounds.left-previous.left)/previous.width)):.5;
  const relativeY=previous.height?Math.min(1,Math.max(0,(y+bounds.top-previous.top)/previous.height)):.5;
  zoom=Math.max(1,Math.min(3,value));
  const width=image.naturalWidth||Number(image.getAttribute('width'));
  const height=image.naturalHeight||Number(image.getAttribute('height'));
  const fit=Math.min(viewport.clientWidth/width,viewport.clientHeight/height);
  image.style.width=width*fit*zoom+'px';
  const resized=image.getBoundingClientRect();
  viewport.scrollLeft+=resized.left-bounds.left+relativeX*resized.width-x;
  viewport.scrollTop+=resized.top-bounds.top+relativeY*resized.height-y;
  viewport.classList.toggle('is-zoomed',zoom>1);
  scaleLabel.value=Math.round(zoom*100)+'%';
  zoomButtons[0].setAttribute('aria-disabled',String(zoom===1));
  zoomButtons[1].setAttribute('aria-disabled',String(zoom===3));
 }

 thumbnails.forEach(thumb=>thumb.addEventListener('click',()=>{
  const name=thumb.dataset.photo;
  mainImage.src=A+name+'.webp';
  mainPhoto.classList.toggle('portrait-photo',name==='key-product-portrait');
  thumbnails.forEach(item=>item.classList.toggle('active',item===thumb));
 }));
 mainPhoto.addEventListener('click',()=>{
  hideMagnifier();
  image.src=mainImage.src;
  dialog.showModal();
  viewport.scrollTo(0,0);
  setZoom(1);
 });
 dialog.querySelector('[data-photo-close]').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
 image.addEventListener('load',()=>{if(dialog.open)setZoom(zoom);});
 new ResizeObserver(()=>{if(dialog.open)setZoom(zoom);}).observe(viewport);
 zoomButtons.forEach(button=>button.addEventListener('click',()=>setZoom(zoom+Number(button.dataset.photoStep))));
 viewport.addEventListener('wheel',event=>{
  const {left,top}=viewport.getBoundingClientRect();
  const delta=event.deltaY*(event.deltaMode===1?16:1);
  event.preventDefault();
  setZoom(zoom*Math.exp(-delta*.005),event.clientX-left,event.clientY-top);
 },{passive:false});

 viewport.addEventListener('pointerdown',event=>{
  if(event.pointerType!=='mouse'||event.button!==0||zoom===1)return;
  drag={x:event.clientX+viewport.scrollLeft,y:event.clientY+viewport.scrollTop};
  viewport.setPointerCapture(event.pointerId);
  viewport.classList.add('is-dragging');
  event.preventDefault();
 });
 viewport.addEventListener('pointermove',event=>{
  if(drag)viewport.scrollTo(drag.x-event.clientX,drag.y-event.clientY);
 });
 viewport.addEventListener('lostpointercapture',()=>{
  drag=undefined;
  viewport.classList.remove('is-dragging');
 });

 function pinchState(touches){
  const first=touches[0],second=touches[1];
  const {left,top}=viewport.getBoundingClientRect();
  return {
   x:(first.clientX+second.clientX)/2-left,
   y:(first.clientY+second.clientY)/2-top,
   distance:Math.hypot(first.clientX-second.clientX,first.clientY-second.clientY)
  };
 }
 viewport.addEventListener('touchstart',event=>{
  if(event.touches.length!==2)return;
  pinch=pinchState(event.touches);
  event.preventDefault();
 },{passive:false});
 viewport.addEventListener('touchmove',event=>{
  if(!pinch||event.touches.length!==2)return;
  const next=pinchState(event.touches);
  setZoom(zoom*next.distance/Math.max(1,pinch.distance),pinch.x,pinch.y);
  viewport.scrollLeft+=pinch.x-next.x;
  viewport.scrollTop+=pinch.y-next.y;
  pinch=next;
  event.preventDefault();
 },{passive:false});
 for(const type of ['touchend','touchcancel'])viewport.addEventListener(type,()=>{pinch=undefined;});
}
function setupPhotoMagnifier(mainPhoto,image){
 const frame=mainPhoto.parentElement;
 const lens=frame.querySelector('.photo-magnifier');
 const magnification=2.2;
 let source='';

 function hide(){
  lens.hidden=true;
  mainPhoto.classList.remove('is-magnifying');
 }
 function move(event){
  if(event.pointerType!=='mouse'||!image.complete||!image.naturalWidth)return;
  const bounds=image.getBoundingClientRect();
  const fit=mainPhoto.classList.contains('portrait-photo')?Math.max:Math.min;
  const scale=fit(bounds.width/image.naturalWidth,bounds.height/image.naturalHeight);
  const width=image.naturalWidth*scale;
  const height=image.naturalHeight*scale;
  const x=event.clientX-bounds.left-(bounds.width-width)/2;
  const y=event.clientY-bounds.top-(bounds.height-height)/2;
  if(x<0||x>width||y<0||y>height){hide();return;}

  const origin=frame.getBoundingClientRect();
  if(source!==image.currentSrc){
   source=image.currentSrc;
   lens.style.backgroundImage='url("'+source+'")';
  }
  lens.style.setProperty('--lens-x',event.clientX-origin.left+'px');
  lens.style.setProperty('--lens-y',event.clientY-origin.top+'px');
  lens.style.setProperty('--detail-x',x*magnification+'px');
  lens.style.setProperty('--detail-y',y*magnification+'px');
  lens.style.backgroundSize=width*magnification+'px '+height*magnification+'px';
  lens.hidden=false;
  mainPhoto.classList.add('is-magnifying');
 }

 mainPhoto.addEventListener('pointerenter',move);
 mainPhoto.addEventListener('pointermove',move);
 mainPhoto.addEventListener('pointerleave',hide);
 mainPhoto.addEventListener('pointercancel',hide);
 image.addEventListener('load',hide);
 window.addEventListener('scroll',hide,{passive:true});
 window.addEventListener('resize',hide);
 return hide;
}
function consultationItems(){
 const product=getProduct(params.get('product'));
 if(product)return [{id:product.id,qty:1}];
 return params.get('selection')==='1'||params.has('checkout')?cart:[];
}
function discussionDraft(items){
 const products=items.map(({id,qty})=>`${getProduct(id).name} — ${qty} шт.`);
 return ['Здравствуйте! Хочу обсудить изготовление изделия.', ...products].join('\n');
}
function phoneFallback(){
 return `<p class="discussion-phone">Нет Telegram? <a href="${PHONE_URL}">Позвонить мастеру: ${PHONE}</a></p>`;
}
function telegramDraftURL(text){
 const link=new URL(TG);
 link.searchParams.set('text',text);
 return link.href;
}
const botStatus=TELEGRAM_BOT?'<p class="telegram-launch-status" data-telegram-status role="status"></p>':'';
function telegramAction(items){
 return `<a class="button discussion-telegram" href="${telegramDraftURL(discussionDraft(items))}" target="_blank" rel="noopener" data-discussion-draft>Обсудить в Telegram ${icon('arrow')}</a>${botStatus}${phoneFallback()}`;
}
function discussionMessage(form){
 return [form.elements.text.value,form.querySelector('textarea').value.trim()].filter(Boolean).join('\n\n');
}
async function openBotDraft(text,control,save){
 if(control.getAttribute('aria-busy')==='true')return;
 const status=control.parentElement.querySelector('[data-telegram-status]');
 const popup=window.open('about:blank','_blank');
 if(popup)popup.opener=null;
 control.setAttribute('aria-busy','true');
 status.textContent='Готовим заявку для Telegram…';
 try{
  const response=await fetch(TELEGRAM_BOT.draftEndpoint,{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({text}),
   signal:AbortSignal.timeout(8000)
  });
  if(!response.ok)throw new Error('Draft unavailable');
  const {start}=await response.json();
  if(typeof start!=='string'||!/^[a-f0-9]{32}$/.test(start))throw new Error('Invalid draft');
  if(save)rememberDiscussion(text);
  const link=TG+'?start='+start;
  status.textContent='Нажмите «Запустить» в Telegram, чтобы передать заявку мастеру.';
  if(popup&&!popup.closed)popup.location.replace(link);else location.assign(link);
 }catch{
  if(popup&&!popup.closed)popup.close();
  status.textContent='Не удалось подготовить заявку. Попробуйте ещё раз или позвоните мастеру.';
 }finally{
  control.removeAttribute('aria-busy');
 }
}

const HISTORY_KEY='vamknam-discussion-history-v1';
const COOKIE_NAME='vamknam_discussion_preference';
const RETENTION_SECONDS=86400;
const RETENTION_MS=RETENTION_SECONDS*1000;
const cookieNotice=document.querySelector('#cookie-notice');
const historyDate=new Intl.DateTimeFormat('ru-BY',{dateStyle:'short',timeStyle:'short'});
let storageTimer;

function cookieChoice(){
 const prefix=COOKIE_NAME+'=';
 const value=document.cookie.split('; ').find(cookie=>cookie.startsWith(prefix))?.slice(prefix.length);
 const [mode,expiry]=value?.split('.')||[];
 const expiresAt=Number(expiry);
 return (mode==='allow'||mode==='decline')&&expiresAt>Date.now()?{mode,expiresAt}:null;
}
function readDiscussionHistory(){
 try{
  const raw=localStorage.getItem(HISTORY_KEY);
  if(raw===null)return [];
  const records=JSON.parse(raw);
  const now=Date.now();
  const cutoff=now-RETENTION_MS;
  const history=Array.isArray(records)?records.filter(entry=>typeof entry?.text==='string'&&entry.createdAt>cutoff&&entry.createdAt<=now&&Number.isFinite(entry.createdAt)):[];
  if(!history.length)localStorage.removeItem(HISTORY_KEY);
  else if(history.length!==records.length)localStorage.setItem(HISTORY_KEY,JSON.stringify(history));
  return history;
 }catch{return [];}
}
function clearDiscussionHistory(){
 try{localStorage.removeItem(HISTORY_KEY);}catch{}
}
function setCookieChoice(mode){
 const expiresAt=Date.now()+RETENTION_MS;
 const secure=location.protocol==='https:'?'; Secure':'';
 document.cookie=`${COOKIE_NAME}=${mode}.${expiresAt}; Max-Age=${RETENTION_SECONDS}; Path=${basePath}; SameSite=Lax${secure}`;
 if(mode==='decline')clearDiscussionHistory();
 refreshDiscussionStorage();
 if(cookieChoice()?.mode!==mode)toast('Браузер заблокировал сохранение настроек');
}
function rememberDiscussion(text){
 if(!text||cookieChoice()?.mode!=='allow')return;
 try{
  const history=readDiscussionHistory();
  history.unshift({text,createdAt:Date.now()});
  localStorage.setItem(HISTORY_KEY,JSON.stringify(history));
 }catch{return;}
 refreshDiscussionStorage();
}
function refreshDiscussionStorage(){
 const choice=cookieChoice();
 const history=readDiscussionHistory();
 cookieNotice.hidden=path==='/cookies'||Boolean(choice);
 document.querySelectorAll('[data-cookie-choice][aria-pressed]').forEach(button=>{
  button.setAttribute('aria-pressed',String(button.dataset.cookieChoice===choice?.mode));
 });
 const status=document.querySelector('[data-cookie-status]');
 if(status)status.textContent=choice?.mode==='allow'?'Сохранение истории включено.':choice?'Сохранение истории выключено.':'Настройки пока не выбраны.';

 const historyBodies=document.querySelectorAll('[data-history-body]');
 if(historyBodies.length){
  const entries=history.map(entry=>`<li>
   <time datetime="${new Date(entry.createdAt).toISOString()}">${historyDate.format(entry.createdAt)}</time>
   <p>${esc(entry.text)}</p>
   <a href="${telegramDraftURL(entry.text)}" target="_blank" rel="noopener" data-history-draft>Открыть черновик в Telegram</a>${botStatus}
  </li>`).join('');
  const content=entries?`<ul class="discussion-history-list">${entries}</ul><button class="history-clear" type="button" data-clear-discussion-history>Очистить историю</button>`:`<p>Пока нет сохранённых сообщений.</p>${choice?.mode==='allow'||path==='/cookies'?'':'<a href="cookies/">Настройки cookies и истории</a>'}`;
  historyBodies.forEach(body=>{if(body.innerHTML!==content)body.innerHTML=content;});
 }
 clearTimeout(storageTimer);
 const nextExpiry=history.reduce((next,entry)=>Math.min(next,entry.createdAt+RETENTION_MS),choice?.expiresAt??Infinity);
 if(Number.isFinite(nextExpiry))storageTimer=setTimeout(refreshDiscussionStorage,Math.max(1,nextExpiry-Date.now()));
}
function discussionForm(items){
 const productPreviews=items.map(({id,qty})=>{
  const product=getProduct(id);
  return `<li class="consultation-item">
   ${photo(product.image,'','consultation-item-photo')}
   <div>
    <strong>${esc(product.name)}</strong>
    <span class="consultation-item-price">${priceHTML(product)}${qty>1?' · '+qty+' шт.':''}</span>
   </div>
  </li>`;
 }).join('');
 return `<form class="discussion-form" action="${TG}" method="get" target="_blank" rel="noopener">
  ${productPreviews?`<ul class="consultation-items" role="list">${productPreviews}</ul>`:''}
  <label class="field">Пожелания (необязательно)<textarea rows="3" maxlength="700" placeholder="Например, какую надпись добавить"></textarea></label>
  <input type="hidden" name="text" value="${esc(discussionDraft(items))}">
  <button class="button discussion-telegram" type="submit">Обсудить в Telegram ${icon('arrow')}</button>
  ${botStatus}${phoneFallback()}
 </form>
 <details class="discussion-history">
  <summary>История обсуждений</summary>
  <div data-history-body></div>
 </details>`;
}
function orderPage(){
 const items=consultationItems();
 app.innerHTML=`<div class="order-container order-design">
  <section class="order-intro">
   <div class="order-intro-copy"><h1 class="order-title">Как обсудить изделие</h1><div class="title-flourish">${icon('flower')}</div><p class="order-lead">Напишите мастеру, чтобы обсудить дизайн, стоимость, срок изготовления и получение изделия.</p><div class="order-actions"><a class="button" href="${TG}">${icon('telegram')}Написать в Telegram</a><a class="button order-call" href="tel:+375447535310">${icon('phone')}${PHONE}</a></div></div>
   <img class="order-hero-art" src="assets/order/bird.webp" alt="" width="300" height="280" fetchpriority="high">
  </section>
  <div class="order-flow">
   <section class="order-step"><span class="order-number">1</span><div class="order-copy"><h2>Расскажите о вашей идее</h2><p>Напишите в Telegram или позвоните и сообщите:</p><ul class="order-checklist"><li>Желаемую дату готовности</li><li>Название изделия, размер, надпись и пожелания</li><li>Способ получения: самовывоз, Белпочта или Европочта</li></ul></div><img class="order-art" src="assets/order/checklist.webp" alt="" width="160" height="160" loading="lazy"></section>
   <section class="order-step dates-step"><span class="order-number">2</span><div class="order-copy"><h2>Согласуем дату</h2><p>Стоимость и дату готовности согласуем в переписке.<br>Напишите желаемый день — уточним возможность изготовления.</p><p class="order-hint dates-note">${icon('refresh')}Актуальные даты уточняйте у мастера.</p></div><img class="order-art" src="assets/order/calendar.webp" alt="" width="160" height="160" loading="lazy"></section>
   <section class="order-step pickup-step"><span class="order-number">3</span><div class="order-copy"><h2>Самовывоз</h2><p>${icon('pin')}<span><strong>Минск:</strong> пр. Дзержинского 126, стоянка «Простор», ст. м. Малиновка — после 18:30.</span></p><p>${icon('pin')}<span><strong>Фаниполь:</strong> ул. Зелёная — после 18:00.</span></p></div><img class="order-art" src="assets/order/home.webp" alt="" width="160" height="160" loading="lazy"></section>
   <section class="order-step mail-step"><span class="order-number">4</span><div class="order-copy"><h2>Доставка почтой</h2><p>Можно обсудить отправку Белпочтой или Европочтой. Адрес или отделение сообщите мастеру после согласования доставки.</p></div><img class="order-art" src="assets/process/deliver.webp" alt="" width="160" height="160" loading="lazy"></section>
  </div>
  <section class="order-request" id="request">
   <h2>Обсудить с мастером</h2>
   <p>Пожелания попадут в черновик сообщения. Стоимость и сроки обсудим в переписке или по телефону.</p>
   ${discussionForm(items)}
  </section>
 </div>`;
 if(location.hash==='#request'||params.has('checkout')||params.has('custom'))requestAnimationFrame(()=>document.querySelector('#request').scrollIntoView());
}
function itemCount(){return cart.reduce((sum,item)=>sum+item.qty,0);}
function itemCountText(count=itemCount()){const mod=count%100;return `${count} ${mod>=11&&mod<=14?'товаров':count%10===1?'товар':count%10>=2&&count%10<=4?'товара':'товаров'}`;}
function cartEntry(item,index){
 const p=getProduct(item.id);
 return `<article class="cart-entry"><a class="entry-photo" href="${productURL(p)}">${photo(p.image,p.name)}</a><div class="entry-body"><h3><a href="${productURL(p)}">${esc(p.name)}</a></h3><p class="entry-detail">${esc(item.text)||'Без персонализации'}</p><div class="entry-controls"><div class="quantity"><button type="button" data-cart-qty="${index}" data-delta="-1" ${item.qty===1?'disabled':''} aria-label="Уменьшить количество ${esc(p.name)}">${icon('minus')}</button><output aria-label="Количество ${esc(p.name)}">${item.qty}</output><button type="button" data-cart-qty="${index}" data-delta="1" ${item.qty===99?'disabled':''} aria-label="Увеличить количество ${esc(p.name)}">${icon('plus')}</button></div><button type="button" class="entry-remove" data-cart-remove="${index}" aria-label="Удалить ${esc(p.name)}">${icon('trash')}<span>Удалить</span></button></div></div></article>`;
}
function emptyCartContent(drawer=false){return `<div class="cart-empty"><span class="cart-empty-icon">${icon('chat')}</span><h2>Список пока пуст</h2><p>Сохраните изделия, которые хотите обсудить с мастером.</p><a class="button" href="catalog/">Посмотреть каталог ${icon('arrow')}</a>${drawer?'<button type="button" class="drawer-continue" data-cart-close>Продолжить просмотр</button>':''}</div>`;}
function renderCartDrawer(addedId=null){
 const content=document.querySelector('#cart-drawer-content');
 if(!cart.length){content.innerHTML=emptyCartContent(true);return;}
 content.innerHTML=`<div class="drawer-scroll">${addedId?`<div class="drawer-added" role="status">${icon('check')}<span>Изделие сохранено для обсуждения</span></div>`:''}<p class="drawer-count">${itemCountText()}</p><div class="drawer-items">${cart.map(cartEntry).join('')}</div></div><div class="drawer-summary"><p>Обсудите с мастером стоимость, персонализацию и получение.</p>${telegramAction(cart)}<a class="button drawer-view-cart" href="cart/">Открыть список</a><button type="button" class="drawer-continue" data-cart-close>Продолжить выбор</button></div>`;
}
function openCart(addedId=null){
 const drawer=document.querySelector('#cart-drawer');
 document.querySelector('#main-nav').classList.remove('open');
 document.querySelector('#menu-toggle').setAttribute('aria-expanded','false');
 document.querySelector('#menu-toggle').setAttribute('aria-label','Открыть меню');
 renderCartDrawer(addedId);
 if(!drawer.open)drawer.showModal();
 document.body.classList.add('cart-open');
}
function closeCart(){document.querySelector('#cart-drawer').close();}
function cartPage(){
 document.title='Список для обсуждения — vamknam.by';
 app.innerHTML=`<div class="standard-container cart-page">${breadcrumb('Список для обсуждения')}<div class="cart-page-heading"><h1>Список для обсуждения</h1>${cart.length?`<span>${itemCountText()}</span>`:''}</div>${cart.length?`<div class="cart-layout"><div><div class="cart-items">${cart.map(cartEntry).join('')}</div><a class="cart-continue-link" href="catalog/">← Продолжить выбор</a></div><aside class="cart-total"><h2>Обсудить выбранное</h2><div class="cart-summary-note">${icon('edit')}<p>Мастер ответит на вопросы и согласует с вами стоимость, срок и способ получения.</p></div>${telegramAction(cart)}</aside></div>`:emptyCartContent()}</div>`;
}
function refreshCartViews(focusSelector){
 const drawer=document.querySelector('#cart-drawer');
 const inDrawer=drawer.open;
 saveCart();
 if(inDrawer)renderCartDrawer();
 if(path==='/cart')cartPage();
 const scope=inDrawer?drawer:app;
 const next=focusSelector?scope.querySelector(focusSelector):null;
 if(next&&!next.disabled)next.focus();else if(inDrawer)drawer.querySelector('[data-cart-close]')?.focus();
}
function contentPage(name,content){document.title=name+' — vamknam.by';app.innerHTML=`<div class="standard-container content-page">${breadcrumb(name)}<h1>${name}</h1>${content}</div>`;}
function aboutPage(){contentPage('О мастере',`<div class="about-layout"><div class="about-copy"><h2>Ольга и Геннадий</h2><p>Создаём изделия из дерева с душой и вниманием к деталям. Ключницы, копилки, блокноты и декор — для вашего дома и в подарок близким.</p><p>От аккуратной лазерной резки до вашей личной надписи: обсудим форму, размер и оформление, чтобы готовая вещь радовала именно вас.</p><ul class="information-list"><li>${icon('leaf')}Натуральная фактура дерева</li><li>${icon('edit')}Имя, дата или надпись на заказ</li><li>${icon('parcel')}Отправка Белпочтой и Европочтой</li></ul><p>Выберите изделие в каталоге или расскажите о своей идее — согласуем детали, цену и срок изготовления.</p><div class="content-actions"><a class="button" href="catalog/">Смотреть каталог ${icon('arrow')}</a><a class="text-link" href="contacts/">Связаться с нами</a></div></div>${photo('leaves','Деревянная ключница с листьями','about-photo',true)}</div>`);}
function reviewsPage(){contentPage('Отзывы',`<div class="reviews-layout"><div class="reviews-copy"><h2>Поделитесь впечатлениями</h2><p>Уже заказывали изделие в нашей мастерской? Расскажите, как подарок порадовал вас или ваших близких. Нам важно ваше мнение.</p><p>Напишите нам в Instagram. Фотографию готового изделия можно приложить к сообщению.</p><div class="content-actions"><a class="button" href="${IG}" target="_blank" rel="noopener">Написать отзыв в Instagram ${icon('arrow')}</a><a class="text-link" href="catalog/">Посмотреть изделия</a></div></div><aside class="instagram-card">${icon('chat')}<h2>@vamknam.by</h2><p>Работы и публикации мастерской — в нашем Instagram.</p><a href="${IG}" target="_blank" rel="noopener">Открыть Instagram →</a></aside></div>`);}
function contactsPage(){contentPage('Контакты',`<p class="content-lead">Обсудим изделие, вашу надпись, дату готовности и доставку.</p><div class="contact-grid"><a class="contact-card" href="tel:+375447535310"><img class="contact-illustration" src="assets/contact/phone.webp" alt="" width="72" height="72" loading="lazy"><h2>Позвонить</h2><span>${PHONE}</span></a><a class="contact-card" href="${TG}"><img class="contact-illustration" src="assets/contact/telegram.webp" alt="" width="72" height="72" loading="lazy"><h2>Telegram</h2><span>Написать мастеру</span></a><a class="contact-card" href="${IG}" target="_blank" rel="noopener"><img class="contact-illustration" src="assets/contact/instagram.webp" alt="" width="72" height="72" loading="lazy"><h2>Instagram</h2><span>@vamknam.by</span></a></div><section class="pickup-info"><h2>Самовывоз</h2><p>${icon('pin')}<span><strong>Минск:</strong> пр. Дзержинского 126, стоянка «Простор», ст. м. Малиновка — после 18:30.</span></p><p>${icon('pin')}<span><strong>Фаниполь:</strong> ул. Зелёная — после 18:00.</span></p><p class="pickup-note">Время и место встречи согласуйте с мастером заранее.</p></section><section class="delivery-info"><h2>Доставка по Беларуси</h2><p>Отправляем Белпочтой и Европочтой. Способ получения, стоимость и срок отправки согласуем при заказе.</p><a class="button" href="how-to-order/">Обсудить изделие ${icon('arrow')}</a></section>`);}
function notFound(){app.innerHTML='<div class="standard-container"><h1>Страница не найдена</h1><p><a href="./">На главную</a></p></div>';}
function saveForDiscussion(id){
 const product=getProduct(id);
 if(!product)return;
 const alreadySaved=cart.some(item=>item.id===id);
 if(!alreadySaved){
  cart.push({id,qty:1,text:''});
  saveCart();
  document.querySelector('#cart-announcement').textContent=product.name+' сохранено для обсуждения.';
 }
 openCart(alreadySaved?null:id);
}
if(path==='/')home();else if(path==='/catalog')catalog();else if(path==='/how-to-order')orderPage();else if(path==='/about')aboutPage();else if(path==='/reviews')reviewsPage();else if(path==='/contacts')contactsPage();else if(path==='/cart')cartPage();else if(path.startsWith('/product')){const slug=path.split('/')[2];productPage(params.get('id')||(slug==='klyuchnitsa-listya'?'leaves':({savings:'house',cannon:'mini-bar',pen:'notebook'})[slug]||slug)||'leaves');}else if(path!=='/cookies')notFound();
saveCart();
refreshDiscussionStorage();
window.addEventListener('pageshow',refreshDiscussionStorage);
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)refreshDiscussionStorage();
});
window.addEventListener('storage',e=>{
 if(e.key===HISTORY_KEY||e.key===null)refreshDiscussionStorage();
});
const cartDrawer=document.querySelector('#cart-drawer');
cartDrawer.addEventListener('close',()=>document.body.classList.remove('cart-open'));
cartDrawer.addEventListener('click',e=>{if(e.target===cartDrawer){const r=cartDrawer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeCart();}});
const discussionDialog=document.querySelector('#discussion-dialog');
discussionDialog.addEventListener('click',e=>{
 if(e.target.closest('[data-discussion-close]'))discussionDialog.close();
});
document.addEventListener('formdata',e=>{
 if(!e.target.matches('.discussion-form'))return;
 const text=discussionMessage(e.target);
 e.formData.set('text',text);
 rememberDiscussion(text);
});
document.addEventListener('submit',e=>{
 if(!TELEGRAM_BOT||!e.target.matches('.discussion-form'))return;
 e.preventDefault();
 void openBotDraft(discussionMessage(e.target),e.target.querySelector('button[type="submit"]'),true);
});
document.querySelector('#menu-toggle').addEventListener('click',e=>{const btn=e.currentTarget;const open=btn.getAttribute('aria-expanded')!=='true';btn.setAttribute('aria-expanded',open);btn.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню');document.querySelector('#main-nav').classList.toggle('open',open);});
document.addEventListener('click',e=>{
 const preference=e.target.closest('[data-cookie-choice]');
 if(preference)setCookieChoice(preference.dataset.cookieChoice);
 if(e.target.closest('[data-clear-discussion-history]')){
  clearDiscussionHistory();
  refreshDiscussionStorage();
  toast('История обсуждений очищена');
 }
 const draft=e.target.closest('[data-discussion-draft], [data-history-draft]');
 if(draft){
  const text=new URL(draft.href).searchParams.get('text');
  const saveDraft=draft.hasAttribute('data-discussion-draft');
  if(TELEGRAM_BOT){
   e.preventDefault();
   void openBotDraft(text,draft,saveDraft);
  }else if(saveDraft)rememberDiscussion(text);
 }
 const save=e.target.closest('[data-save-product]');if(save)saveForDiscussion(save.dataset.saveProduct);
 const qty=e.target.closest('[data-cart-qty]');if(qty){const index=Number(qty.dataset.cartQty);const item=cart[index];if(item){item.qty=Math.max(1,Math.min(99,item.qty+Number(qty.dataset.delta)));refreshCartViews(`[data-cart-qty="${index}"][data-delta="${qty.dataset.delta}"]`);}}
 const remove=e.target.closest('[data-cart-remove]');if(remove){const index=Number(remove.dataset.cartRemove);if(cart[index]){cart.splice(index,1);refreshCartViews();}}
 if(e.target.closest('[data-cart-close]'))closeCart();
 const discussion=e.target.closest('[data-discuss-product], #header-cart');
 if(discussion&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
  e.preventDefault();
  const product=getProduct(discussion.dataset.discussProduct);
  const items=product?[{id:product.id,qty:1}]:cart;
  const listLink=!product&&cart.length?`<a class="discussion-list-link" href="cart/">Редактировать список изделий</a>`:'';
  discussionDialog.querySelector('.discussion-content').innerHTML=discussionForm(items)+listLink;
  refreshDiscussionStorage();
  discussionDialog.showModal();
 }
 if(e.target.closest('#main-nav a')){document.querySelector('#main-nav').classList.remove('open');document.querySelector('#menu-toggle').setAttribute('aria-expanded','false');}
});
const legacyPages={'#about':'about/','#reviews':'reviews/','#contacts':'contacts/'};
if(path==='/'&&legacyPages[location.hash])location.replace(new URL(legacyPages[location.hash],document.baseURI));
