import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(import.meta.dirname, '..');
const db = await mkdtemp(path.join(tmpdir(), 'gp57-db-'));
const artifacts = process.env.GP_QA_OUTPUT || await mkdtemp(path.join(tmpdir(), 'gp57-qa-'));
await mkdir(artifacts, { recursive: true });
const origin = 'http://127.0.0.1:15378';
const backend = 'http://127.0.0.1:15191';
const services = [
  spawn(process.execPath, ['server.js'], { cwd: path.join(root, 'site'), env: { ...process.env, PORT: '15378' }, stdio: 'ignore' }),
  spawn(process.execPath, ['multiplayer.mjs'], { cwd: path.join(root, 'api'), env: { ...process.env, PORT: '15191', DATA_DIR: db, ORIGINS: origin, CIDADE_FILE: path.join(root, 'site/data/cidade.json') }, stdio: 'ignore' })
];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let browser;
try {
  const deadline = Date.now() + 10000;
  while (true) {
    try { if ((await fetch(origin)).ok && (await fetch(backend + '/health')).ok) break; } catch {}
    if (Date.now() > deadline) throw new Error('Não foi possível iniciar os serviços de teste.');
    await sleep(100);
  }
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && !/ERR_|Failed to load resource/.test(message.text())) errors.push(message.text()); });
  await page.addInitScript(() => {
    localStorage.setItem('gp_jogou', '1');
    localStorage.setItem('gp_tut', JSON.stringify(['turno', 'casa', 'corrida', 'carro', 'surf', 'roleta']));
    localStorage.setItem('gp_mudo', 'true');
  });
  await page.goto(origin + '/?leve&hora=12&api=' + backend);
  await page.locator('#loading').waitFor({ state: 'detached' });
  await page.locator('#bJogar').tap({ force: true });
  await page.locator('.qvis summary').tap();
  await page.locator('#qNome').fill('Morador QA');
  await page.locator('#qVis').tap();
  await page.waitForFunction(() => GP.state().jogo.on);
  const closeSheet = async () => { if (await page.locator('#sheetClose').isVisible()) await page.locator('#sheetClose').tap(); };
  const closeActivity = () => page.locator('#mg .mgx').tap();
  const launch = async (id, options = {}) => {
    await page.evaluate(({ id, options }) => { window.activityResult = GP.state().jogo.ui.minigame(id, options); }, { id, options });
    await page.locator('#mg').waitFor();
  };
  const capture = name => page.screenshot({ path: path.join(artifacts, name + '.png') });
  const result = () => page.evaluate(() => window.activityResult);
  const canvas = page.locator('#mg canvas');
  await closeSheet();
  await launch('pescar');
  await page.locator('.mgGate').tap();
  await page.locator('.mgPause').tap();
  const paused = await page.evaluate(async () => {
    const clock = await import('./js/estabilidade55.js');
    return clock.gameNow();
  });
  await sleep(350);
  assert.equal(await page.evaluate(async () => (await import('./js/estabilidade55.js')).gameNow()), paused);
  assert.equal(await canvas.evaluate(el => el.width), 300);
  await capture('01-pesca-pausa-320x568');
  await closeActivity();
  assert.equal(await result(), null);

  const careers = await page.evaluate(async () => Object.entries((await import('./js/quests.js')).TRABALHOS).map(([id, job]) => [id, job.jogo]));
  assert.equal(careers.length, 14);
  for (const [career, id] of careers) {
    await page.evaluate(id => GP.state().jogo.carreira.trocar(id), career);
    await launch(id, { nv: 2 });
    await page.locator('.mgGate').tap();
    const rect = await page.locator('#mg .mgbox').boundingBox();
    assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= 320.5);
    await closeActivity();
    assert.equal(await result(), null, career);
  }
  await page.setViewportSize({ width: 640, height: 360 });
  await launch('ritmo');
  await page.locator('.mgGate').tap();
  await capture('02-dj-640x360');
  await closeActivity();

  const device = await context.newCDPSession(page);
  await device.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await device.send('Network.emulateNetworkConditions', {
    offline: false, latency: 200, downloadThroughput: 200000, uploadThroughput: 100000
  });
  await page.clock.install();
  await launch('pescar');
  await page.locator('.mgGate').tap();
  await page.clock.fastForward(2800);
  await page.getByText('‼ AFUNDOU! PUXA!').waitFor();
  await page.clock.fastForward(2100);
  await page.locator('#mg[data-phase="result"] .mgbtn').tap();
  assert.equal(await result(), null);
  await device.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await device.send('Network.emulateNetworkConditions', {
    offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1
  });
  await launch('fresco');
  await page.locator('.mgGate').tap();
  await page.clock.fastForward(2500);
  await page.locator('#mg[data-phase="result"]').waitFor();
  await page.locator('#mg .mgbtn').tap();
  assert.deepEqual(await result(), { pontos: 0, hits: 0, perfeitos: 0 });
  await launch('carang');
  await page.locator('.mgGate').tap();
  await page.clock.fastForward(25100);
  await page.locator('#mg .mgbtn').tap();
  assert.equal((await result()).pontos, 0);
  await page.evaluate(() => { window.activityResult = GP.state().jogo.ui.gotham(); });
  await page.locator('#mg.gotham').waitFor();
  await page.locator('.mgPause').tap();
  await closeActivity();
  await result();
  assert.equal(await page.evaluate(() => typeof window.__frame), 'undefined');
  await page.locator('#gMenu').tap();
  await page.getByRole('button', { name: /Roleta da sorte/ }).tap();
  await page.locator('#mg .mgbtn').tap();
  await page.clock.fastForward(4000);
  await page.locator('#mg[data-phase="result"] .mgbtn').tap();
  assert.match(await page.evaluate(() => localStorage.getItem('gp_roleta')), /^\d{4}-\d{2}-\d{2}$/);
  await launch('pistaTesouro');
  for (const id of ['N', 'L', 'O', 'S']) await page.locator('[data-d="' + id + '"]').tap();
  await page.getByRole('button', { name: 'Guardar pista' }).tap();
  assert.equal(await result(), true);
  await launch('escavaTesouro');
  await closeActivity();
  assert.equal(await result(), null);

  await page.evaluate(() => { GP.state().jogo.prog.xp = 5000; });
  assert.equal(await page.evaluate(async () => {
    const g = GP.state().jogo;
    Object.assign(g.p, g.spotsJogo.jet);
    const rent = g.acoesPerto().find(x => x.tipo === 'jet');
    if (!rent) return false;
    await g.agir('jet');
    g.iniciarJet();
    if (!g.jetCircuit) return false;
    for (const point of g.jetCircuit.gates) {
      Object.assign(g.p, point);
      g.passoJet(0.25);
    }
    return g.p.modo === 'jet' && !g.jetCircuit && g.recordes.jet === 1250;
  }), true);
  await page.evaluate(() => {
    const g = GP.state().jogo;
    Object.assign(g.p, g.jetRetorno, { modo: 'pe', veic: null });
    g.carreira.trocar('policial');
    g.policia.central();
  });
  await page.locator('#polDeskT').tap();
  for (let i = 0; i < 5; i++) {
    await page.locator('[data-ac]').first().tap();
    await page.locator('#academyNext').tap();
  }
  await page.locator('#academyEnd').tap();
  await page.locator('#polDeskQ').tap();
  await page.locator('[data-o^="comunidade"]').tap();
  await page.setViewportSize({ width: 360, height: 640 });
  await page.evaluate(() => {
    const g = GP.state().jogo, p = g.policia;
    Object.assign(g.p, { x: p.ativa.x, y: p.ativa.y, modo: 'pe' });
    p.agir(p.pertoCena(g.p));
  });
  await capture('03-achados-e-perdidos-360x640');
  for (let i = 0; i < 3; i++) {
    const label = (await page.locator('.communityTicket56').textContent()).trim();
    await page.locator('[data-item]').filter({ hasText: label }).tap();
    await page.locator('#communityNext').tap();
  }
  await closeActivity();
  assert.equal(await page.evaluate(() => GP.state().jogo.policia.d.operacao.fase), 'relatorio');
  await page.evaluate(() => {
    const g = GP.state().jogo, p = g.policia;
    p.cancelarPerseguicao({ preserve: true });
    p.restaurar();
    Object.assign(g.p, { x: p.ativa.x, y: p.ativa.y, modo: 'pe' });
    p.agir(p.pertoCena(g.p));
  });
  await page.locator('#polReportFinish').tap();
  await page.getByText('RELATÓRIO ARQUIVADO', { exact: true }).waitFor();
  assert.equal(await page.evaluate(() => GP.state().jogo.policia.d.historico[0].estrelas), 3);
  await capture('04-relatorio-no-qg-360x640');
  await closeActivity();
  await page.evaluate(() => {
    const g = GP.state().jogo;
    g.carreira.trocar('entregador');
    Object.assign(g.p, g.localTrabalho(), { modo: 'pe' });
    g.ui.turno();
  });
  await page.locator('[data-mode="entregas"]').tap();
  await page.getByRole('heading', { name: 'Entregas pela cidade' }).waitFor();
  for (let i = 0; i < 3; i++) {
    await closeSheet();
    await page.evaluate(async () => {
      const g = GP.state().jogo, { chaveAcao } = await import('./js/interacoes.js');
      const run = g.carreira.d.entrega;
      Object.assign(g.p, run.stops[run.index], { modo: 'pe' });
      const action = g.acoesPerto().find(a => a.tipo === 'deliverParcel');
      if (!action) throw new Error('Ação de entrega ausente.');
      g.agir(null, chaveAcao(action));
    });
    if (i === 0) await capture('05-encomenda-360x640');
    const name = (await page.locator('#sheetBody > p').filter({ hasText: 'Etiqueta solicitada' }).locator('b').textContent()).trim();
    await page.getByRole('button', { name, exact: true }).tap();
  }
  await page.getByRole('heading', { name: 'Turno concluído' }).waitFor();
  assert.equal(await page.evaluate(() => GP.state().jogo.carreira.d.log[0].mode), 'entregas');
  await closeSheet();

  await page.evaluate(() => {
    const g = GP.state().jogo;
    Object.assign(g.p, g.spotsJogo.corrida, { modo: 'pe' });
    g.iniciarCorrida();
    g.passoCorrida(0, 3);
    for (const point of g.cps) {
      Object.assign(g.p, point);
      g.passoCorrida(1, 1);
    }
  });
  assert.ok(await page.evaluate(() => GP.state().jogo.recordes.corrida > 0));
  await page.evaluate(() => {
    const g = GP.state().jogo;
    g.descer();
    const lot = g.w.lots.find(l => l.moradores?.length);
    g.entrarCasa(lot, lot.moradores[0]);
  });
  assert.equal(await page.evaluate(() => !!GP.state().jogo.dentro), true);
  await page.evaluate(() => GP.state().jogo.sairDeCasa());
  assert.equal(await page.evaluate(() => !!GP.state().jogo.dentro), false);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ careersOpenedAndCancelled: careers.length, visibleErrors: errors, captures: artifacts, mobile: ['320×568', '640×360', '360×640'], checks: ['pause', 'reopen', 'fishing timing on CPU 4× and simulated slow network', 'wheel result', 'Gothampari cancel', 'frescobol result', 'crab clock', 'lighthouse', 'dig cancellation', 'jet in world', 'academy', 'dispatch', 'community checkpoint and reward', 'delivery shift', 'bike race', 'house entry and exit'] }));
} finally {
  await browser?.close();
  for (const service of services) service.kill();
  await Promise.all(services.map(service => service.exitCode !== null ? null : new Promise(resolve => service.once('exit', resolve))));
  await rm(db, { recursive: true, force: true });
}
