// Filtro do chat livre: bloqueia contato (link, telefone, rede social) e cobre palavrões, inclusive disfarçados (m3rd4, p o r r a, caaaralho).
const RAIZES = ['porra', 'caralh', 'merda', 'puta', 'puto', 'fdp', 'buceta', 'viad', 'corno', 'arrombad', 'vsf', 'vtnc', 'pqp', 'desgrac', 'otari', 'idiota', 'retardad', 'macac', 'piroca', 'punhet', 'estupr', 'nazist', 'hitler', 'bosta', 'vagabund', 'nudes'];
const EXATAS = ['cu', 'pau no', 'tnc', 'foder', 'fode', 'foda-se', 'crioulo'];
const CONTATO = /(https?:|www\.|\.com|\.br|wa\.me|whats|\bzap(zap)?\b|telegram|discord|insta(gram)?\b|tiktok|face(book)?\b|me chama|meu numero|\bsnap\b|\d(?:[\s().-]*\d){7,})/i;
const NUMEROS = /\b(zero|um|dois|tres|quatro|cinco|seis|meia|sete|oito|nove)\b/g;
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const semAcento = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const simples = t => semAcento(t).replace(/[013457@$!]/g, c => LEET[c]).replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
const R = RAIZES.map(simples), X = new Set(EXATAS.map(simples));
const feia = t => { const s = simples(t); return !!s && (X.has(s) || R.some(r => s.startsWith(r))); };

export function limparTexto(t) {
  t = String(t || '').normalize('NFC').replace(/[\u0000-\u001f​-‏<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 120); if (!t) return null;
  if (CONTATO.test(semAcento(t)) || (semAcento(t).match(NUMEROS) || []).length >= 7) return { bloqueado: 'Por segurança, não dá pra mandar link, telefone ou rede social no chat.' };
  // letras soltas com espaço ou ponto: "p o r r a"
  t = t.replace(/(?<![\p{L}\d])(?:[\p{L}\d@$][ ._*-]){2,}[\p{L}\d@$](?![\p{L}\d])/gu, m => (feia(m) ? '*'.repeat(m.length) : m));
  t = t.replace(/\bpau no\b/gi, '******').replace(/[\p{L}\d@$!*]+/gu, m => { const p = m.replace(/!+$/, ''); return feia(p) ? '*'.repeat(p.length) + m.slice(p.length) : m; });
  return { texto: t };
}
