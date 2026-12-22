const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const root = join(__dirname, '..');
const css = readFileSync(join(root, 'library-shelf.css'), 'utf8');
const library = require('./library-fixture-script.cjs').libraryFixtureScript();

test('Chromium: 3 memory views, all 4 themes, 3 widths; append and exact UID navigation', async () => {
    const browser = await chromium.launch({headless:true, ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH,args:['--no-sandbox']} : {})});
    let checked=0;
    try {
        for(const width of [320,390,900]){
            const page=await browser.newPage({viewport:{width,height:820}});
            try{
                await page.setContent('<!doctype html><html><body></body></html>');
                await page.addStyleTag({content:css});
                await page.addScriptTag({content:library});
                for(const theme of ['mac','blackberry','ebook','antique']){
                    await page.evaluate(async ({theme,width})=>{
                        window.libraryFixture?.close();
                        const entries=Object.fromEntries(Array.from({length:240},(_,i)=>[i,{
                            uid:i,order:i,comment:'Record '+i,content:'**Timeline**: 1975-09-01\n\n**Scene**\n'+('**Full source** text with long content. '+'Full source text with long content. '.repeat(23))+'\n\n**Result**\nOutcome '+i
                        }]));
                        window.mode='timeline';
                        window.libraryFixture=window.createStandaloneLibrary({
                            document,listBooks:()=>['Book'],linkedBooks:()=>new Set(['Book']),
                            loadBook:async()=>({entries}),loadTranslations:async()=>{},translationFor:()=>({}),
                            renderReadMarkdown:(target,content)=>{
                                // A minimal paragraph/heading renderer for layout testing;
                                // production uses the existing sanitized Showdown pipeline.
                                for(const block of content.split(/\n\n/)){
                                    const p=document.createElement('p');p.textContent=block.replaceAll('**','');target.append(p);
                                }
                            },
                            saveContent:async()=>{},saveTranslation:async()=>{},translateOne:async()=>{},openAdvanced:()=>{},
                            getType:()=> 'memory',getTypeMap:()=>({Book:'memory'}),getTags:()=>[],getTagMap:()=>({}),setTags:async()=>{},
                            getTheme:()=>theme,getListPageSize:()=>5,getListOrder:()=> 'normal',
                            getMemoryView:()=>window.mode,setMemoryView:async v=>{window.mode=v;},
                            getLinkedOnly:()=>true,getWindowSize:()=>({width:Math.min(width-16,820),height:760}),notify:()=>{}
                        });
                        window.libraryFixture.open();document.querySelector('[data-action="select-book"]').click();
                    },{theme,width});
                    await page.waitForSelector('.sloth-lm-library-memory-record');
                    for(const mode of ['timeline','continuous','page']){
                        if(mode!=='timeline'){
                            await page.locator('.sloth-lm-library-book-meta summary').click();
                            await page.locator('#sloth-lm-library-reader-memory-view').selectOption(mode);
                            await page.waitForFunction(mode=>window.mode===mode && !document.querySelector('#sloth-lm-library-reader-memory-view').disabled,mode);
                            if(await page.locator('.sloth-lm-library-book-meta').evaluate(e=>e.open))await page.locator('.sloth-lm-library-book-meta summary').click();
                            await page.waitForSelector(mode==='page'?'.sloth-lm-library-diary-page':'.sloth-lm-library-memory-'+mode);
                        }
                        const result=await page.evaluate(({mode})=>{
                            const q=s=>document.querySelector(s);
                            const body=q('.sloth-lm-library-body');
                            const frame=q('.sloth-lm-library-reader-frame');
                            const buttons=[...document.querySelectorAll('.sloth-lm-library-memory-heading > *, .sloth-lm-library-memory-heading select')].filter(b=>!b.classList.contains('sloth-lm-library-page-options'));
                            const start=body.scrollWidth-body.clientWidth;
                            const frameOverflow=frame.scrollWidth-frame.clientWidth;
                            let count, preserved=true, inline=null;
                            if(mode==='timeline'){
                                const first=q('.sloth-lm-library-memory-record');
                                const other=document.querySelectorAll('.sloth-lm-library-memory-record')[1];
                                const toggle=first.querySelector('[data-action="memory-toggle-full"]');
                                const preview=first.querySelector('.sloth-lm-library-memory-preview');
                                const previewSize=getComputedStyle(preview).fontSize;
                                const strong=preview.querySelector('strong');
                                const emphasis=strong?.textContent;
                                const emphasisWeight=Number(getComputedStyle(strong || preview).fontWeight);
                                const previewText=preview.textContent.replace(/…$/,'');
                                const previewRect=preview.getBoundingClientRect();
                                const headingRect=first.querySelector('.sloth-lm-library-entry-title').getBoundingClientRect();
                                const buttonRect=toggle.getBoundingClientRect();
                                const recordRect=first.getBoundingClientRect();
                                const spacing={titleBody:previewRect.top-headingRect.bottom,
                                    beforeButton:buttonRect.top-previewRect.bottom,
                                    afterButton:recordRect.bottom-buttonRect.bottom,height:buttonRect.height};
                                const beforeTop=body.scrollTop;
                                toggle.click();
                                const prose=first.querySelector('.sloth-lm-library-prose');
                                const paragraph=prose.firstElementChild || prose;
                                const fullRect=paragraph.getBoundingClientRect();
                                inline={previewSize,emphasis,emphasisWeight,spacing,fullSize:getComputedStyle(paragraph).fontSize,
                                    full:prose.textContent.startsWith(previewText)&&prose.textContent.includes('Outcome 0'),
                                    previewLength:Array.from(previewText).length,
                                    sameStart:Math.abs(previewRect.left-fullRect.left)<=1&&Math.abs(previewRect.top-fullRect.top)<=1,
                                    toolsBefore:first.querySelector('.sloth-lm-library-reader-tools').compareDocumentPosition(prose)&Node.DOCUMENT_POSITION_FOLLOWING,
                                    foldAfter:prose.compareDocumentPosition(toggle)&Node.DOCUMENT_POSITION_FOLLOWING,
                                    sameOther:other===document.querySelectorAll('.sloth-lm-library-memory-record')[1],
                                    sameFirst:first===q('.sloth-lm-library-memory-record'),
                                    noPage:!q('.sloth-lm-library-diary-page'),
                                    expanded:toggle.getAttribute('aria-expanded')==='true',
                                    detailCount:document.querySelectorAll('.sloth-lm-library-detail').length,
                                    overflow:body.scrollWidth-body.clientWidth,
                                    stableScroll:Math.abs(body.scrollTop-beforeTop)<=1};
                                toggle.click();
                                inline.folded=!first.querySelector('.sloth-lm-library-detail')&&!first.querySelector('.sloth-lm-library-memory-summary').hidden;
                            }
                            if(mode!=='page'){
                                const first=q('.sloth-lm-library-memory-record');
                                q('[data-action="memory-more"]').click();
                                preserved=first===q('.sloth-lm-library-memory-record');
                                count=document.querySelectorAll('.sloth-lm-library-memory-record').length;
                            }else count=document.querySelectorAll('.sloth-lm-library-diary-page').length;
                            return {start,frameOverflow,count,preserved,inline,
                                modeButtons:document.querySelectorAll('[data-action="memory-view"], .sloth-lm-library-memory-views').length,
                                ink:getComputedStyle(frame).getPropertyValue('--memory-ink').trim(),
                                timelineRule:mode==='timeline'?getComputedStyle(q('.sloth-lm-library-memory-record')).borderInlineStartColor:null,
                                buttonOverlap:buttons.some((b,i)=>buttons.slice(i+1).some(c=>{
                                    const a=b.getBoundingClientRect(),d=c.getBoundingClientRect();
                                    return a.left<d.right-1&&a.right>d.left+1&&a.top<d.bottom-1&&a.bottom>d.top+1;
                                }))};
                        },{mode});
                        assert.ok(result.start<=1,JSON.stringify({theme,width,mode,result}));
                        assert.ok(result.frameOverflow<=1,JSON.stringify({theme,width,mode,result}));
                        assert.equal(result.buttonOverlap,false,JSON.stringify({theme,width,mode,result}));
                        assert.equal(result.modeButtons,0);
                        assert.ok(result.ink);
                        if(mode==='timeline') {
                            assert.notEqual(result.timelineRule, 'rgb(0, 0, 0)');
                            const x=result.inline;
                            assert.equal(x.previewSize,x.fullSize,JSON.stringify({theme,width,x}));
                            assert.equal(x.emphasis,'Full source',JSON.stringify({theme,width,x}));
                            assert.equal(x.emphasisWeight,600,JSON.stringify({theme,width,x}));
                            assert.ok(x.previewLength>0&&x.previewLength<=100,JSON.stringify({theme,width,x}));
                            assert.ok(x.full&&x.sameStart&&x.toolsBefore&&x.foldAfter&&x.sameOther&&x.sameFirst&&x.noPage&&x.expanded&&x.folded&&x.stableScroll,JSON.stringify({theme,width,x}));
                            assert.equal(x.detailCount,1);
                            assert.ok(x.spacing.titleBody>=4 && x.spacing.titleBody<=12
                                && x.spacing.beforeButton>=0 && x.spacing.beforeButton<=8
                                && x.spacing.afterButton<=12 && x.spacing.height<=26,JSON.stringify({theme,width,spacing:x.spacing}));
                            assert.ok(x.overflow<=1,JSON.stringify({theme,width,x}));
                        }
                        assert.ok(result.preserved);
                        assert.equal(result.count,mode==='page'?(theme==='antique'&&width===900?2:1):10);
                        checked++;
                    }
                }
            }finally{await page.close();}
        }
    }finally{await browser.close();}
    assert.equal(checked,36);
});

