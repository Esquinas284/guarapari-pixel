// Cliente da API oficial do Instagram. Aceita os dois tipos de token da Meta:
//  - "IG..."  (API com Login do Instagram)      -> graph.instagram.com, /me, renova a cada 60 dias
//  - "EAA..." (usuário do sistema, login unificado/empresas) -> graph.facebook.com, /{IG_USER_ID}, nunca expira
// Só endpoints oficiais: nada de scraping, nada de login automatizado.
export class IG {
  constructor(token, opts = {}) {
    this.token = token;
    this.fb = /^EAA/.test(token || '');
    const ver = opts.version ? '/' + opts.version.replace(/^\/?/, '') : '';
    this.base = (this.fb ? 'https://graph.facebook.com' : 'https://graph.instagram.com') + ver;
    this.user = this.fb ? opts.igUserId : 'me';
    if (this.fb && !this.user) throw new Error('token de usuário do sistema precisa de IG_USER_ID no .env');
  }

  async call(method, path, params = {}) {
    const url = new URL(this.base + path);
    const body = new URLSearchParams({ ...params, access_token: this.token });
    let res;
    if (method === 'GET') { for (const [k, v] of body) url.searchParams.set(k, v); res = await fetch(url); }
    else res = await fetch(url, { method, body });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.error) {
      const e = new Error(`IG ${method} ${path}: ${json.error?.message || res.status}`);
      e.code = json.error?.code; e.status = res.status; throw e;
    }
    return json;
  }

  me() { return this.call('GET', `/${this.user}`, { fields: 'id,username,followers_count,media_count' }); }
  recentMedia(limit = 8) { return this.call('GET', `/${this.user}/media`, { fields: 'id,caption,timestamp,media_product_type,permalink', limit }); }
  async comments(mediaId) {
    const out = []; let after = null;
    for (let page = 0; page < 20; page++) {
      const pede = lim => this.call('GET', `/${mediaId}/comments`, { fields: 'id,text,timestamp,username,from', limit: lim, ...(after ? { after } : {}) });
      // a Meta às vezes pede páginas menores ("reduce the amount of data"): tenta de novo com menos
      let r; try { r = await pede(50); } catch (e) { if (!/reduce the amount/i.test(e.message)) throw e; r = await pede(15); }
      out.push(...(r.data || []));
      after = r.paging?.cursors?.after; if (!r.paging?.next) break;
    }
    return out;
  }
  reply(commentId, message) { return this.call('POST', `/${commentId}/replies`, { message }); }
  hide(commentId) { return this.call('POST', `/${commentId}`, { hide: 'true' }); }
  /** renova o token de longa duração (válido por 60 dias); chamar a cada ~30 dias */
  async refresh() {
    if (this.fb) return {}; // token de usuário do sistema não expira
    const url = new URL('https://graph.instagram.com/refresh_access_token');
    url.searchParams.set('grant_type', 'ig_refresh_token'); url.searchParams.set('access_token', this.token);
    const r = await (await fetch(url)).json();
    if (r.access_token) this.token = r.access_token;
    return r;
  }
}

/** Simulação local: lê comentários de um arquivo e só imprime as respostas */
export class MockIG {
  constructor(file, fs) { this.file = file; this.fs = fs; this.sent = []; }
  data() { return JSON.parse(this.fs.readFileSync(this.file, 'utf8')); }
  async me() { return { username: 'guaraparipixel', followers_count: this.data().followers ?? 0 }; }
  async recentMedia() { return { data: this.data().media.map(m => ({ id: m.id, caption: m.caption, timestamp: m.timestamp })) }; }
  async comments(id) { return this.data().media.find(m => m.id === id)?.comments || []; }
  async reply(id, message) { this.sent.push({ id, message }); return { id: 'r' + id }; }
  async hide(id) { this.sent.push({ id, hide: true }); return { success: true }; }
  async refresh() { return {}; }
}
