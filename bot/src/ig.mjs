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
    this.ver = opts.version ? opts.version.replace(/^\/?/, '') : 'v21.0';
    this.pageId = opts.pageId || null;
    if (this.fb && !this.user) throw new Error('token de usuário do sistema precisa de IG_USER_ID no .env');
  }

  async call(method, path, params = {}, token = this.token) {
    const url = new URL(this.base + path);
    const body = new URLSearchParams({ ...params, access_token: token });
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
  // ---------- Stories e Reels (publicação oficial) ----------
  // Vídeo: envio "resumable" direto do arquivo (não precisa de link público).
  // Imagem: só com link público (imageUrl). O insta.mjs já transforma imagem em vídeo curto pra evitar isso.
  async publicar({ tipo, buf, legenda, imageUrl, log = () => {}, espera = ms => new Promise(r => setTimeout(r, ms)) }) {
    const media_type = tipo === 'story' ? 'STORIES' : 'REELS';
    let c;
    if (imageUrl) c = await this.call('POST', `/${this.user}/media`, { image_url: imageUrl, ...(tipo === 'story' ? { media_type } : {}), ...(legenda && tipo !== 'story' ? { caption: legenda } : {}) });
    else {
      c = await this.call('POST', `/${this.user}/media`, { media_type, upload_type: 'resumable', ...(legenda && tipo !== 'story' ? { caption: legenda } : {}), ...(tipo === 'reel' ? { share_to_feed: 'true' } : {}) });
      const uri = c.uri || `https://rupload.facebook.com/ig-api-upload/${this.ver}/${c.id}`;
      const res = await fetch(uri, { method: 'POST', headers: { Authorization: `OAuth ${this.token}`, offset: '0', file_size: String(buf.length) }, body: buf });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || j.error || j.success === false) throw new Error(`envio do arquivo: ${j.error?.message || j.debug_info?.message || res.status}`);
      log(`arquivo enviado (${(buf.length / 1e6).toFixed(1)} MB), esperando a Meta processar…`);
    }
    for (let i = 0; i < 60; i++) { // até ~10 min processando
      const st = await this.call('GET', `/${c.id}`, { fields: 'status_code,status' });
      if (st.status_code === 'FINISHED') break;
      if (st.status_code === 'ERROR' || st.status_code === 'EXPIRED') throw new Error(`a Meta recusou o arquivo: ${st.status || st.status_code}`);
      if (i === 59) throw new Error('a Meta demorou demais para processar');
      await espera(10000);
    }
    const pub = await this.call('POST', `/${this.user}/media_publish`, { creation_id: c.id });
    let permalink = null; try { permalink = (await this.call('GET', `/${pub.id}`, { fields: 'permalink' })).permalink; } catch {}
    return { mediaId: pub.id, permalink };
  }
  limitePublicacao() { return this.call('GET', `/${this.user}/content_publishing_limit`, { fields: 'quota_usage,config' }); }

  // ---------- Mensagens diretas (DMs) ----------
  // Token "IG..." usa /me; token "EAA..." usa a Página do Facebook ligada ao Instagram (com o token da Página).
  async pagina() {
    if (this._pg) return this._pg;
    if (!this.fb) return (this._pg = { id: 'me', token: this.token });
    if (!this.pageId) return (this._pg = { id: this.user, nome: 'conta do Instagram (direto)', token: this.token }); // a Meta já aceita DMs direto pela conta IG
    const r = await this.call('GET', '/me/accounts', { fields: 'id,name,access_token,instagram_business_account', limit: 50 });
    const ps = r.data || [];
    const p = ps.find(x => this.pageId ? x.id === this.pageId : x.instagram_business_account?.id === this.user);
    if (!p) throw new Error('não achei a Página do Facebook ligada ao Instagram (veja FB_PAGE_ID e a permissão pages_show_list)');
    return (this._pg = { id: p.id, nome: p.name, token: p.access_token || this.token });
  }
  async conversas(limit = 20) {
    const pg = await this.pagina();
    return this.call('GET', `/${pg.id}/conversations`, { platform: 'instagram', fields: 'id,updated_time,messages.limit(10){id,created_time,from,message}', limit }, pg.token);
  }
  async enviarDM(igsid, texto) {
    const pg = await this.pagina();
    return this.call('POST', `/${pg.id}/messages`, { recipient: JSON.stringify({ id: igsid }), message: JSON.stringify({ text: texto }) }, pg.token);
  }
  /** quais permissões o token tem (não mostra o token) */
  async permissoes() {
    try { const r = await this.call('GET', '/debug_token', { input_token: this.token }); return r.data?.scopes || []; }
    catch { try { return ((await this.call('GET', '/me/permissions')).data || []).filter(x => x.status === 'granted').map(x => x.permission); } catch { return null; } }
  }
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
  async publicar({ tipo, buf, legenda }) { this.sent.push({ publicar: tipo, bytes: buf?.length, legenda }); return { mediaId: 'm' + Date.now(), permalink: 'https://instagram.com/p/teste' }; }
  async conversas() { return { data: this.data().dms || [] }; }
  async enviarDM(id, texto) { this.sent.push({ dm: id, texto }); return { message_id: 'x' }; }
}
