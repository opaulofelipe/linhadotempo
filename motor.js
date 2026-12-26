// Anos anteriores a Cristo são negativos internamente. A cronologia não tem ano zero.
export const MAX = 999999999;
export const slots = ['a','b','c','d','e','f'];
export const anoValido = n => Number.isInteger(n) && n > 0 && n <= MAX;
export const data = n => Math.abs(n) + (n < 0 ? ' a.C.' : ' d.C.');
const eixo = n => n < 0 ? n + 1 : n;
export const distancia = (a,b) => Math.abs(eixo(a) - eixo(b));

export function banco(lista) {
  if (!Array.isArray(lista) || !lista.length) throw Error('Inclua ao menos um evento em eventos.json.');
  return lista.map((x,i) => {
    if (typeof x?.evento !== 'string' || !x.evento.trim() || !anoValido(x.ano)
        || ['ac','aproximado'].some(k => x[k] !== undefined && typeof x[k] !== 'boolean')
        || ['categoria','nota'].some(k => x[k] !== undefined && typeof x[k] !== 'string')) {
      throw Error('Confira o item ' + (i+1) + ' de eventos.json. Verifique o evento, o ano e os campos opcionais.');
    }
    return {...x, ano: x.ac ? -x.ano : x.ano};
  });
}

export function partida(total) {
  const ids = Array.from({length:total}, (_,i) => i);
  for(let i=total-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [ids[i],ids[j]] = [ids[j],ids[i]];
  }
  return {stage:'play', key:chave(), order:ids.join(','), index:0};
}
export function chave() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), n => n.toString(16).padStart(2,'0')).join('');
}
export function proxima(game) {
  const {order,index,scores} = game;
  return index+1 < order.split(',').length
    ? {stage:'play', order, index:index+1, scores, key:chave()}
    : {stage:'end', scores};
}
export function resultado(game, palpites, alvo, individual=false) {
  const entries = Object.entries(palpites);
  if (!entries.length || entries.some(([,n]) => !anoValido(Math.abs(n)))) throw Error('Confira os palpites da rodada.');
  const menor = individual ? 0 : Math.min(...entries.map(([,n]) => distancia(n,alvo)));
  const melhores = entries.filter(([,n]) => distancia(n,alvo) === menor);
  const pontos = Object.fromEntries(melhores.map(([id]) => [id, !individual && melhores.length === 1 ? 2 : 1]));
  const scores = Object.fromEntries(entries.map(([id]) => [id,(game.scores?.[id] || 0) + (pontos[id] || 0)]));
  return {...game, stage:'result', scores, palpites, pontos};
}
