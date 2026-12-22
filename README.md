# Quando? • Em que ano?

Jogo de história para 2 a 6 pessoas. Funciona no GitHub Pages com HTML, CSS, JavaScript e um arquivo JSON. O modo online utiliza Firebase Realtime Database e autenticação anônima. O modo **Jogar no mesmo aparelho** funciona sem configurar o Firebase.

## 1. Configurar o Firebase

1. Entre no [console do Firebase](https://console.firebase.google.com/) e selecione um projeto. Para manter o jogo separado de outros aplicativos, prefira um projeto novo.
2. Abra **Authentication → Método de login** (ou **Sign-in method**). Se aparecer, clique em **Começar**. Selecione **Anônimo**, ative e salve. Não é necessário criar um cadastro para cada jogador.
3. Abra **Realtime Database → Criar banco de dados**. Escolha uma região e comece no modo bloqueado. O jogo usa especificamente o Realtime Database.
4. Na aba **Regras** desse banco, se ele for novo, cole todo o conteúdo de `database.rules.json` e clique em **Publicar**. Fazer upload desse arquivo no GitHub por si só não ativa as regras.
5. Em **Visão geral do projeto**, adicione um aplicativo **Web** (ícone `</>`) ou use um aplicativo Web existente. O site será hospedado pelo GitHub Pages.
6. Em **Configurações do projeto → Geral → Seus aplicativos**, selecione o aplicativo Web e procure o objeto `firebaseConfig` em **Configuração do SDK**.
7. Abra `firebase-config.js` e preencha os valores correspondentes, mantendo o início `export const firebaseConfig =`. Em `databaseURL`, use a URL exata exibida na aba **Dados** do Realtime Database, inclusive o prefixo `https://`. Se o aplicativo foi registrado antes de criar o banco, talvez seja necessário copiar essa URL separadamente.
8. Salve. Use apenas a configuração Web do cliente. Nunca inclua uma chave privada ou credenciais de conta de serviço no repositório.

**Se já usa o banco em outros jogos**, preserve as regras existentes. A chave `quando` deve ficar dentro de `rules`, ao lado das chaves dos outros aplicativos. Permissões amplas na raiz, como `".read": true` ou `".write": "auth != null"`, se estendem aos caminhos inferiores e comprometem o sigilo dos palpites. Se houver dúvida, use um banco separado com o arquivo de regras completo.

## 2. Publicar no GitHub Pages

1. Extraia o ZIP e envie os arquivos extraídos para a raiz do seu repositório. O arquivo `index.html` deve ficar diretamente na pasta publicada, junto dos outros arquivos.
2. No GitHub, acesse **Settings → Pages → Build and deployment**.
3. Em **Source**, selecione **Deploy from a branch**. Escolha a branch dos arquivos, normalmente `main`, e a pasta `/ (root)`. Clique em **Save**.
4. Abra o endereço HTTPS informado pelo GitHub. Se chamar o repositório de `quando`, o endereço esperado na sua conta é [opaulofelipe.github.io/quando/](https://opaulofelipe.github.io/quando/).
5. Para testar o modo online sozinho, use um navegador normal e uma janela anônima, ou dois aparelhos diferentes. Abas normais do mesmo navegador costumam compartilhar o mesmo usuário do Firebase.

Não há etapa de compilação. Para testar antes de publicar, abra o Terminal na pasta dos arquivos, execute `python3 -m http.server 8000` e visite [localhost:8000](http://localhost:8000). O jogo carrega módulos e o JSON por HTTP. Abrir o HTML diretamente pelo Finder pode bloquear o carregamento.

## 3. Adicionar perguntas

Edite somente `eventos.json`. Mantenha os colchetes externos, separe os objetos com vírgula e não coloque vírgula após o último. Para adicionar uma pergunta ao fim, acrescente uma vírgula depois do último objeto existente e cole o novo objeto antes de `]`.

Exemplo de item para **44 a.C.**

```json
{
  "evento": "Assassinato de Júlio César",
  "ano": 44,
  "ac": true,
  "categoria": "Roma Antiga",
  "nota": "Júlio César foi assassinado nos idos de março, em Roma."
}
```

| Campo | Uso |
| --- | --- |
| `evento` | Obrigatório. Texto que aparece como desafio. |
| `ano` | Obrigatório. Número inteiro positivo, sem aspas e sem sinal, de 1 a 999999999. |
| `ac` | Use `true` para a.C. Se omitir ou escrever `false`, o ano é d.C. |
| `aproximado` | Use `true` para indicar uma data aproximada. O número em `ano` será a referência para o placar. |
| `categoria` | Opcional. Aparece antes dos palpites. O padrão é “História”. |
| `nota` | Opcional. Texto curto exibido junto da resposta. |

Cada partida sorteia todos os itens sem repetição de posição. Portanto, 20 itens geram 20 rodadas. Ao atualizar o JSON, aguarde a publicação e peça aos jogadores que recarreguem a página e criem uma sala nova. O jogo verifica se todos usam a mesma lista.

## 4. Funcionamento da sala

- O anfitrião cria a sala, toca no código para copiá-lo ou envia o link de convite. Quem entra pelo link já recebe o código preenchido.
- O anfitrião inicia a partida e também participa. Os jogadores digitam o ano e escolhem a era. A opção inicial em cada rodada é **d.C.**. Para datas anteriores a Cristo, selecione **a.C.** antes de confirmar.
- A confirmação trava a resposta. Quando todos confirmam, os palpites ficam visíveis. O anfitrião pressiona **Revelar resposta** e depois **Próxima rodada**. Ao fim, pode abrir a classificação e jogar novamente.
- Quem ficar mais perto recebe 2 pontos. Se a referência for 1492, os anos 1490 e 1494 empatam a dois anos de distância. Se forem os melhores palpites, cada um vale 1 ponto. O mesmo vale para dois acertos exatos. Todos os demais recebem zero.
- A distância considera que 1 a.C. e 1 d.C. são anos consecutivos. Quem somar mais pontos vence. Empates na classificação final são mantidos.
- Recarregar a página na mesma aba tenta restaurar a sala online. O participante também pode reentrar pelo código no mesmo navegador, mantendo a identidade anônima. Uma queda de conexão não elimina um jogador. Se alguém abandonar a partida, o anfitrião pode remover quem ainda não confirmou em **Gerenciar jogadores**.
- Use **Sair** no aparelho do anfitrião para apagar a sala e encerrar a partida. Fechar a aba mantém os dados no banco para possibilitar o retorno. Salas abandonadas podem ser apagadas no console, em `quando/CODIGO`.
- O placar é calculado pelo navegador do anfitrião. As regras separam os palpites da sala até todos confirmarem. O gabarito, porém, faz parte do JSON público do GitHub Pages. A proposta é jogar entre amigos.

## Referências

- [Universidade de Washington — tecnologias militares chinesas](https://depts.washington.edu/chinaciv/tg/tmiltech.pdf). A data de 850 d.C. é uma referência aproximada a um registro de uma mistura precursora da pólvora. O ano da invenção é incerto.
- [Biblioteca do Congresso — Colombo e os taínos](https://www.loc.gov/exhibits/exploring-the-early-americas/columbus-and-the-taino.html).
- [Firebase — autenticação anônima](https://firebase.google.com/docs/auth/web/anonymous-auth?hl=pt-br), [Realtime Database](https://firebase.google.com/docs/database/web/start?hl=pt-br) e [regras](https://firebase.google.com/docs/database/security?hl=pt-br).
- [GitHub Pages — publicação a partir de uma branch](https://docs.github.com/pt/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
- A fonte DM Sans acompanha o jogo sob a licença SIL Open Font License, incluída em `OFL.txt`.
