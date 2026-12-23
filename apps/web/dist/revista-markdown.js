import {lexer} from './marked.esm.js';
import {validateDocument,safeLink} from './editorial-document.js';
function inline(tokens,marks=[]){
 return tokens.flatMap(t=>{
  if(t.type==='br')return [{type:'hardBreak'}];
  const type={strong:'bold',em:'italic',del:'strike',link:'link'}[t.type];
  if(t.tokens){
   const mark=type==='link'?(safeLink(t.href)?{type,attrs:{href:t.href}}:null):type?{type}:null;
   return inline(t.tokens,mark?[...marks,mark]:marks);
  }
  const text=t.type==='html'?t.raw:t.text||t.raw;
  return text?[{type:'text',text,marks}]:[];
 });
}
function blocks(tokens){
 return tokens.filter(t=>t.type!=='space'&&t.type!=='def').map(t=>{
  if(t.type==='hr')return {type:'horizontalRule'};
  if(t.type==='blockquote')return {type:'blockquote',content:blocks(t.tokens)};
  if(t.type==='list')return {type:t.ordered?'orderedList':'bulletList',content:t.items.map(i=>{
   const content=blocks(i.tokens);
   if(content[0]?.type!=='paragraph')content.unshift({type:'paragraph'});
   return {type:'listItem',content};
  })};
  const content=inline(t.tokens||[{text:t.raw}]);
  return t.type==='heading'?{type:'heading',attrs:{level:Math.max(2,Math.min(4,t.depth))},content}:{type:'paragraph',content};
 });
}
export function parseMarkdown(source){
 const tokens=lexer(source.replace(/^\uFEFF/,'').trim());
 const title=tokens[0]?.depth===1?inline(tokens.shift().tokens).map(n=>n.text).join(''):'';
 const document={type:'doc',content:blocks(tokens)};
 if(!document.content.length)throw Error('El archivo debe incluir texto para el artículo.');
 validateDocument(document);
 return {title,document};
}
