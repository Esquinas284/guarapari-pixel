import {gameNow,gameFrame} from './estabilidade55.js';
// Situações fictícias e decisões de organização. Não são instruções profissionais reais.
// Cada pergunta contém uma resposta correta e duas alternativas; ordem embaralhada.
export const CASOS={
 mecanico:{nome:'Recepção da oficina',casos:[['Chegou um novo cliente.','Registrar o pedido de serviço','Apagar a fila','Prometer prazo sem consultar'],['Faltou uma peça no estoque.','Conferir disponibilidade','Inventar estoque','Ignorar o pedido'],['Um serviço terminou.','Registrar a conclusão','Duplicar cobrança','Descartar registro'],['O cliente pediu orçamento.','Aguardar autorização','Cobrar sem avisar','Ocultar os valores']]},
 bartender:{nome:'Balcão da orla',casos:[['Chegaram dois pedidos de suco.','Registrar os pedidos na ordem','Ignorar o primeiro','Trocar os pedidos'],['Um ingrediente acabou.','Informar e oferecer alternativa','Inventar disponibilidade','Servir outro sem avisar'],['O balcão está sujo.','Higienizar a área','Continuar sem limpar','Esconder a sujeira'],['Um cliente informou alergia.','Conferir ingredientes e avisar a equipe','Ignorar o aviso','Adivinhar os ingredientes']]},
 entregador:{nome:'Central de encomendas',casos:[['Uma encomenda não tem destino.','Conferir o cadastro','Escolher destino aleatório','Descartar a etiqueta'],['Uma rua está fechada.','Planejar rota alternativa segura','Ignorar a sinalização','Bloquear o trânsito'],['A entrega terminou.','Registrar a confirmação','Registrar duas vezes','Apagar o pedido'],['O destinatário não está disponível.','Registrar a tentativa','Abandonar a caixa','Publicar o endereço']]},
 medico:{nome:'Plantão na recepção',casos:[
 ['Dois pacientes chegaram ao balcão. Como organizar a fila?','Encaminhar à triagem da equipe','Atender por amizade','Ignorar a fila'],
 ['O cadastro de um paciente tem um dado incorreto.','Conferir o cadastro com a equipe','Inventar um dado','Apagar todos os cadastros'],
 ['Uma sala está ocupada. Qual a melhor decisão?','Consultar a disponibilidade de outra sala','Mandar todos entrar','Fechar a recepção'],
 ['Um colega termina o atendimento.','Registrar a conclusão no painel','Duplicar o atendimento','Ocultar o registro'],
 ['Um paciente solicita uma informação privada de outra pessoa.','Preservar a privacidade','Mostrar o cadastro','Publicar o nome']]},
 policial:{nome:'Patrulha comunitária',casos:[
 ['Um morador encontrou uma mochila perdida.','Registrar o objeto e orientar a entrega','Ficar com a mochila','Deixar o objeto na rua'],
 ['Uma pessoa pede ajuda para localizar a praça.','Indicar o caminho com respeito','Ignorar o pedido','Mandar para outro bairro sem motivo'],
 ['Há um aviso de rua bloqueada para uma obra.','Informar a rota alternativa','Ignorar a sinalização','Retirar o aviso sem autorização'],
 ['Dois moradores discutem sobre a fila.','Ouvir e orientar com calma','Incentivar a discussão','Escolher um lado sem ouvir'],
 ['Um turista perdeu um documento.','Orientar o registro e a busca','Publicar os dados pessoais','Inventar que encontrou']]},
 salvavidas:{nome:'Organização do posto',casos:[
 ['A placa da praia está ilegível.','Solicitar sua substituição à equipe','Esconder a placa','Inventar uma informação'],
 ['Uma família pergunta onde fica o posto.','Indicar o ponto sinalizado','Apontar sem saber','Ignorar'],
 ['O material do posto está fora do lugar.','Organizar e conferir com a equipe','Descartar tudo','Deixar espalhado'],
 ['Chegou um aviso de alteração nas condições da praia.','Atualizar o aviso com a equipe','Manter a informação antiga','Inventar uma previsão'],
 ['O próximo turno chegou.','Passar os registros do plantão','Apagar os registros','Sair sem avisar']]},
 professor:{nome:'Sala de aula',casos:[
 ['Um aluno não entendeu a atividade.','Explicar de outra maneira','Ridicularizar o aluno','Pular o assunto'],
 ['A turma precisa trabalhar em grupo.','Dividir tarefas de forma justa','Deixar uma pessoa fazer tudo','Excluir quem tem dúvida'],
 ['Há livros suficientes para metade da turma.','Organizar compartilhamento','Esconder os livros','Distribuir só aos amigos'],
 ['Um aluno terminou antes dos outros.','Oferecer um desafio complementar','Dar nota sem avaliar','Mandar embora'],
 ['O exercício contém um erro.','Corrigir e explicar','Fingir que não viu','Culpar a turma']]},
 cozinheiro:{nome:'Cozinha de pedidos',casos:[
 ['Dois pedidos têm o mesmo nome, mas itens diferentes.','Conferir a comanda','Adivinhar o prato','Misturar os pedidos'],
 ['Faltou um ingrediente do prato.','Avisar e oferecer alternativa','Servir sem avisar','Inventar que tem'],
 ['A mesa pediu uma refeição sem determinado ingrediente.','Respeitar a solicitação e confirmar','Ignorar o pedido','Trocar sem avisar'],
 ['Um pedido está pronto.','Conferir a comanda antes de entregar','Entregar a qualquer mesa','Cancelar o pedido'],
 ['O estoque está terminando.','Registrar a necessidade de reposição','Apagar a lista','Prometer estoque inexistente']]},
 bombeiro:{nome:'Simulado de rádio da Guarda da Costa',casos:[
 ['Nina chamou pelo píer. Minutos depois Davi informou o mesmo galpão, com mais uma pessoa à espera.','Completar o primeiro registro com o novo relato','Criar dois destinos para o mesmo galpão','Guardar só o primeiro relato'],
 ['Mara marcou Mercado da Praia do Morro. Na resposta pelo rádio, a equipe repetiu Mercado do Centro.','Confirmar o ponto antes de liberar o chamado','Manter a rota que a equipe repetiu','Anotar os dois mercados como destino final'],
 ['No quadro de Meaípe, a primeira equipe voltou com uma pessoa. A ficha original incluía duas pessoas e a gata Pipa.','Marcar um resgate concluído e dois pendentes','Encerrar a ficha assim que a primeira pessoa voltar','Manter os três resgates como pendentes'],
 ['Theo devolveu duas lanternas e um rádio. O inventário indicava duas lanternas e dois rádios.','Registrar a devolução e deixar um rádio pendente','Marcar o kit completo pela quantidade de lanternas','Apagar a ficha e abrir outra para as lanternas'],
 ['Na troca de turno, Areia Preta está resolvida e a equipe ainda segue para o píer.','Repassar só a pendência do píer com a situação atual','Reabrir os dois registros para a próxima equipe','Repassar apenas o chamado que já terminou']]},
 pedreiro:{nome:'Organização da obra',casos:[
 ['A entrega contém quantidade diferente da nota.','Conferir e registrar a diferença','Aceitar sem conferir','Inventar outra nota'],
 ['A planta mudou.','Consultar o responsável pelo projeto','Continuar com a versão antiga','Alterar por conta própria'],
 ['O material está espalhado na passagem.','Organizar a área de circulação','Espalhar mais material','Bloquear o acesso'],
 ['Uma ferramenta sumiu do inventário.','Registrar e procurar com a equipe','Apagar o inventário','Acusar alguém sem saber'],
 ['Uma etapa foi concluída.','Registrar a conclusão e conferir','Marcar etapas não realizadas','Ignorar o registro']]},
 vendedor:{nome:'Atendimento no comércio',casos:[
 ['Produto de 18 moedas; cliente paga 20. Qual o troco?','2 moedas','8 moedas','38 moedas'],
 ['O estoque tem 12 unidades e vendeu 5. Quantas restam?','7','17','5'],
 ['Três itens custam 8 moedas cada. Total?','24 moedas','11 moedas','18 moedas'],
 ['O preço da etiqueta difere do sistema.','Conferir com o responsável','Cobrar um valor inventado','Esconder a etiqueta'],
 ['Cliente recebeu um item diferente do pedido.','Conferir e corrigir o pedido','Ignorar','Cobrar novamente sem conferir']]},
 dj:{nome:'Produção de evento',casos:[
 ['A próxima música tem uma versão repetida na fila.','Conferir a fila antes de tocar','Tocar as duas juntas','Apagar toda a fila'],
 ['A apresentação tem horário de encerramento.','Planejar a sequência dentro do horário','Ignorar o horário','Estender sem autorização'],
 ['O público pede uma música fora da lista.','Verificar se está disponível e adequada','Prometer sem conferir','Interromper tudo'],
 ['O volume foi solicitado pelo organizador.','Ajustar conforme a orientação','Ignorar','Aumentar sem motivo'],
 ['O evento acabou.','Conferir e guardar o equipamento','Deixar tudo ligado','Apagar os registros']]},
 pescador:{nome:'Planejamento da pesca',casos:[
 ['O balde está cheio.','Organizar o retorno e a venda','Descartar os peixes sem motivo','Ignorar a capacidade'],
 ['O mercado reduziu a cotação hoje.','Conferir o preço antes da venda','Inventar a cotação','Vender sem conferir'],
 ['A equipe precisa conferir os equipamentos.','Verificar a lista antes de sair','Ignorar a lista','Levar itens aleatórios'],
 ['Um peixe está registrado duas vezes.','Conferir e corrigir a quantidade','Duplicar novamente','Apagar todos os itens'],
 ['A área está sinalizada como restrita.','Respeitar a sinalização','Remover a placa','Ignorar a restrição']]},
 surfista:{nome:'Organização da escolinha',casos:[
 ['Dois alunos reservaram o mesmo horário.','Conferir a agenda e oferecer alternativa','Cancelar ambos sem conversar','Ignorar o conflito'],
 ['Uma prancha está identificada como indisponível.','Separar e comunicar à equipe','Entregar ao próximo aluno','Remover o aviso'],
 ['Uma turma tem diferentes níveis de experiência.','Organizar grupos adequados','Ignorar as diferenças','Excluir iniciantes'],
 ['O local da aula mudou.','Avisar a turma e atualizar a agenda','Manter a informação antiga','Inventar outro horário'],
 ['A aula terminou.','Conferir a devolução do material','Deixar tudo espalhado','Apagar a lista']]}
};
export function embaralhar(a,rng=Math.random){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
export function prepararCasos(id,nv,rng=Math.random){const x=CASOS[id];if(!x)return [];return embaralhar(x.casos,rng).slice(0,nv>=5?5:4).map(([pergunta,...opcoes])=>({pergunta,opcoes:embaralhar(opcoes.map((texto,i)=>({texto,correta:i===0})),rng)}));}
export function avaliarCasos(acertos,total){const n=Math.max(0,Math.min(total,acertos)),ratio=total?n/total:0;return {pontos:Math.round(ratio*40),max:40,estrelas:ratio>=.85?3:ratio>=.6?2:ratio>=.3?1:0};}
export function atendimento(id,nv,som=()=>{}){
 const casos=prepararCasos(id,nv);if(!casos.length||document.querySelector('#mg'))return Promise.resolve(null);
 return new Promise(resolve=>{
 const el=document.createElement('div');el.id='mg';el.className='casosTurno';el.innerHTML='<div class="mgbox"><div class="mghead"><b></b><button class="mgx" aria-label="Fechar">✕</button></div><div class="caseBody"></div></div>';document.body.append(el);el.querySelector('.mghead b').textContent=CASOS[id].nome;
 let i=0,n=0,locked=false,closed=false,tm=0;const box=el.querySelector('.caseBody');
 const finish=r=>{if(closed)return;closed=true;cancelAnimationFrame(tm);el.remove();resolve(r);};el.querySelector('.mgx').onclick=()=>finish(i>=casos.length?avaliarCasos(n,casos.length):null);
 function render(){box.replaceChildren();locked=false;if(i>=casos.length){const h=document.createElement('h3');h.textContent='Turno concluído · '+n+'/'+casos.length+' acertos';const btn=document.createElement('button');btn.className='mgbtn';btn.textContent='Finalizar turno';btn.onclick=()=>finish(avaliarCasos(n,casos.length));box.append(h,btn);return;}
 const p=casos[i],cap=document.createElement('small'),h=document.createElement('h3');cap.textContent='Situação '+(i+1)+' de '+casos.length+' · '+n+' acertos';h.textContent=p.pergunta;box.append(cap,h);
 const T=Math.max(5,11-nv*.5)*1000,barra=document.createElement('div');barra.className='caseTempo';barra.innerHTML='<i></i>';box.append(barra);cancelAnimationFrame(tm);
 const escolher=o=>{if(locked||closed)return;locked=true;cancelAnimationFrame(tm);const bi=barra.querySelector('i');bi.style.transition='none';bi.style.transform=getComputedStyle(bi).transform;const certa=p.opcoes.find(v=>v.correta);if(o?.correta)n++;som(o?.correta?'concha':'erro');for(const b of box.querySelectorAll('.caseOption')){b.disabled=true;if(b.textContent===certa.texto)b.classList.add('certa');else if(o&&b.textContent===o.texto)b.classList.add('errada');}const f=document.createElement('p');f.textContent=o?.correta?'✓ Boa decisão!':(o?'':'⏱️ Demorou demais! ')+'Melhor decisão: '+certa.texto;const next=document.createElement('button');next.className='mgbtn';next.textContent='Continuar';next.onclick=()=>{i++;render();};box.append(f,next);};
 for(const o of p.opcoes){const b=document.createElement('button');b.className='caseOption';b.textContent=o.texto;b.onclick=()=>escolher(o);box.append(b);}
 const start=gameNow(),bi=barra.querySelector('i');const tick=()=>{if(closed||locked||!barra.isConnected)return;const left=Math.max(0,1-(gameNow()-start)/T);bi.style.transform='scaleX('+left+')';if(left<=0)escolher(null);else tm=gameFrame(tick);};tm=gameFrame(tick);
 }render();
 });
}
