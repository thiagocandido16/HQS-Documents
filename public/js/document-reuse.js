const emptyPhoto=()=>({src:'',size:100});
export function reuseNote(value,source,reviewed){
 if(!source)return value;
 if(!reviewed)throw Error('Confirme a revisão das instruções e fotos reutilizadas antes de salvar.');
 const note=value+'\nBase reutilizada: '+source.number+' · versão '+source.version+'; instruções e fotos revisadas pelo autor deste salvamento.';
 if(note.length>1000)throw Error('Reduza a observação para registrar também a origem do reaproveitamento.');
 return note;
}
const photo=value=>({src:value?.src||'',size:value?.size||100});
const emptyStep=()=>({description:'',photos:[emptyPhoto(),emptyPhoto()]});
const emptyInstruction=()=>({description:'',photo:emptyPhoto()});
function pages(items,size,fill){const result=[];for(let i=0;i<items.length;i+=size){const page=items.slice(i,i+size);while(page.length<size)page.push(fill());result.push(page);}return result.length?result:[Array.from({length:size},fill)];}
export function reuseOperations(target,source){
 const next=structuredClone(target),isIT=source.documentType==='IT';
 if(next.documentType==='STR'){
  if(isIT){
   const steps=source.instructions.flat().filter(s=>s.description||s.photo?.src).map(s=>({description:s.description,photos:[photo(s.photo),emptyPhoto()]}));
   next.operations=pages(steps,3,emptyStep).map(steps=>({manuals:['','',''],defectEdited:false,steps}));
  }else next.operations=structuredClone(source.operations);
  if(next.operations.length>40)throw Error('O conteúdo excede o limite de 40 páginas de operações STR.');
 }else if(next.documentType==='IT'){
  if(isIT)next.instructions=structuredClone(source.instructions);
  else{
   const instructions=source.operations.flatMap(p=>p.steps).flatMap(s=>{
    const photos=s.photos.filter(p=>p.src);return photos.length?photos.map(p=>({description:s.description,photo:photo(p)})):s.description?[{description:s.description,photo:emptyPhoto()}]:[];
   });next.instructions=pages(instructions,4,emptyInstruction);
  }
  if(next.instructions.length>20)throw Error('O conteúdo excede o limite de 20 páginas IT. Nenhuma instrução foi descartada.');
 }else throw Error('Modelo de destino inválido.');
 return next;
}
if(typeof window!=='undefined')window.HQSDocumentReuse={reuseOperations};

