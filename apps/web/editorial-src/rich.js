import {Editor,Node,Extension,mergeAttributes} from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import {TextStyle,FontFamily} from '@tiptap/extension-text-style';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import Youtube from '@tiptap/extension-youtube';
import Image from '@tiptap/extension-image';
const LazyYoutube=Youtube.extend({renderHTML({HTMLAttributes:a}){return ['div',{'data-youtube-video':''},['button',{type:'button',class:'editorial-video',contenteditable:'false'},'▶ Video de YouTube · disponible en la vista previa']];}});
const FontSize=Extension.create({name:'fontSize',addGlobalAttributes(){return [{types:['textStyle'],attributes:{fontSize:{default:null,parseHTML:e=>e.style.fontSize,renderHTML:a=>a.fontSize?{style:`font-size:${a.fontSize}`}:{}}}}];}});
const Figure=Image.extend({addAttributes(){return {...this.parent?.(),caption:{default:''},originalId:{default:null}};},renderHTML({HTMLAttributes}){const {caption,originalId,...attrs}=HTMLAttributes;return ['figure',{},['img',attrs],['figcaption',{},caption||'']];}});
const CTA=Node.create({name:'cta',group:'block',atom:true,addAttributes(){return {href:{default:'/'},label:{default:'Conocer más'}};},parseHTML(){return [{tag:'a[data-cta]'}];},renderHTML({HTMLAttributes:a}){return ['div',{},['a',{href:a.href,'data-cta':'',class:'editorial-cta'},a.label]];}});
const Column=Node.create({name:'column',content:'block+',isolating:true,parseHTML(){return [{tag:'div[data-column]'}];},renderHTML(){return ['div',{'data-column':''},0];}});
const Columns=Node.create({name:'columns',group:'block',content:'column column',isolating:true,parseHTML(){return [{tag:'div.editorial-columns'}];},renderHTML(){return ['div',{class:'editorial-columns'},0];}});
export function mountRich(element,document,onChange){return new Editor({element,editorProps:{attributes:{role:'textbox','aria-label':'Cuerpo del artículo','aria-multiline':'true'}},extensions:[StarterKit.configure({heading:{levels:[2,3,4]},link:{openOnClick:false},code:false,codeBlock:false}),TextStyle,FontFamily,FontSize,TextAlign.configure({types:['heading','paragraph']}),Highlight,LazyYoutube.configure({nocookie:true}),Figure,CTA,Column,Columns],content:document,onUpdate:({editor})=>onChange(editor.getJSON())});}
