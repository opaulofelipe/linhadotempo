import {slots, anoValido, banco, data, distancia, partida, proxima, resultado} from './motor.js';
import {configurado, conectar} from './online.js';

const $ = q=>document.querySelector(q);
const app = $('#app'), modal = $('#modal');
const esc = s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
  arrow:'M4 12h16m-7-7 7 7-7 7',
  people:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M17 4a4 4 0 0 1 0 7.5M18 15a5 5 0 0 1 4 5v1',
  copy:'M10 9h10v12H10zM14 6V3H4v12h3',
  check:'m4 12 5 5L20 6',
  plus:'M5 12h14M12 5v14'
};
const icon = id=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
const btn = (action,title,cls='',attrs='')=>`<button type="button" data-do="${action}" class="btn ${cls}" ${attrs}>${title}</button>`;
const ruler = (n=50)=>`<div class="ruler" aria-hidden="true" style="--progress:${n}%"><i></i></div>`;
const ids = ()=>slots.filter(id=>mesa.players[id]);
const individual = ()=>!online && ids().length===1;
const host = ()=>!online || online.eu==='a';
const evento = g=>eventos[Number(g.order.split(',')[g.index])];
const name = id=>esc(mesa.players[id].name);
const pendentes = ()=>ids().filter(s=>mesa.players[s].ready!==mesa.game.key);
const salaSalva = 'quando:sala:'+location.pathname;
let mesa, online, eventos, versao, cancelar, ocupado=false, conectado=false, ac=false;
let tela='', modo='inicio', localPalpites={}, revelados, buscando, aviso, passar=false, acaoDialogo;
let nome=localStorage.getItem('quando:nome') || '';
const convite=new URLSearchParams(location.search).get('sala')?.trim().toUpperCase();
const valido = c=>/^[A-Z2-9]{6}$/.test(c);

