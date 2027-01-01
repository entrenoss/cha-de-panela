'use strict';

const SUPABASE_URL='https://jzqhjoudeetjrhlhiaho.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_LHfM8AdX_u2PzdQPk7CZyQ_e8fEkcpl';
const headersPublicos=extras=>({apikey:SUPABASE_PUBLISHABLE_KEY,...extras});
const formatarMoeda=valor=>Number(valor).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

document.getElementById('calendar-button').addEventListener('click',()=>{const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Stefany e Pedro//Cha de Panela//PT','BEGIN:VEVENT','UID:cha-de-panela-stefany-pedro-20270206','DTSTAMP:20260821T120000Z','DTSTART:20270206T190000Z','DTEND:20270206T230000Z','SUMMARY:Chá de casa nova de Stefany e Pedro','LOCATION:Salão de festas - Condomínio Clube Vista do Balneário\\, R. da Tangerina\\, 134 - Balneário de Carapebus\\, Serra - ES\\, 29164-852','DESCRIPTION:Vamos celebrar juntos','END:VEVENT','END:VCALENDAR'].join('\r\n');const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));link.download='cha-de-casa-nova-stefany-e-pedro.ics';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),500)});

// Sem suporte ou com movimento reduzido, nada é escondido e o conteúdo aparece direto.
const animar='IntersectionObserver'in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
const observador=animar&&new IntersectionObserver(entradas=>entradas.forEach(({isIntersecting,target})=>{if(isIntersecting){target.classList.remove('oculto');observador.unobserve(target)}}),{threshold:.1});
function revelar(itens){if(animar)for(const item of itens){item.classList.add('oculto','revelar');observador.observe(item)}}
revelar(document.querySelectorAll('section>:not(#container-presentes),footer img,footer p'));

let presentes=[];
try{presentes=JSON.parse(localStorage.getItem('listaPresentesCha'))||[]}catch{presentes=[]}
async function carregarPresentes(){const area=document.getElementById('container-presentes');area.innerHTML='<p>Só um instante, estamos abrindo a lista.</p>';try{const resposta=await fetch(SUPABASE_URL+'/rest/v1/gifts?select=id,name,total_value,card_link,image_url,sort_order&active=eq.true&order=sort_order.asc,id.asc',{headers:headersPublicos()});if(!resposta.ok)throw new Error();presentes=(await resposta.json()).map(p=>({id:Number(p.id),nome:p.name,valorTotal:Number(p.total_value),link:p.card_link||'',imagem:p.image_url||''}));localStorage.setItem('listaPresentesCha',JSON.stringify(presentes))}catch{console.warn('Lista global indisponível; usando o cache local.')}renderizarPresentes()}
function renderizarPresentes(){
  const area=document.getElementById('container-presentes');
  if(!presentes.length){area.innerHTML='<p>A lista estará disponível em breve.</p>';return}
  area.innerHTML='';
  presentes.forEach(presente=>{
    const card=document.createElement('article');
    if(presente.imagem){const foto=new Image();foto.loading='lazy';foto.alt='';foto.src=presente.imagem;card.append(foto)}
    const nome=document.createElement('h3');nome.textContent=presente.nome;
    const preco=document.createElement('p');preco.textContent=formatarMoeda(presente.valorTotal);
    card.append(nome,preco);
    if(/^https?:\/\//i.test(presente.link)){
      const comprar=document.createElement('a');
      comprar.className='botao';comprar.href=presente.link;comprar.target='_blank';comprar.rel='noopener';
      comprar.textContent='Comprar';comprar.setAttribute('aria-label','Comprar: '+presente.nome+' (abre a loja)');
      card.append(comprar);
    }
    area.appendChild(card);
  });
  revelar(area.children);
}

const menu=document.getElementById('menu');
// 32px é o meio do botão, que fica parado no topo da tela
const corDoMenu=()=>menu.parentElement.classList.toggle('no-verde',[...document.querySelectorAll('.faixa')].some(faixa=>{const {top,bottom}=faixa.getBoundingClientRect();return top<=32&&bottom>32}));
addEventListener('scroll',corDoMenu,{passive:true});
addEventListener('resize',corDoMenu);
corDoMenu();
document.addEventListener('click',evento=>{if(evento.target.closest('#menu a')||!evento.target.closest('#menu'))menu.open=false});
document.addEventListener('keydown',evento=>{if(evento.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}});

async function chamarRpc(nome,corpo){const resposta=await fetch(`${SUPABASE_URL}/rest/v1/rpc/${nome}`,{method:'POST',headers:headersPublicos({'Content-Type':'application/json'}),body:JSON.stringify(corpo)});const dados=await resposta.json().catch(()=>null);if(!resposta.ok){const erro=new Error(dados?.message||'Não foi possível enviar agora.');erro.status=resposta.status;throw erro}return dados}
function definirStatus(texto,tipo=''){const area=document.getElementById('shower-rsvp-status');area.textContent=texto;area.className=tipo}
const showerRsvpName=document.getElementById('shower-rsvp-name');
const showerRsvpGuestId=document.getElementById('shower-rsvp-guest-id');
const showerGuestSuggestions=document.getElementById('shower-guest-suggestions');
const showerGuestLimit=document.getElementById('shower-rsvp-guest-limit');
const showerGuestCountField=document.getElementById('shower-guest-count-field');
const showerGuestCount=document.getElementById('shower-guest-count');
let buscaConvidadoChaTimer=0,buscaConvidadoChaAtual=0,limiteConvidadosCha=1;
function atualizarQuantidadeCha(){const vaiAoCha=document.querySelector('input[name="attendance"]:checked')?.value==='sim';const mostrar=vaiAoCha&&limiteConvidadosCha>1;if(mostrar&&showerGuestCountField.hidden)showerGuestCount.value='2';showerGuestCountField.hidden=!mostrar;showerGuestCount.max=String(limiteConvidadosCha);if(!mostrar)showerGuestCount.value='1'}
function esconderSugestoesCha(){showerGuestSuggestions.hidden=true;showerRsvpName.setAttribute('aria-expanded','false')}
function selecionarConvidadoCha(convidado){showerRsvpName.value=convidado.guest_name;showerRsvpGuestId.value=convidado.guest_id;limiteConvidadosCha=Math.max(1,Number(convidado.max_guests)||1);showerGuestLimit.textContent=limiteConvidadosCha>1?`Nome selecionado. Este convite permite até ${limiteConvidadosCha} pessoas.`:'Nome selecionado.';atualizarQuantidadeCha();esconderSugestoesCha();definirStatus('')}
function mostrarSugestoesCha(convidados){showerGuestSuggestions.innerHTML='';if(!convidados.length){showerGuestSuggestions.innerHTML='<span>Nenhum nome encontrado. Confira como está no convite do chá.</span>'}else convidados.forEach(convidado=>{const botao=document.createElement('button');botao.type='button';botao.setAttribute('role','option');botao.textContent=convidado.guest_name;botao.addEventListener('click',()=>selecionarConvidadoCha(convidado));showerGuestSuggestions.appendChild(botao)});showerGuestSuggestions.hidden=false;showerRsvpName.setAttribute('aria-expanded','true')}
showerRsvpName.addEventListener('input',()=>{showerRsvpGuestId.value='';limiteConvidadosCha=1;atualizarQuantidadeCha();const termo=showerRsvpName.value.trim();clearTimeout(buscaConvidadoChaTimer);if(termo.length<3){esconderSugestoesCha();showerGuestLimit.textContent='Digite pelo menos 3 letras e selecione seu nome.';return}showerGuestLimit.textContent='Buscando seu convite do chá...';const numero=++buscaConvidadoChaAtual;buscaConvidadoChaTimer=setTimeout(async()=>{try{const dados=await chamarRpc('search_shower_guests',{search_term:termo});if(numero===buscaConvidadoChaAtual){mostrarSugestoesCha(Array.isArray(dados)?dados:[]);showerGuestLimit.textContent='Selecione seu nome na lista abaixo.'}}catch{if(numero===buscaConvidadoChaAtual){esconderSugestoesCha();showerGuestLimit.textContent='Não foi possível consultar a lista agora. Tente novamente.'}}},280)});
document.querySelectorAll('input[name="attendance"]').forEach(campo=>campo.addEventListener('change',atualizarQuantidadeCha));
document.addEventListener('click',evento=>{if(!evento.target.closest('.guest-name-field'))esconderSugestoesCha()});
document.getElementById('shower-rsvp-form').addEventListener('submit',async function(evento){evento.preventDefault();if(this.website.value)return;if(!showerRsvpGuestId.value){definirStatus('Digite seu nome e selecione uma opção da lista.','error');showerRsvpName.focus();return}const botao=this.querySelector('button[type=submit]');const dados=new FormData(this);const vaiAoCha=dados.get('attendance')==='sim';const quantidade=vaiAoCha?Math.min(limiteConvidadosCha,Math.max(1,Number(dados.get('guest_count'))||1)):1;botao.disabled=true;definirStatus('Enviando...');try{await chamarRpc('submit_shower_rsvp',{p_guest_id:showerRsvpGuestId.value,p_attending:vaiAoCha,p_guest_count:quantidade});definirStatus('Presença no chá registrada! Você pode enviar novamente para atualizar.','success');this.reset();showerRsvpGuestId.value='';limiteConvidadosCha=1;atualizarQuantidadeCha();showerGuestLimit.textContent='Digite pelo menos 3 letras e selecione seu nome.';}catch(erro){definirStatus(erro.message,'error')}finally{botao.disabled=false}});

carregarPresentes();
