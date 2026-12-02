# 🎮 GameMatch AI — Recomendador Inteligente de Jogos

Aplicação web **100% estática** (sem necessidade de backend) construída com **DaisyUI v5**, **Tailwind CSS v4** e **JavaScript puro** no navegador. O projeto coleta um perfil rápido e contextual do usuário para recomendar **3 jogos sob medida** usando a **Groq API**, enriquecendo cada recomendação com capa, resumo e metadados reais via **Wikipedia REST API** (e **RAWG API** opcional).

---

## ✨ Funcionalidades Principais

### 1. Formulário Contextual Simples e Revelador
- **Nome e Idade**: Personaliza a experiência e garante respeito rigoroso à classificação indicativa.
- **Vibe do Momento (Múltipla Escolha)**: *Relaxar sem estresse*, *História imersiva*, *Desafio intenso*, *Jogar com amigos*, *Estratégia & Raciocínio*, *Exploração & Descoberta* — com destaque visual e contador dinâmico.
- **Gêneros Preferidos (Múltipla Escolha)**: RPG, Ação & Aventura, Tiro/FPS, Indie/Plataforma, Estratégia/Simulação, Terror/Suspense, Corrida/Esportes e Puzzle.
- **Onde Você Joga? (Plataformas)**: Filtro multi-seleção para PC, PlayStation, Xbox, Nintendo Switch e Mobile.
- **Tempo Livre & Trilogia/Franquia Favorita**: Calibra a duração ideal dos jogos e identifica referências de estilo.
- **Texto Livre sobre Você**: Campo aberto analisado pela IA para capturar nuances de humor, rotina e preferências pessoais.

### 2. Curadoria via Groq API + Detalhes Reais das Obras
- Integração direta no navegador com `https://api.groq.com/openai/v1/chat/completions` utilizando o modelo **`qwen/qwen3.8-27b`** em modo JSON estruturado.
- Busca paralela (`Promise.all`) de capas, resumos e links reais na **Wikipedia REST API (PT-BR / EN)** sem necessidade de chave adicional, com suporte opcional à **RAWG API** para notas Metacritic, plataformas e datas de lançamento.

### 3. Sistema de Listas Personalizadas (`localStorage`)
- **🎮 Já joguei**: Registra títulos que você já conhece.
- **👍 Gostei**: Serve como referência positiva para a IA; jogos marcados como **Já joguei + Gostei** podem continuar sendo recomendados.
- **👎 Não gostei**: **Proibição absoluta** — nunca são recomendados pela IA e também são filtrados no navegador.
- **🔖 Quero jogar**: Lista de desejos para salvar recomendações futuras.
- Gerenciamento direto pelos botões de cada card ou pelo modal **📚 Minhas Listas** na barra superior (incluindo adição manual de jogos).

### 4. Troca Rápida (Reroll), Detalhes, Histórico e Compartilhamento
- **🔄 Trocar / 🎲 Outras 3 opções**: Substitui apenas 1 card específico ou sorteia uma nova trinca sem repetir jogos já exibidos na sessão.
- **🔎 Detalhes da Obra**: Modal com capa ampliada, resumo completo, badges e atalhos diretos para **Trailer no YouTube** e **busca na Steam**.
- **🕒 Histórico**: Salva automaticamente as últimas 5 sessões de recomendação no `localStorage` para consulta offline.
- **📤 Copiar Resumo**: Copia os 3 jogos recomendados, `% Match` e justificativas para a área de transferência com notificação `toast` do DaisyUI.
- **🎨 Seletor de Temas DaisyUI**: 7 temas disponíveis (`dark`, `night`, `synthwave`, `cyberpunk`, `dracula`, `retro`, `emerald`) salvos automaticamente.

---

## 🛠️ Tecnologias Utilizadas

| Camada | Tecnologia |
| :--- | :--- |
| **Interface & Componentes** | [DaisyUI v5](https://daisyui.com/) + [Tailwind CSS v4](https://tailwindcss.com/) (via CDN) |
| **Lógica & Estado** | JavaScript (ES6+, `Fetch API`, `Promise.all`, `localStorage`) |
| **Inteligência Artificial** | [Groq API](https://console.groq.com/) (`qwen/qwen3.8-27b`) |
| **Dados dos Jogos** | [Wikipedia REST API](https://pt.wikipedia.org/api/rest_v1/) (padrão, sem chave) e [RAWG API](https://rawg.io/apidocs) (opcional) |

---

## 📁 Estrutura do Projeto

```text
Aula-10/
├── index.html    # Estrutura da página, formulário, modais e componentes DaisyUI v5
├── style.css     # Animações de entrada e reforços visuais de seleção
├── java.js       # Integração Groq/Wikipedia/RAWG, listas, histórico, reroll e UI
└── README.md     # Documentação do projeto
```

---

## 🚀 Como Executar e Configurar

Como o projeto é **100% estático**, não é necessário instalar dependências (`npm install`) nem iniciar um servidor backend.

1. **Abra o projeto**:
   - Use a extensão **Live Server** no VS Code sobre o arquivo `index.html`, **ou** abra `index.html` diretamente no navegador.
2. **Configure sua Groq API Key**:
   - Crie uma chave gratuita em [console.groq.com/keys](https://console.groq.com/keys).
   - Na barra superior do site, clique em **🔑 API Key**, cole sua chave (`gsk_...`) e clique em **Salvar Chaves**.
   - *(Opcional)* Se desejar notas do Metacritic e catálogo multiplataforma ainda mais completo, adicione também uma chave gratuita da [RAWG API](https://rawg.io/apidocs).
   - Suas chaves ficam armazenadas **exclusivamente no `localStorage` do seu navegador**.
3. **Preencha seu perfil** e clique em **Recomendar 3 Jogos 🚀**!

---

## 🔒 Privacidade e Segurança

- Todos os dados (perfil, histórico, listas e chaves de API) permanecem no navegador do usuário via `localStorage`.
- Por ser uma aplicação estática para fins educacionais/pessoais, recomenda-se não publicar chaves privadas em repositórios públicos.
