# Segurança — OwlWise Finanças

## Escopo e arquitetura observada

OwlWise é uma aplicação estática (HTML/CSS/JavaScript) publicada em hospedagem estática. O código usa localStorage no navegador e Firebase Authentication com provedor Google + Cloud Firestore para cópia/sincronização quando o Firebase está configurado.

Uma aplicação estática não consegue proteger segredos de servidor, criar cookies HttpOnly, validar regras de negócio no servidor, aplicar rate limiting confiável ou esconder código enviado ao navegador. Não implemente essas proteções no cliente como se fossem controles de servidor.

## Correções preparadas neste repositório

- As regras Firestore foram restringidas aos caminhos usados pelo app: `users/{uid}/data/profile` e `users/{uid}/transactions/{transactionId}`.
- O UID autenticado deve corresponder ao UID da área acessada.
- Escritas de perfil e transação passam por validações de estrutura, tipos, limites básicos e campos permitidos.
- Caminhos e documentos fora desses dois formatos são negados.
- O `.gitignore` agora cobre arquivos de ambiente, credenciais de serviço, chaves privadas, logs e estado local.
- Foi adicionado `vercel.json` com CSP, HSTS, proteção contra MIME sniffing, framing, política de referência e permissões desnecessárias.
- O workflow de varredura Gitleaks examina todos os refs/histórico alcançável em pushes, pull requests, execução manual e agenda semanal. A varredura integral percorreu 95 commits e identificou uma chave `AIza...` no histórico, no arquivo `firebase-config.js`; a revisão confirmou que é a chave Web pública do Firebase, esperada no cliente. A exceção em `.gitleaks.toml` é limitada ao padrão `apiKey` no arquivo de configuração; após aplicá-la, a varredura integral terminou sem outros vazamentos detectados.

**Importante:** atualizar `firestore.rules` no GitHub não publica as regras no Firebase. Elas precisam ser publicadas no Firebase Console ou via Firebase CLI. Até a publicação, as regras ativas no projeto Firebase continuam sendo as antigas.

## Resultado da revisão estática

| Controle solicitado | Situação no código atual |
| --- | --- |
| 1. Autenticação e hash de senhas | Login Google via Firebase Auth. Não há senha própria para armazenar; o provedor gerencia credenciais. |
| 2. Expiração de redefinição de senha | Não há fluxo de senha própria. Fluxos de conta Google são gerenciados pelo Google. |
| 3. Rotas admin e cookies seguros | Não foram encontradas rotas administrativas. O app não usa sessão própria com cookie HttpOnly; Firebase Auth mantém persistência no navegador. Exige backend para cookie seguro. |
| 4. Segredos e variáveis de ambiente | A configuração Web Firebase está no cliente. A chave Web é pública por desenho, mas deve ter restrições de HTTP referrer e APIs no Google Cloud. Nenhuma chave privada de serviço foi identificada nos arquivos atuais revisados. |
| 5. Segredos no histórico Git | Gitleaks percorreu 95 commits e encontrou somente a chave Firebase Web pública em `firebase-config.js`. Com a exceção restrita ao campo `apiKey` desse arquivo, a varredura integral concluiu com sucesso e sem outros vazamentos. Restrinja a chave Web por domínio e APIs no Google Cloud. Os alertas nativos do GitHub não puderam ser consultados pelo conector. |
| 6. Arquivos sensíveis públicos | A listagem atual contém arquivos-fonte, ícones e documentação. Não foram identificados arquivos de credenciais de serviço na árvore atual. O histórico inteiro e artefatos de deploy ainda precisam de verificação automática. |
| 7. Banco e consultas parametrizadas | Não há SQL nem servidor próprio. O app usa Firestore SDK e regras de segurança; regras mais restritas preparadas neste commit. |
| 8. HTTPS, CORS e cabeçalhos | `vercel.json` agora define CSP, HSTS, `nosniff`, `X-Frame-Options`, Referrer-Policy e Permissions-Policy para Vercel. Não há API própria para configurar CORS; Firebase controla CORS de seus endpoints. O arquivo `vercel.json` não é aplicado pelo GitHub Pages. A política CSP precisa de teste funcional de login e recursos no navegador. |
| 9. Rate limiting | Não há endpoint próprio. Limite confiável exige backend; Firebase App Check e quotas do Firebase podem reduzir abuso, mas não substituem rate limiting por usuário. |
| 10. Validação server-side e uploads | Há validações no cliente; não há upload. Validação autoritativa requer backend ou regras Firestore. |
| 11. XSS e CSRF | Não foram encontrados eval(), document.write() ou handlers inline. Os usos de innerHTML revisados montam SVG/ícones fixos; conteúdo digitado é inserido com textContent. CSRF não se aplica como em sessão cookie tradicional neste fluxo Firebase, mas XSS continua sendo risco. |
| 12. Preços e pagamentos | Não há checkout ou processamento de pagamento no app. |
| 13. Debug e dependências | Não há package.json nem árvore de dependências npm. SDK Firebase é importado de CDN em versão explícita. Não foi possível executar auditoria de dependências sem manifesto/lockfile. |
| 14. Logs e monitoramento | Há console.error para falhas operacionais, mas não há trilha de auditoria central nem alertas de atividade suspeita. Exige backend/serviço de monitoramento. |

## Ações obrigatórias no Firebase Console

1. Abra o projeto Firebase `cosmos-interior`.
2. Em **Firestore Database → Rules**, publique o conteúdo atualizado de `firestore.rules`.
3. Em **Google Cloud Console → APIs & Services → Credentials**, restrinja a chave Web Firebase por HTTP referrer aos domínios de produção e desenvolvimento realmente usados.
4. Restrinja a chave às APIs necessárias ao Firebase Web. Não a trate como senha; não coloque service account JSON no frontend.
5. Em **Firebase Authentication → Settings → Authorized domains**, mantenha somente os domínios de uso real.
6. Ative Firebase App Check para Firestore e Authentication, depois de testar a integração.

## Limitações e próximos passos para proteção completa

Para cookies HttpOnly/Secure/SameSite, rate limiting, logs de auditoria, validação server-side, redefinição de senha própria e qualquer rota administrativa, é necessário introduzir um backend (por exemplo, Cloud Functions/Cloud Run) e definir sua hospedagem/domínio. Não há como cumprir esses itens com segurança apenas no GitHub Pages. Se a publicação usada for GitHub Pages em vez de Vercel, os cabeçalhos em `vercel.json` não serão aplicados.

## Testes

A revisão feita aqui é estática. As regras novas não foram publicadas nem executadas no Firebase Emulator nesta etapa; portanto, não declare o banco protegido pelas regras novas até publicar e testar. Após configurar o Firebase CLI, execute testes de regras para:
- negar leitura e escrita entre UIDs diferentes;
- negar campos extras e tipos inválidos;
- aceitar transações válidas, parceladas e lançamentos recorrentes;
- negar gravações fora dos caminhos permitidos;
- negar perfis com campos extras ou coleções acima dos limites.

Não há evidência suficiente para afirmar que houve vazamento de chave privada. A chave Web Firebase visível no código é configuração pública do cliente; restrinja-a, mas não a revogue sem confirmar impacto no projeto.