function avisar(texto){
  clearTimeout(aviso);
  $('#msg').textContent=texto;
  $('#msg').hidden=false;
  aviso=setTimeout(()=>$('#msg').hidden=true,4800);
}
function falha(e){
  const mensagem=String(e?.message||e);
  if(/auth\/admin-restricted-operation|operation-not-allowed/.test(mensagem)) return 'Ative o login anônimo no Firebase Authentication.';
  if(/permission.denied|permission-denied/i.test(mensagem)) return 'Ação recusada. Confira as regras do Realtime Database e o estado da sala.';
  if(/auth\/|firebase|fetch|network/i.test(mensagem)) return 'Falha na conexão. Confira a internet e a configuração do Firebase.';
  return mensagem;
}
function dialogo(titulo,html,acao,rotulo){
  acaoDialogo=acao;
  modal.innerHTML=`<h2 id="modal-title">${titulo}</h2>${html}`+(acao?
    `<div class="dialog-actions">${btn('action',rotulo)}${btn('close','Cancelar','alt')}</div>`:btn('close','Entendi'));
  modal.showModal();
}
function ajuda(){
  dialogo('Como jogar',`
   <p>Jogue offline com 1 a 6 pessoas no mesmo aparelho ou online com 2 a 6 pessoas pelo código da sala.</p>
   <p>Digite o ano, escolha <b>a.C.</b> (antes de Cristo) ou <b>d.C.</b> (depois de Cristo) e confirme. Seu palpite fica travado. Não existe ano zero.</p>
   <p><b>Sozinho</b>, você vê a resposta assim que confirma. O placar conta quantas vezes você acertou o ano de referência.</p>
   <p><b>Em grupo</b>, os palpites aparecem juntos quando todos confirmam. Quem criou a partida revela a resposta e avança a rodada.</p>
   <p>Quem chegar mais perto ganha <b>2 pontos</b>. Se houver empate na menor distância, cada pessoa empatada recebe <b>1 ponto</b>. Isso também vale para acertos exatos.</p>
   <p>Cada evento aparece uma vez. Vence quem somar mais pontos.</p>`);
}
function home(m='inicio'){
  modo=m;
  tela='';
  $('#exit').hidden=true;
  $('#status').textContent=m==='local'?'1 a 6 jogadores':'Online • 2 a 6 jogadores';
  $('#foot').textContent=eventos.length+(eventos.length===1?' rodada':' rodadas');
  const local=m==='local', entrar=m==='entrar';
  const title=local?'No mesmo aparelho':entrar?'Entrar na sala':'Jogar online';
  app.innerHTML=`<section class="home">
    <div class="poster"><h1>Em que <em class="hot">ano?</em></h1><img src="./templo.svg" alt="">${ruler()}</div>
    <div class="panel">
      <h2>${title}</h2>
      <p class="sub">${local?'Digite seu nome para jogar sozinho ou adicione mais jogadores.':entrar?'Digite o código que você recebeu.':'Adivinhe o ano de cada acontecimento.'}</p>
      <form id="setup" class="stack">
        ${local?`<div id="names">${campo(1,nome)}</div><div class="row"><button type="button" class="text" data-do="add">+ Adicionar jogador</button><button type="button" class="text" hidden data-do="less">Remover</button></div>`:
        `<label>Seu nome<input name="nome" placeholder="Como quer ser chamado?" autocomplete="nickname" maxlength="24" value="${esc(nome)}" required></label>`}
        ${entrar?`<label>Código da sala<input id="code" maxlength="6" placeholder="6 caracteres" autocomplete="off" autocapitalize="characters" value="${valido(convite)?esc(convite):''}" required></label>`:''}
        <button class="btn" type="submit">${local?'Começar partida':entrar?'Entrar na sala':'Criar sala'} ${icon('arrow')}</button>
        ${m==='inicio'?btn('join','Entrar com código','alt'):btn('back','Voltar','alt')}
      </form>
      ${m==='inicio'?`<button data-do="local" class="text local">${icon('people')} Jogar offline · 1 a 6 jogadores</button>`:''}
    </div></section>`;
}
function campo(i,n=''){
  return `<input aria-label="Jogador ${i}" placeholder="Jogador ${i}" name="nome" value="${esc(n)}" autocomplete="off" maxlength="24" required>`;
}
function rede(ok){
  conectado=ok;
  $('#status').textContent=online?(ok?'Online • Sala '+online.codigo:'Reconectando…'):'No mesmo aparelho';
}
function desligar(msg){
  cancelar?.();
  cancelar=online=mesa=revelados=buscando=null;
  localPalpites={};
  passar=false;
  sessionStorage.removeItem(salaSalva);
  if(location.search) history.replaceState(null,'',location.pathname);
  modal.close();
  home();
  if(msg) avisar(msg);
}
async function entrar(codigo,restaurar=false){
  if(!configurado) {
    dialogo('Jogo online', '<p>Para conectar os aparelhos, preencha <b>firebase-config.js</b> e siga o guia do Firebase no README.</p><p>Você já pode jogar no mesmo aparelho.</p>',()=>home('local'),'Jogar no mesmo aparelho');
    return;
  }
  online=await conectar(codigo,nome,versao,restaurar);
  sessionStorage.setItem(salaSalva,online.codigo);
  cancelar=online.observar(t=>{
    if(!t?.players?.[online.eu]) return desligar(t?'Você saiu da sala.':'Sala encerrada.');
    try{
      mesa=t;
      render();
    }catch{desligar('Dados inválidos na sala. Crie uma nova partida.');}
  },rede,e=>desligar(falha(e)));
}
async function setup(form){
  const nomes=new FormData(form).getAll('nome').map(n=>n.trim());
  if(nomes.some(n=>!n)) throw Error('Preencha todos os nomes.');
  if(new Set(nomes.map(n=>n.toLowerCase())).size!==nomes.length) throw Error('Use nomes diferentes para cada jogador.');
  nome=nomes[0];
  localStorage.setItem('quando:nome',nome);
  if(modo==='local'){
    const players=Object.fromEntries(nomes.map((n,i)=>[slots[i],{name:n}]));
    mesa={players,game:partida(eventos.length)};
    rede(false);
    render();
  } else {
    const codigo=$('#code')?.value.trim().toUpperCase();
    if(modo==='entrar' && !valido(codigo)) throw Error('Digite o código de seis caracteres.');
    await entrar(codigo);
  }
}

