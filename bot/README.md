# Robô do Cartório: respostas automáticas de Guarapari Pixel

**O que ele faz a cada minuto:**
1. Lê os comentários dos posts dos últimos 7 dias pela **API oficial do Instagram**.
2. Entende o comentário: nome, profissão e bairro, mesmo quando escrito de qualquer jeito.
3. Responde no tom da cidade:
   - os 20 primeiros viram **fundadores**;
   - profissão de crime vai para a **Ilha Rasa**;
   - palavrão leve vira "Síndico geral (não reconhecido)";
   - xingamento pesado ou ódio é **ocultado** em silêncio;
   - quem só elogiou recebe **1 convite** e nada mais.
4. Grava o morador e atualiza `site/data/cidade.json`. O site e o Ep. 2 usam esse arquivo.

**Segurança:**
- Usa só a API oficial, sem senha e sem robô clicando.
- No máximo 60 respostas por hora, com 12 a 24 s entre elas.
- Nunca repete a mesma frase em seguida.
- Responde cada pessoa uma única vez. A mudança de profissão é aceita no máximo uma vez por semana.

## 1) Pegar o token na Meta (você faz, cerca de 20 min)
1. Entre em **developers.facebook.com** → *Meus apps* → **Criar app** → caso de uso **"Gerenciar mensagens e conteúdo no Instagram"** (ou tipo *Empresa*).
2. No app, abra **Instagram → Configuração da API com Login do Instagram**.
3. Em **"Gerar tokens de acesso"**, clique em **Adicionar conta** e entre com a @guaraparipixel. Aceite as permissões:
   - `instagram_business_basic`
   - `instagram_business_manage_comments`
   - `instagram_business_content_publish` (para os Stories, depois)
4. Clique em **Gerar token**. É um token de longa duração (60 dias); o robô renova sozinho a cada 20 dias.
5. **Não mande o token por chat ou e-mail.** Cole direto no arquivo `bot/.token`, no servidor.

> Para **ler e responder comentários da própria conta**, o acesso padrão basta. Não precisa de análise da Meta.
> Os **avisos em tempo real (webhooks)** exigem app "Live" e Acesso Avançado. Por isso o robô consulta a cada minuto.

## 2) Ligar na VPS
Na VPS (Linux), com Node 20 ou mais novo:
```bash
# copie a pasta guarapari-pixel inteira para o servidor, por exemplo /opt/guarapari-pixel
cd /opt/guarapari-pixel/bot
cp .env.example .env
nano .token            # cole o token e salve
chmod 600 .token .env
node src/main.mjs      # 1º teste em SIMULAÇÃO: só mostra no log o que responderia
```
Confira no log (`bot/logs/bot.log`) se as respostas fazem sentido. Depois, edite o `.env` para `DRY_RUN=0`.

Para deixar rodando sempre (systemd):
```ini
# /etc/systemd/system/guarapari-bot.service
[Unit]
Description=Guarapari Pixel - robô do cartório
After=network-online.target
[Service]
WorkingDirectory=/opt/guarapari-pixel/bot
ExecStart=/usr/bin/node src/main.mjs
Restart=always
User=www-data
[Install]
WantedBy=multi-user.target
```
```bash
sudo systemctl daemon-reload && sudo systemctl enable --now guarapari-bot
journalctl -u guarapari-bot -f      # ver ao vivo
```

> **Na primeira vez que roda**, o robô cadastra quem já comentou, mas **não responde** essas pessoas, para não duplicar o que você já respondeu à mão. Só os comentários novos são respondidos. Para responder também os antigos, ponha `RESPONDER_ANTIGOS=1` no `.env` antes da primeira execução.

## 3) Controles do dia a dia
- **Pausar tudo na hora:** `touch bot/PAUSE`. Para voltar, `rm bot/PAUSE`.
- **Tirar alguém da cidade (pedido de DM):** é preciso remover a pessoa de `bot/data/db.json`. O comando para isso é o próximo passo a criar.
- **Ver o que ele fez:** `bot/logs/bot.log`.

## Testar no computador (sem Instagram)
```
MOCK_FILE=bot/test/comentarios.json ONCE=1 DB_FILE=data/test-db.json SITE_DATA=out/test-cidade.json node bot/src/main.mjs
```

## Stories automáticos (próxima etapa)
A API publica Stories com imagem, mas exige que a imagem esteja num **endereço público na internet**. Por isso eles entram junto com a publicação do site na VPS. Enquetes e contagens regressivas continuam manuais, porque a API não coloca figurinhas.

## Stories, Reels e DMs (painel `src/insta.mjs`)
Tudo começa **desligado**. Cada parte tem sua chave no `.env`: `PUBLICAR_IG`, `DMS` e `DMS_AUTO`.

**Nada é publicado sem aprovação.**
```bash
node src/insta.mjs nova story arte.png            # imagem vira vídeo de 6 s (1080x1920)
node src/insta.mjs nova reel video.mp4 "legenda"
node src/insta.mjs listar
node src/insta.mjs aprovar <id> 21:30             # agenda no horário de Brasília (sem horário = agora)
node src/insta.mjs cancelar <id>
```

**DMs.** O robô lê e guarda tudo na caixa.

Com `DMS_AUTO=1`, ele responde sozinho **só o cadastro padrão**, uma vez por pessoa por dia:
- NOME + PROFISSÃO;
- VOTO;
- código de visual.

Pergunta, conversa, foto e áudio ficam na caixa e só saem com a sua resposta. Público com muita criança: não existe conversa automática.
```bash
node src/insta.mjs dms 40
node src/insta.mjs responder @usuario "texto aprovado"
```
A Meta só deixa responder até 24 h depois da última mensagem da pessoa. Os dados das DMs ficam em `data/`, que nunca vai pro GitHub.

**Permissões.**
- Confira com `node src/insta.mjs permissoes`.
- Para publicar: `instagram_content_publish`.
- Para DMs: `instagram_manage_messages`, `pages_show_list`, `pages_manage_metadata` e `business_management`.
