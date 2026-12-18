# Configuração do OwlWise Finanças

## Login Google e cópia de segurança

O app continua guardando os dados neste aparelho e também está vinculado ao app Web Firebase `cosmos-interior`. Antes de usar o login na publicação, conclua estes passos no [Firebase Console](https://console.firebase.google.com/):

1. Em **Authentication → Sign-in method**, habilite **Google** e selecione o e-mail de suporte.
2. Em **Authentication → Settings → Authorized domains**, inclua `felipehenque16-cyber.github.io`, `fino-controle-financeiro-eta.vercel.app` e `localhost` para testes. O domínio Vercel já foi autorizado no projeto `cosmos-interior`.
3. Crie o banco em **Firestore Database** (modo produção).
4. Publique o arquivo `firestore.rules` no Firestore Rules.
5. Publique os arquivos atualizados do site.

No primeiro acesso, os lançamentos locais são combinados com os dados da conta pelo ID. A renda, as categorias, os limites e as contas recorrentes também entram no backup. Cada conta Google só pode ler e gravar seu próprio caminho no Firestore.

Inclusões e exclusões feitas sem conexão ficam em uma fila no navegador, mesmo após fechar o app. Ao reconectar com a mesma conta, o app envia as alterações pendentes. Aguarde o status **Backup atualizado** antes de limpar os dados do navegador ou trocar de aparelho.

O Firebase Web usa uma chave de configuração pública. Não coloque chaves de conta de serviço no site. As regras `firestore.rules` são essenciais para impedir acesso entre usuários.

Embora a configuração Web já esteja incluída em `firebase-config.js`, o Google Sign-In e o backup só funcionam depois de ativar o provedor Google, criar o Firestore e publicar as regras acima. Até lá, os dados continuam salvos localmente neste navegador.

## Dados locais e instalação

Limpar os dados do navegador ou desinstalar o app pode remover a cópia local. Com o backup Firebase ativo, entre novamente na mesma conta Google para recuperar os dados sincronizados.

### Instalação no celular

Publique o site em um domínio HTTPS. Em navegadores compatíveis, use **Instalar app**; no iPhone/iPad, abra o menu **Compartilhar** do Safari e toque em **Adicionar à Tela de Início**. Para testar no computador, sirva os arquivos por `localhost` — abrir `index.html` diretamente não registra o service worker.
