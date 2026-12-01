import test from 'node:test';
import assert from 'node:assert/strict';
import {reuseOperations,reuseNote} from '../public/js/document-reuse.js';
const photo=n=>({src:'data:image/png;base64,'+n,size:65});
const blankPhoto=()=>({src:'',size:100});
const it=(count=4)=>({schema:1,documentType:'IT',fields:{number:{value:'IT-OLD'},requester:{value:'Antigo'}},training:[{name:'Assinatura antiga'}],ppe:{old:true},instructions:Array.from({length:Math.ceil(count/4)},(_,p)=>Array.from({length:4},(_,i)=>({description:'Etapa '+(p*4+i+1),photo:photo(p*4+i+1)})))});
const str=()=>({schema:2,documentType:'STR',fields:[{key:'legacy:0',value:'STR-NOVO'}],training:[''],ppe:{new:true},operations:[{manuals:['Nota'],defectEdited:false,steps:Array.from({length:3},()=>({description:'Destino',photos:[blankPhoto(),blankPhoto()]}))}]});
test('IT to STR keeps every instruction and photo in order, pads pages and preserves target identity',()=>{
 const source=it(8),before=structuredClone(source),target=str(),result=reuseOperations(target,source);
 assert.equal(result.operations.length,3);assert.equal(result.operations[2].steps[1].description,'Etapa 8');
 assert.deepEqual(result.operations[0].steps[0].photos,[photo(1),blankPhoto()]);
 assert.deepEqual(result.fields,target.fields);assert.deepEqual(result.training,target.training);assert.deepEqual(result.ppe,target.ppe);
 assert.deepEqual(source,before);assert.equal(target.operations[0].steps[0].description,'Destino');
});
test('reusing STR copies only operations, preserving the new request and blank signatures',()=>{
 const source=str(),target=str();source.fields[0].value='STR-ANTIGA';source.training=['Assinado'];source.operations[0].steps[0].photos=[photo(1),photo(2)];
 const result=reuseOperations(target,source);assert.equal(result.fields[0].value,'STR-NOVO');assert.deepEqual(result.training,['']);
 assert.deepEqual(result.operations,source.operations);result.operations[0].steps[0].description='Novo';assert.equal(source.operations[0].steps[0].description,'Destino');
});
test('STR to IT preserves both photos and refuses oversized transfers without truncation',()=>{
 const source=str();source.operations[0].steps[0].photos=[photo(1),photo(2)];
 const result=reuseOperations(it(),source);assert.equal(result.instructions[0][0].photo.src,photo(1).src);assert.equal(result.instructions[0][1].photo.src,photo(2).src);
 source.operations=Array.from({length:40},()=>structuredClone(source.operations[0]));assert.throws(()=>reuseOperations(it(),source),/20 páginas/);
});
test('reuse requires review and records source version without exceeding the note limit',()=>{
 const source={number:'IT-071',version:2};assert.throws(()=>reuseNote('',source,false),/Confirme/);
 assert.match(reuseNote('Conferido',source,true),/IT-071 · versão 2/);assert.throws(()=>reuseNote('a'.repeat(1000),source,true),/Reduza/);
 assert.equal(reuseNote('Criação',null,false),'Criação');
});

