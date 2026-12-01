import {reuseOperations,reuseNote} from './document-reuse.js';
export function mountReuse({record,documents,request,editor,canApply,onApply}){
 const panel=document.createElement('section');panel.className='reuse-tools';
 panel.style.cssText='margin:16px 24px;padding:12px 16px;border:1px solid #b8c2c9;background:#fff;border-radius:8px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;font:13px Arial,sans-serif';
 const button=document.createElement('button');button.type='button';button.textContent='Reutilizar operação semelhante';
 const status=document.createElement('span');status.setAttribute('role','status');status.textContent='Instruções e fotos podem ser usadas como base.';
 panel.append(button,status);document.querySelector('.editor-toolbar').after(panel);
 const label=document.createElement('label');label.style.display='none';
 const reviewed=document.createElement('input');reviewed.type='checkbox';reviewed.style.cssText='width:auto;display:inline-block;margin-right:8px';
 label.append(reviewed,document.createTextNode('Revisei as instruções e fotos reutilizadas para esta operação.'));document.querySelector('#save-note').closest('label').after(label);
 let source=null,disposed=false,dialog=null;
 async function apply(doc){
  if(!canApply())throw Error('O reaproveitamento está disponível apenas em um documento novo da solicitação.');
  const data=await request('/api/documents?id='+encodeURIComponent(doc.id));
  if(disposed||!canApply())return;
  const next=reuseOperations(editor().snapshot(),data.state);onApply(next);
  source={number:data.document.str||doc.str,version:data.version,id:doc.id};reviewed.checked=false;label.style.display='block';
  status.textContent='Base: '+source.number+' · versão '+source.version+'. Confira as instruções e fotos antes de salvar.';
 }
 button.onclick=()=>{
  if(!canApply())return;
  dialog=document.createElement('dialog');const heading=document.createElement('h2');heading.textContent='Escolher operação como base';
  const search=document.createElement('input');search.type='search';search.placeholder='Número, peça ou defeito';search.setAttribute('aria-label','Buscar operação semelhante');
  const select=document.createElement('select');select.size=7;select.style.cssText='width:100%;margin-top:12px';select.setAttribute('aria-label','Documento de origem');
  const warning=document.createElement('p');warning.textContent='As instruções e fotos atuais serão substituídas. O número da nova solicitação será mantido. Assinaturas, treinamentos e aprovações não são copiados. Na passagem de STR para IT, cada foto ocupa uma instrução; confira a organização.';
  const error=document.createElement('p');error.setAttribute('role','alert');
  const cancel=document.createElement('button');cancel.textContent='Cancelar';cancel.onclick=()=>dialog.close();
  const use=document.createElement('button');use.textContent='Usar como base e revisar';use.className='library-primary';
  const choices=documents.filter(d=>!d.deleted_at&&!(d.document_type===record.type&&d.str===record.number));
  const render=()=>{select.replaceChildren();const q=search.value.toLocaleLowerCase('pt-BR');for(const doc of choices.filter(d=>[d.str,d.product,d.defect].join(' ').toLocaleLowerCase('pt-BR').includes(q))){const option=document.createElement('option');option.value=doc.id;option.textContent=[doc.str,doc.product].filter(Boolean).join(' · ');select.append(option);}};
  search.oninput=render;render();
  use.onclick=async()=>{const doc=choices.find(d=>d.id===select.value);if(!doc){error.textContent='Selecione um documento.';return;}use.disabled=true;button.disabled=true;try{await apply(doc);dialog.close();}catch(e){error.textContent=e.message;}finally{use.disabled=false;button.disabled=false;}};
  dialog.append(heading,search,select,warning,error,cancel,use);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
 };
 return {
  async fromIT(){
   if(record.type!=='STR'||!record.sourceNumber)return;
   const matches=documents.filter(d=>!d.deleted_at&&d.document_type==='IT'&&d.str===record.sourceNumber);
   if(matches.length>1){status.textContent='Há ITs duplicadas para a origem. Confira a biblioteca antes de reaproveitar.';return;}
   if(matches.length===1){button.disabled=true;try{await apply(matches[0]);}catch(e){status.textContent='IT não reaproveitada: '+e.message;}finally{button.disabled=false;}}
  },
  note(value){return reuseNote(value,source,reviewed.checked);},
  dispose(){disposed=true;panel.remove();label.remove();dialog?.close();}
 };
}

