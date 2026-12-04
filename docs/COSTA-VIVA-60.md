# Guarapari Pixel 60 · Costa Viva

O Aeroporto Costa do Sol agora tem um interior caminhável. O salão conecta o balcão da Bia, o Portão Leste, a torre e o hangar. O jogador pode andar com o joystick ou tocar no piso. Os atalhos do painel traçam a rota a pé até a estação. O ônibus entrega o jogador na parada pública e retoma a rota até a entrada.

## Experiências

| Onde | Atividade |
| --- | --- |
| Balcão | Check-in de bagagens com o destino correto em destaque após cada resposta. |
| Portão Leste | Cabine com mais tempo para memorizar e opção de consultar o pedido do assento. A consulta limita a nota a 80 pontos, suficiente para obter a credencial. O passeio de passageiro continua disponível aqui. |
| Torre | Organizar quatro voos em seis janelas. Cada pouso ocupa a pista também na janela seguinte. A pontuação considera erros de agendamento. 80 pontos liberam a pintura Sol de Setiba. |
| Hangar | Treino de pouso começa na aproximação. Os exames usam inércia vertical, janela de pouso legível e diagnóstico por altura ou movimentação no toque. O jogador pode repetir pelo resultado. |
| Hangar | Voo do dia com uma rota e um perfil de vento pelo horário de Brasília. Guarda sete recordes recentes e é liberado pela licença de cadete. |
| Hangar | Voo livre sobre o mapa de Guarapari, com decolagem e retorno assistidos. Use os botões de direção ou toque no mapa para escolher o rumo. O Píer de Perocão, o Marlim e a Enseada Azul entram no álbum de avistamentos. Retorne à área marcada e inicie o pouso. |

O voo livre está disponível aos visitantes. As novas pinturas são cosméticas, e avistamentos, pousos livres, treinos e desafios do dia têm registros separados do salário da carreira. Certificações, formatura e XP já conquistados continuam válidos.

## Correções

- Os resultados passam para o salvamento assim que a atividade termina. Fechar a tela de pontuação preserva o resultado. Cancelar antes do fim encerra a tentativa sem pagamento.
- O painel acompanha a fase da aeronave ambiente e a contagem para o próximo pouso.
- Pontos de interação internos e externos validam o cômodo e o alcance. O interior do aeroporto usa o canal privado existente e segue as colisões de seu próprio piso.
- Quando a conta retorna um salvamento incompatível, o cliente deixa o jogador escolher a versão. Uma resposta rápida do servidor também preserva alterações locais ainda sem confirmação. Se houver mudança durante um envio, a gravação seguinte entra na fila.
- O assoalho e a mobília do terminal são desenhados em uma camada reutilizável de 148 × 91 pixels. O voo usa o mapa já carregado. No modo leve o canvas da atividade permanece em 300 × 190 pixels.

## Verificação

- `node tests/cidade-viva.mjs` cobre os sistemas da cidade e suas regressões.
- `node tests/aviacao.mjs` valida o mapa, as rotas internas, as escalas da torre, os três exames de voo, avistamentos, o retorno à pista, a rotação diária e a preservação na inicialização da conta.
- `npm test --prefix api` verifica a API em bancos isolados com WebSocket. O aeroporto usa o protocolo atual.
- `tools/test-aviacao-browser.mjs` usa Playwright com Chromium e banco isolado para testar ônibus, terminal, carreira, torre, voo do dia, voo livre e salvamento. `GP_QA_OUTPUT` recebe as capturas.
- Permanecem para validação física Safari/iOS e celulares Android com 2–3 GB de RAM.
