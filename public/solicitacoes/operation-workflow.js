export const workflowStages=['Número solicitado','Documento em elaboração','Documento salvo','Aguardando parametrização','Em inspeção','Encerrado'];
import {fullName} from './audit.js';
export function linkedDocuments(record,documents=[]){return documents.filter(d=>!d.deleted_at&&d.document_type===record.type&&String(d.str).trim().toUpperCase()===String(record.number).trim().toUpperCase());}
export function operationStatus(record,documents=[]){
 if(record.control?.stage==='Encerrado')return 'Encerrado';
 if(record.control?.stage==='Em operação')return 'Em inspeção';
 if((record.documentWorkflow?.readyAt&&linkedDocuments(record,documents).length===1)||record.control?.parameterizationSentAt)return 'Aguardando parametrização';
 if(linkedDocuments(record,documents).length)return 'Documento salvo';
 if(record.documentWorkflow?.startedAt)return 'Documento em elaboração';
 return 'Número solicitado';
}
export function changeDocumentWorkflow(record,action,name,at=new Date().toISOString()){
 if(!record||record.deletedAt)throw Error('Selecione um registro ativo.');
 const actor=fullName(name),workflow={...record.documentWorkflow};
 if(action==='document-start'){if(workflow.startedAt)return record;workflow.startedAt=at;}
 else if(action==='document-ready'){if(workflow.readyAt)return record;workflow.readyAt=at;}
 else throw Error('Etapa inválida.');
 return {...record,documentWorkflow:workflow,updatedAt:at,history:[...record.history,{kind:action==='document-start'?'Elaboração do documento iniciada':'Documento encaminhado para parametrização',actor,identity:'self-reported',reason:action==='document-start'?'Editor iniciado pelo responsável.':'Disponibilidade do documento confirmada; não representa envio de e-mail ou entrada em operação.',at}]};
}
export function askWorkflowActor(title){return new Promise(resolve=>{
 const dialog=document.createElement('dialog'),form=document.createElement('form');form.method='dialog';
 const heading=document.createElement('h2');heading.textContent=title;
 const label=document.createElement('label');label.textContent='Seu nome e sobrenome';
 const input=document.createElement('input');input.required=true;input.maxLength=200;input.autocomplete='name';label.append(input);
 const error=document.createElement('p');error.setAttribute('role','alert');
 const actions=document.createElement('div');actions.className='actions';
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancelar';cancel.onclick=()=>dialog.close();
 const confirm=document.createElement('button');confirm.textContent='Confirmar';confirm.className='primary';actions.append(cancel,confirm);
 form.append(heading,label,error,actions);dialog.append(form);document.body.append(dialog);
 let actor=null;form.onsubmit=e=>{e.preventDefault();try{actor=fullName(input.value);dialog.close();}catch(e){error.textContent=e.message;}};
 dialog.addEventListener('close',()=>{dialog.remove();resolve(actor);});dialog.showModal();
 });}