function placar(g,palpites){
  const lobby=g.stage==='lobby', fim=g.stage==='end', jogando=g.stage==='play';
  const pessoas=ids();
  if(fim || g.stage==='result') pessoas.sort((a,b)=>g.scores[b]-g.scores[a]);
  const count=jogando ? pessoas.length-pendentes().length : pessoas.length;
  const solo=individual();
  const titulo=solo?(palpites?'Seu palpite':'Placar'):lobby?'Jogadores':fim?'Classificação':palpites?'Palpites':'Placar';
  const hint=solo?'Acertos':lobby?pessoas.length+' / 6':jogando&&!palpites?count+' de '+pessoas.length+' prontos':'Total';
  return `<div class="row"><h3>${titulo}</h3><small>${hint}</small></div>`+pessoas.map((id,i)=>{
    const p=mesa.players[id], pts=g.scores?.[id]||0, bonus=g.pontos?.[id], pronto=p.ready===g.key;
    let info='';
    if(lobby) info=id==='a'?'Anfitrião':'Na sala';
    if(jogando&&!solo) info=pronto?'✓ Confirmado':'Pensando…';
    if(palpites) info=`<strong class="date">${data(palpites[id])}</strong>`;
    if(g.stage==='result'){
      const d=distancia(evento(g).ano,palpites[id]);
      info+='<span class="difference">'+(d?d+(d===1?' ano':' anos')+' de diferença':evento(g).aproximado?'Na referência':'Acertou!')+'</span>';
    }
    if(fim&&!solo) info=pts===g.scores[pessoas[0]]?'1º lugar':'';
    const unidade=solo?'':pts===1?' pt':' pts';
    return `<div class="row player"><div class="user">
      <span class="avatar ${id}">${esc(Array.from(p.name)[0].toUpperCase())}</span>
      <div class="who">${name(id)}${online?.eu===id?' (você)':''}
      ${info?`<small class="${bonus||jogando&&pronto&&!palpites?'ok':''}">${info}</small>`:''}</div></div>
      ${lobby?(host() && id!=='a'?`<button class="remove" data-do="kick" data-id="${id}" aria-label="Remover ${name(id)}">×</button>`:''):
        `<div class="pts">${bonus?`<span class="add">+${esc(bonus)}</span>`:''}${esc(pts)}${unidade}</div>`}</div>`;
    }).join('');
}
function controle(action,title,disabled=false){
  return host()?`<div class="spacer">${btn(action,title+' '+icon('arrow'),'',disabled?'disabled':'')}</div>`:
    '<p class="wait">Aguardando o anfitrião…</p>';
}
function lobby(){
  return `<div class="tag">Sala de espera</div>
    <h1 class="heading spacer">Convide seus amigos</h1>
    <button data-do="copy" class="code" aria-label="Copiar código da sala">${online.codigo} ${icon('copy')}</button>
    ${btn('link','Copiar link da sala','alt')}
    ${controle('start','Começar partida',ids().length<2)}
    ${host()&&ids().length<2?'<p class="wait">Falta mais uma pessoa para começar.</p>':''}`;
}
function final(g){
  if(individual()){
    const acertos=g.scores[slots[0]];
    return `<div class="tag">Fim de jogo</div><h1 class="question">Você acertou ${acertos} de ${eventos.length}.</h1>
      ${ruler(100)}
      ${controle('again','Jogar novamente')}`;
  }
  const max=Math.max(...ids().map(id=>g.scores[id]));
  const ganhadores=ids().filter(id=>g.scores[id]===max);
  const empate=ganhadores.length>1;
  return `<div class="tag">Fim de jogo</div><h1 class="question">${empate?'Empate!':name(ganhadores[0])+' venceu!'}</h1>
    ${ruler(100)}
    <p class="spacer">${empate?ganhadores.map(name).join(', ')+' • ':''}<b>${max} ponto${max===1?'':'s'}${empate?' para cada um':''}</b></p>
    ${controle('again','Jogar novamente')}`;
}
function rodada(g,palpites){
  const item=evento(g), total=g.order.split(',').length;
  const titulo=`<div class="line"><span class="tag">${esc(item.categoria || 'História')}</span><small>Rodada ${g.index+1} de ${total}</small></div>
    ${ruler((g.index+1)/total*100)}<h1 class="question">${esc(item.evento)}</h1>`;
  if(g.stage==='result'){
    return titulo+`<div class="label">${item.aproximado?'Ano de referência (aproximado)':'Resposta correta'}</div>
       <div class="answer">${data(item.ano)}</div>
       ${item.nota?`<p class="note">${esc(item.nota)}</p>`:''}
       ${controle('next',g.index+1===total?'Ver resultado final':'Próxima rodada')}`;
  }
  if(palpites) return titulo+'<p>Todos confirmaram seus palpites.</p>'+controle('reveal','Revelar resposta');
  const faltam=pendentes(), vez=online?.eu||faltam[0];
  if(!faltam.length) return titulo+'<p>Carregando os palpites…</p>'+btn('retry','Tentar novamente','alt spacer');
  if(!faltam.includes(vez)) return titulo+`<div class="ack">${icon('check')} Palpite confirmado</div><p class="wait">Aguardando os outros jogadores…</p>`;
  if(passar) return `<div class="tag">Rodada ${g.index+1} de ${total}</div>
    <h1 class="question">Passe o aparelho para ${name(vez)}.</h1>
    ${btn('ready','Estou pronto '+icon('arrow'))}`;
  return titulo+`<form id="guess" autocomplete="off">
     <label for="year">${online?'Seu palpite':name(vez)+', qual é o seu palpite?'}</label>
     <div class="entry">
       <input id="year" inputmode="numeric" pattern="[0-9]{1,9}" maxlength="9" placeholder="Ano" required aria-describedby="era-label">
       <div class="era" id="era-label" role="group" aria-label="Era do palpite">
         <button type="button" data-do="bc" aria-pressed="false" title="Antes de Cristo">a.C.</button>
         <button type="button" data-do="ad" class="active" aria-pressed="true" title="Depois de Cristo">d.C.</button>
       </div>
     </div>
     <button class="btn" type="submit">Confirmar palpite ${icon('check')}</button>
   </form>`;
}