test('Chromium: compact paragraph separators and responsive lazy people portraits across all skins', async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH,args:['--no-sandbox']}:{})});
 try {
   for(const width of [320,460,900]){
     const page=await browser.newPage({viewport:{width,height:780}});
     try {
       await page.setContent('<!doctype html><html><body></body></html>');
       await page.addStyleTag({content:css});
       await page.addScriptTag({content:library});
       for(const theme of ['mac','blackberry','ebook','antique']){
         await page.evaluate(({theme,width})=>{
           window.libraryFixture?.close();
           window.libraryFixture=window.createStandaloneLibrary({
             document,listBooks:()=>['Memory','People'],linkedBooks:()=>new Set(['Memory','People']),
             loadBook:async()=>({entries:{1:{uid:1,order:1,comment:'Portrait title',content:'First paragraph.\n\nSecond paragraph.\n\n## Section\nLast line.'}}}),
             loadTranslations:async()=>{},translationFor:()=>({}),getTheme:()=>theme,
             getType:book=>book==='Memory'?'memory':'people',getMemoryView:()=> 'timeline',
             getEntryImage:book=>book==='People'?'/user/images/portrait.png':'',
             getEntryImageMap:book=>book==='People'?{1:'/user/images/portrait.png'}:null,
             getWindowSize:()=>({width:Math.min(width-16,820),height:720}),
             notify:()=>{}
           });
           window.libraryFixture.open();
         },{theme,width});
         await page.locator('[data-action="select-book"][data-book="Memory"]').click();
         const preview=page.locator('.sloth-lm-library-memory-preview');
         await preview.waitFor();
         const rhythm=await preview.evaluate(p=>{
           const gaps=[...p.querySelectorAll('.sloth-lm-library-preview-paragraph-break')].map(n=>n.getBoundingClientRect().height);
           return {gaps,font:parseFloat(getComputedStyle(p).fontSize),text:p.textContent,overflow:p.scrollWidth-p.clientWidth};
         });
         assert.equal(rhythm.gaps.length,2,JSON.stringify({theme,width,rhythm}));
         assert.ok(rhythm.gaps.every(g=>g>0&&g<rhythm.font*.5),JSON.stringify({theme,width,rhythm}));
         assert.match(rhythm.text,/First paragraph\.\n\nSecond paragraph\./);
         assert.ok(rhythm.overflow<=1,JSON.stringify({theme,width,rhythm}));
         assert.equal(await page.evaluate(()=>window.libraryFixture.openEntry('People','1')),true);
         const photo=page.locator('.sloth-lm-library-detail-people > .sloth-lm-library-profile-photo');
         await photo.waitFor();
         const geo=await photo.evaluate(f=>{
           const r=f.getBoundingClientRect(), t=f.parentElement.querySelector('h3').getBoundingClientRect(), p=f.parentElement.querySelector('.sloth-lm-library-pages').getBoundingClientRect();
           const img=f.querySelector('img'), thumb=document.querySelector('.sloth-lm-library-person-initial img');
           const th=thumb?.getBoundingClientRect(), i=img.getBoundingClientRect();
           return {w:r.width,body:p.width,dx:Math.abs(r.left-p.left),titleAbove:t.bottom<=r.top+1,bodyBelow:r.bottom<=p.top+1,
             imageWidth:i.width,objectFit:getComputedStyle(img).objectFit,lazy:img.loading,
             thumbLazy:thumb?.loading,thumbWidth:th?.width||0};
         });
         assert.ok(Math.abs(geo.w-geo.body)<=1&&geo.dx<=1&&Math.abs(geo.imageWidth-geo.body)<=1&&geo.titleAbove&&geo.bodyBelow,JSON.stringify({theme,width,geo}));
         assert.equal(geo.thumbLazy,'lazy');
         assert.ok(geo.thumbWidth<=36,JSON.stringify({theme,width,geo}));
         assert.equal(geo.objectFit,'contain');
         assert.equal(geo.lazy,'lazy');
         assert.equal(await page.locator('.sloth-lm-library-entry-image img').count(),1);
         await page.evaluate(()=>window.libraryFixture.close());
       }
     }finally{await page.close();}
   }
 }finally{await browser.close();}
});
