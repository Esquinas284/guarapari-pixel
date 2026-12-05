# Guarapari Pixel 62 · Portas Abertas

O menu **Aeroporto e aviação** abre o painel Costa do Sol. Dentro do terminal, **Terminal** abre o mesmo painel enquanto você caminha. As faixas no piso apontam para o balcão, portão, hangar e torre.

| Área | Como jogar |
| --- | --- |
| Visita | Trace a rota até a entrada, embarque no passeio panorâmico pelo portão leste ou acompanhe as chegadas no mirante. No passeio, alterne entre a janela esquerda e a direita. |
| Carreira | O painel identifica o cargo conquistado e a próxima licença. Na triagem, leia o destino e toque no portão. Na cabine, estude os pedidos antes de atender. A consulta durante o atendimento permite até 80 pontos. |
| Voos | No treino de pouso, observe a faixa de altura e solte o comando para estabilizar. Os voos de carreira indicam se o próximo arco está acima ou abaixo. No voo livre, use **Próximo ponto** para explorar e **Voltar à pista** para preparar o pouso. |
| Torre | Na escala, compare as janelas válidas e os intervalos após pouso. No rádio, veja se a pista está livre, em uso ou em vistoria. As opções do turno agrupam equipamento e treino. |

O botão **Jogar de novo** reinicia a atividade com a mesma modalidade. **Concluir** volta para a seção correspondente. O progresso usa o estado de aviação existente, incluindo licenças, pinturas e recordes. A versão 62 é publicada pelo GitHub Pages e funciona com o backend atual.

## Verificação

Os testes de navegador em `tools/test-aviacao-browser.mjs` e `tools/test-trafego-browser.mjs` usam Chromium, API local e diretório de dados descartável. Eles percorrem entrada por ônibus, carreira, uniforme, triagem, cabine, escola, voo livre, passeio, escala, rádio e recuperação após recarregar. A primeira suíte também exercita uma falha de pouso, falta de conexão, botão Escape e toques repetidos. Foram usadas telas emuladas de 320 × 568, 360 × 640 e 640 × 360 com modo leve e limitação de CPU e rede em trechos da suíte. A taxa de quadros e o consumo em aparelhos físicos ainda precisam de validação.

## Rollback

Reverta o commit da versão 62 na `main` e confira o workflow do Pages. O rollback restaura os arquivos estáticos e utiliza os saves existentes.