async function buscar(key){
  if(buscando===key) return;
  buscando=key;
  try{
    const lista=await online.palpites(key);
    if(mesa?.game.key!==key || mesa.game.stage!=='play') return;
    if(!lista || ids().some(id=>!anoValido(Math.abs(lista[id])))) throw Error('Não foi possível carregar todos os palpites. Tente novamente.');
    revelados={key,lista};
    render();
  }catch(e){ if(mesa?.game.key===key) avisar(falha(e)); }
  finally{if(buscando===key) buscando=null;}
}
function visiveis(){
  const g=mesa.game;
  if(g.stage==='result') return g.palpites;
  if(g.stage!=='play' || pendentes().length) return null;
  if(!online) return localPalpites;
  if(revelados?.key===g.key) return revelados.lista;
  return null;
}
function render(){
  const g=mesa.game;
  $('#exit').hidden=false;
  $('#foot').textContent=online&&host()?'Anfitrião':ids().length+(ids().length===1?' jogador':' jogadores');
  const palpites=visiveis();
  const pronto=g.stage==='play'&&!pendentes().length;
  // Evita perder o texto digitado ou fechar o teclado quando outra pessoa confirma.
  const atual=[g.stage,g.key,!!palpites,pronto,online?mesa.players[online.eu].ready:pendentes()[0],passar].join('/');
  if(atual!==tela || g.stage!=='play'){
    const html=g.stage==='lobby'?lobby():g.stage==='end'?final(g):rodada(g,palpites);
    app.innerHTML=`<div class="grid"><section class="panel">${html}</section>
        <div><section class="panel board" aria-live="polite" id="board"></section><div id="admin"></div></div></div>`;
    if(atual!==tela) window.scrollTo(0,0);
    ac=false;
    tela=atual;
  }
  $('#board').innerHTML=placar(g,palpites);
  const gestao=online&&host()&&g.stage==='play'?pendentes().filter(id=>id!=='a'):[];
  $('#admin').innerHTML=gestao.length?`<details><summary>Gerenciar jogadores</summary>${gestao.map(id=>`<button class="text" data-do="kick" data-id="${id}">Remover ${name(id)}</button>`).join('')}</details>`:'';
  if(pronto&&!palpites&&!ocupado) buscar(g.key);
}
async function mudar(g,limpar=false){
  if(!host()) return;
  if(online) return online.mudar(g,limpar);
  if(limpar) localPalpites={};
  mesa.game=g;
  render();
}
function confirmar(){
  const raw=$('#year').value;
  if(!/^\d{1,9}$/.test(raw)||!anoValido(Number(raw))) throw Error('Não existe ano zero. Digite um número inteiro positivo.');
  const n=Number(raw)*(ac?-1:1);
  const key=mesa.game.key;
  if(online) return online.confirmar(key,n);
  const id=pendentes()[0];
  if(individual()) return mudar(resultado(mesa.game,{[id]:n},evento(mesa.game).ano,true));
  localPalpites[id]=n;
  mesa.players[id].ready=key;
  passar=pendentes().length>0;
  render();
}
async function copiar(txt){
  try{ await navigator.clipboard.writeText(txt); avisar('Copiado!'); }
  catch{ dialogo('Copie para compartilhar','<p>'+esc(txt)+'</p>'); }
}
async function executar(fn){
  if(ocupado) return;
  $('#msg').hidden=true;
  ocupado=true;
  const form=app.querySelector('form');
  const submit=form?.querySelector('[type="submit"]');
  if(submit) submit.disabled=true;
  const demora=setTimeout(()=>avisar('Aguardando conexão…'),4000);
  try { await fn(); }
  catch(e){avisar(falha(e));}
  finally{
    clearTimeout(demora);
    if(submit) submit.disabled=false;
    ocupado=false;
    if(online && mesa?.game.stage==='play' && !pendentes().length && !visiveis()) buscar(mesa.game.key);
  }
}
function click(action,id){
  const g=mesa?.game;
  switch(action){
    case 'help':return ajuda();
    case 'close':return modal.close();
    case 'action':modal.close();return acaoDialogo?.();
    case 'join':case 'local':case 'back':
      nome=app.querySelector('[name=nome]')?.value.trim()||'';
      return home(action==='join'?'entrar':action==='local'?'local':'inicio');
    case 'add':case 'less':{
      const list=$('#names');
      if(action==='add'&&list.childElementCount<6) list.insertAdjacentHTML('beforeend',campo(list.childElementCount+1));
      if(action==='less'&&list.childElementCount>1) list.lastElementChild.remove();
      $('[data-do=less]').hidden=list.childElementCount===1;
      $('[data-do=add]').disabled=list.childElementCount===6;
      return;
    }
    case 'exit':return dialogo('Sair do jogo?',online&&host()?'<p>Ao sair, você encerra a sala para todos.</p>':'<p>Você deixará esta partida.</p>',async()=>{
      if(online) await online.sair();
      if(mesa) desligar();
    },'Sair');
    case 'kick':{
      const uid=mesa.players[id].uid;
      return dialogo('Remover jogador?',`<p>${name(id)} sairá da partida e perderá os pontos.</p>`,()=>{
        if(mesa?.players[id]?.uid===uid) return online.remover(id);
      },'Remover');
    }
    case 'copy':return copiar(online.codigo);
    case 'link':return copiar(location.origin+location.pathname+'?sala='+online.codigo);
    case 'start':if(ids().length>=2) return mudar(partida(eventos.length));return;
    case 'ready':passar=false;return render();
    case 'retry':return buscar(g.key);
    case 'bc':case 'ad':
      ac=action==='bc';
      for(const b of document.querySelectorAll('.era button')){
        const on=b.dataset.do===action;
        b.classList.toggle('active',on);
        b.setAttribute('aria-pressed',String(on));
      }
      return;
    case 'reveal':{
      const lista=visiveis();
      if(!lista||g.stage!=='play') return;
      const atuais=Object.fromEntries(ids().map(s=>[s,lista[s]]));
      return mudar(resultado(g,atuais,evento(g).ano));
    }
    case 'next':return mudar(proxima(g),true);
    case 'again':return mudar(online?{stage:'lobby'}:partida(eventos.length),true);
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-do]');
  if(b) executar(()=>click(b.dataset.do,b.dataset.id));
});
app.addEventListener('submit',e=>{
  e.preventDefault();
  executar(()=>e.target.id==='setup'?setup(e.target):confirmar());
});
app.addEventListener('input',e=>{
  if(e.target.id==='year') e.target.style.fontSize=e.target.value.length>6?'16px':'';
});
async function iniciar(){
  try{
    const r=await fetch('./eventos.json',{cache:'no-cache'});
    if(!r.ok) throw Error('Arquivo eventos.json não encontrado.');
    eventos=banco(await r.json());
    // Assinatura do conteúdo para evitar partidas com versões distintas das perguntas.
    const bytes=new TextEncoder().encode(JSON.stringify(eventos));
    versao=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  }catch(e){
    app.innerHTML='<div class="panel"><h2>Confira as perguntas</h2><p class="sub">'+esc(e instanceof SyntaxError?'Há um erro de sintaxe em eventos.json.':e.message)+'</p><p class="sub">Abra o jogo pelo GitHub Pages ou por localhost.</p></div>';
    return;
  }
  const salvo=sessionStorage.getItem(salaSalva);
  if(configurado&&valido(salvo)&&(!convite||convite===salvo)){
    try{await entrar(salvo,true);return;}
    catch(e){sessionStorage.removeItem(salaSalva);avisar(falha(e));}
  }
  home(valido(convite)?'entrar':'inicio');
}
iniciar();
