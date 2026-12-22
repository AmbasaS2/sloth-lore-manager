const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {JSDOM}=require('./fixture-ui-language.cjs');
const source=readFileSync(join(__dirname,'../index.js'),'utf8');
const css=readFileSync(join(__dirname,'../style.css'),'utf8');
function prod(name){
 const m=source.match(new RegExp('^function '+name+'\\([^]*?^}','m'));
 assert.ok(m,'production function missing: '+name);return m[0];
}

test('bulk translation action is separate from automatic on-open/retranslate/original-sync choices',()=>{
 const dom=new JSDOM('<div id="sloth-lm-ai-tools"></div>',{runScripts:'outside-only'});
 const w=dom.window;
 const stubs=[
   'const VERSION="test";const state={bulkTranslation:null};',
   'const settings={translateMissingOnOpen:true,autoTranslateSource:false,autoSyncToSource:false};',
   'const getSettings=()=>settings;',
   'const createElement=(tag,cls,txt)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(txt)node.textContent=txt;return node;};',
   'let saved=0,autoSyncCalls=0,opened=0;',
   'const saveSettingsDebounced=()=>{saved++};',
   'const syncAutoControls=()=>{autoSyncCalls++};',
   'const updateBulkTranslationStatus=()=>{};',
   'const showLorebookTranslationPicker=()=>{opened++};',
 ].join('\n');
 w.eval(stubs+'\n'+prod('createQuickTranslationOptions')+
   '\nwindow.make=createQuickTranslationOptions;window.inspect=()=>({settings,saved,autoSyncCalls,opened});');
 try{
  const root=w.make();w.document.getElementById('sloth-lm-ai-tools').append(root);
  assert.equal(w.make(),root,'existing controls reused without duplication');
  const action=root.querySelector('.sloth-lm-bulk-action');
  const automatic=root.querySelector('.sloth-lm-auto-options');
  assert.equal(action.querySelectorAll('button#sloth-lm-translate-book').length,1);
  assert.equal(action.querySelectorAll('input[type=checkbox]').length,0);
  const bulkGroup=root.querySelector('[data-settings-group="bulk-translation"]');
  const autoGroup=root.querySelector('[data-settings-group="automatic-translation"]');
  assert.ok(bulkGroup.contains(action));
  assert.ok(autoGroup.contains(automatic));
  assert.equal(autoGroup.querySelector('.sloth-lm-settings-group-heading strong').textContent,'자동 번역 · 원문 반영 설정');
  assert.equal(bulkGroup.querySelector('#sloth-lm-bulk-status'),root.querySelector('#sloth-lm-bulk-status'));
  assert.equal(autoGroup.querySelector('#sloth-lm-bulk-status'),null);
  assert.equal(bulkGroup.querySelector('.sloth-lm-settings-info').tagName,'BUTTON');
  assert.match(bulkGroup.querySelector('.sloth-lm-settings-info').dataset.slothLmHelp,/미번역 항목만 번역/);
  assert.equal(bulkGroup.querySelector('.sloth-lm-settings-info-text'),null);
  assert.equal(automatic.querySelectorAll('.sloth-lm-auto-option-grid > label > input').length,3);
  assert.equal(root.querySelector('#sloth-lm-translate-missing').checked,true);
  assert.equal(root.querySelector('#sloth-lm-auto-translate').checked,false);
  const input=automatic.querySelector('#sloth-lm-translate-missing');input.checked=false;input.dispatchEvent(new w.Event('change',{bubbles:true}));
  const retranslate=automatic.querySelector('#sloth-lm-auto-translate');retranslate.checked=true;retranslate.dispatchEvent(new w.Event('change',{bubbles:true}));
  const reflection=automatic.querySelector('#sloth-lm-auto-sync');reflection.checked=true;reflection.dispatchEvent(new w.Event('change',{bubbles:true}));
  const result=w.inspect();
  assert.equal(result.settings.translateMissingOnOpen,false);
  assert.equal(result.settings.autoTranslateSource,true);
  assert.equal(result.settings.autoSyncToSource,true);
  assert.equal(result.saved,3);assert.equal(result.autoSyncCalls,1);
  action.querySelector('button').click();
  assert.equal(w.inspect().opened,1,'button still opens the original picker');
 }finally{w.close();}
});

test('compact editor uses native controls, labels have readable scale without mobile shrinking',()=>{
 assert.match(css,/#WorldInfo\.sloth-lm-active \.sloth-lm-entry-meta :is\(label, small, span, \.checkbox, \.checkbox_label\)\s*\{[^}]*font-size:\s*inherit/s);
 const nativeCheckboxRule=css.match(/#WorldInfo\.sloth-lm-active \.sloth-lm-entry-meta,[^}]+\}/s);
 assert.ok(nativeCheckboxRule);
 assert.doesNotMatch(nativeCheckboxRule[0],/font-size:\s*0\.8em/);
 assert.match(css,/#WorldInfo\.sloth-lm-active \.sloth-lm-panel\s*\{[^}]*font-size:\s*max\(14px, 0\.95em\)/s);
 assert.match(css,/#WorldInfo\.sloth-lm-active \.sloth-lm-overrides-grid > \.sloth-lm-override-field\s*\{[^}]*grid-template-rows:\s*minmax\(20px, auto\) minmax\(32px, auto\)/s);
 assert.match(css,/#WorldInfo\.sloth-lm-active \.sloth-lm-group-grid > \.sloth-lm-group-field\s*\{[^}]*grid-template-rows:\s*minmax\(20px, auto\) auto/s);
});

test('quick options have one real label group and no legacy two-column shrinking',()=>{
 assert.match(css,/#sloth-lm-ai-tools \.sloth-lm-auto-options\s*\{[^}]*border-top:\s*1px solid var\(--sloth-lm-border\)/);
 assert.match(css,/#sloth-lm-ai-tools \.sloth-lm-auto-option-grid\s*\{[^}]*grid-template-columns:\s*repeat\(auto-fit/);
 assert.doesNotMatch(css,/#sloth-lm-ai-tools #sloth-lm-quick-options-host > \.sloth-lm-quick-options\s*\{[^}]*font-size:\s*0\.88em/s);
 assert.match(css,/#sloth-lm-ai-tools \.sloth-lm-settings-card-body,[\s\S]*?gap:\s*6px/s);
 assert.match(css,/#sloth-lm-ai-tools \.sloth-lm-settings-card-body,[\s\S]*?gap:\s*6px/s);
 assert.match(css,/#WorldInfo\.sloth-lm-active \.sloth-lm-entry-editor-head\s*\{[^}]*min-height:\s*27px/s);
});
