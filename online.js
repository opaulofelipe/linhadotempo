import {firebaseConfig} from './firebase-config.js';
import {slots} from './motor.js';

export const configurado = ['apiKey','databaseURL','projectId','appId'].every(k => firebaseConfig[k]?.trim());
const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function novoCodigo(){
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), n => letras[n%32]).join('');
}

let conexao;
async function carregar(){
  const base = 'https://www.gstatic.com/firebasejs/12.7.0/firebase-';
  const [{initializeApp}, A, D] = await Promise.all(['app','auth','database'].map(m => import(base+m+'.js')));
  const app = initializeApp(firebaseConfig, 'quando');
  const auth = A.getAuth(app);
  await auth.authStateReady();
  const user = auth.currentUser || (await A.signInAnonymously(auth)).user;
  const db = D.getDatabase(app);
  return {D,db,uid:user.uid};
}

export async function conectar(codigo, nome, versao, restaurar=false) {
  if (!configurado) throw Error('Configure o Firebase em firebase-config.js para jogar online.');
  conexao ??= carregar().catch(e => { conexao=null; throw e; });
  const {D,db,uid} = await conexao;
  const criar = !codigo;
  if(criar) codigo = novoCodigo();
  const ref = caminho => D.ref(db, 'quando/'+codigo+(caminho?'/'+caminho:''));
  const mesa = ref('table');
  const ler = async () => (await D.get(mesa)).val();
  let eu;
  if(criar) {
    eu='a';
    await D.set(mesa, {version:versao, players:{a:{uid, name:nome}},game:{stage:'lobby'}});
  } else {
    // A regra de cada vaga impede que dois participantes a ocupem ao mesmo tempo.
    for(let i=0;i<slots.length;i++){
      const t=await ler();
      if(!t) throw Error('Sala não encontrada. Confira o código.');
      if(t.version!==versao) throw Error('As perguntas mudaram. Atualize a página e crie uma nova sala.');
      eu=slots.find(s=>t.players[s]?.uid===uid);
      if(eu) break;
      if(restaurar) throw Error('Você já saiu desta sala.');
      if(t.game.stage!=='lobby') throw Error('A partida já começou.');
      if(Object.values(t.players).some(p=>p.name.toLowerCase()===nome.toLowerCase())) throw Error('Já existe alguém com esse nome na sala.');
      eu=slots.find(s=>!t.players[s]);
      if(!eu) throw Error('Sala cheia. O limite é de seis pessoas.');
      try {
        await D.set(ref('table/players/'+eu),{uid, name:nome});
        break;
      } catch(e) {
        if(!(await ler())?.players?.[eu]) throw e;
        eu=null;
      }
    }
    if(!eu) throw Error('Não foi possível reservar a vaga. Tente novamente.');
  }
  return {
    codigo, eu,
    observar(fn, rede, erro){
      const stop1=D.onValue(mesa, snap=>fn(snap.val()), erro);
      const stop2=D.onValue(D.ref(db,'.info/connected'),snap=>rede(snap.val()));
      return ()=>{stop1();stop2();};
    },
    confirmar(key,n){
      return D.update(ref(),{['slips/'+key+'/'+eu]:n,['table/players/'+eu+'/ready']:key});
    },
    async palpites(key){return (await D.get(ref('slips/'+key))).val();},
    mudar(game, limpar=false){
      return D.update(ref(),limpar?{'table/game':game, slips:null}:{'table/game':game});
    },
    remover(id){return D.remove(ref('table/players/'+id));},
    sair(){return D.remove(eu==='a'?ref():ref('table/players/'+eu));}
  };
}
