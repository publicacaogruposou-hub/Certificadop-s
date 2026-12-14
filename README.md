# Solicitação de Certificado de Pós-Graduação · Sou Pós

Formulário público em que os alunos da pós-graduação pedem o certificado de conclusão.
Cada resposta é enviada ao n8n, que grava uma linha na aba **NOVAS SOLICITAÇÕES** da planilha.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | A página: textos, campos e opções das listas |
| `styles.css` | O visual (cores, fontes, layout) |
| `script.js` | Máscaras, validação e envio |
| `selecao.js` | Listas de seleção com animação em pilha (biblioteca [Motion](https://motion.dev), carregada do jsDelivr; se não carregar, as listas funcionam sem animação) |
| `config.js` | **Só o endereço do webhook do n8n** |
| `logo-sou-pos.png` | Logo (versão branca com laranja) |

## Publicar (GitHub Pages)

1. No repositório, abra **Settings → Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch**, a branch `main` e a pasta `/ (root)`, e clique em **Save**.
3. Em 1 ou 2 minutos, o formulário fica disponível em
   `https://publicacaogruposou-hub.github.io/Certificadop-s/`

## Trocar o endereço do webhook

1. Abra o arquivo `config.js` no GitHub e clique no lápis (**Edit**).
2. Troque `COLE_AQUI_O_ENDERECO_DO_N8N` pelo endereço do n8n, mantendo as aspas.
3. Clique em **Commit changes**. Em 1 ou 2 minutos o site publicado já está usando o endereço novo.

Enquanto o endereço não for colado, o formulário mostra "Formulário em configuração" e não envia nada.

### No n8n

- Nó **Webhook**: método `POST`, e o fluxo precisa estar **ativo** (use a *Production URL*).
- Em *Options → Allowed Origins (CORS)*, deixe `*` ou coloque `https://publicacaogruposou-hub.github.io`.
- As respostas chegam em `body`, com as chaves iguais aos títulos das colunas B a O da planilha:

```json
{
  "Data de Solicitação": "14/12/2026",
  "Nome": "Maria Aparecida da Silva",
  "Email": "maria@email.com",
  "Telefone": "(92) 90000-0000",
  "CPF": "008.179.090-28",
  "RG": "1234567",
  "Data de Nascimento": "31/05/1985",
  "CEP": "69000-000",
  "Endereço": "Rua Major Gabriel, 1771, Centro",
  "Curso de Pós Graduação": "PÓS EM DIREITO POLICIAL",
  "Tipo de Solicitação de Certificado": "CERTIFICADO DIGITAL",
  "Data de Início do Curso": "10/01/2026",
  "Data de Conclusão": "10/12/2026",
  "SOLICITAÇÃO DE TCC": "NÃO DESEJO CURSAR O TCC"
}
```

O CEP pode vir vazio, porque é opcional.

## Mudar textos ou cursos

Tudo fica em `index.html`.

- **Para adicionar um curso,** copie uma linha `<option>PÓS EM ...</option>` dentro do campo `curso` e troque o texto.
- **Atenção:** o texto da opção é exatamente o que vai para a planilha.
- **A mensagem que aparece depois do envio** está no fim do `index.html`, no bloco `tela-sucesso`.
