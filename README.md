# ABADEUS SGEC

Projeto organizado a partir do frontend exportado do Figma Make.

## Pastas
- `frontend/`: projeto original React + TypeScript + Vite. Os arquivos originais foram preservados.
- `backend/`: estrutura inicial de API Node.js + Fastify.
- `database/`: local para guardar scripts e migrações SQL.

## Executar frontend

```bash
cd frontend
npm install
npm run dev
```

**Atenção:** o Vite exportado pelo Figma usa a porta **8443** por padrão.

## Executar backend

Em outro terminal:

```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

Teste: `http://localhost:3000/api/health`.

**Estado atual:** apenas a rota de saúde está implementada. O backend ainda não se conecta automaticamente ao banco e o frontend ainda usa seus dados de demonstração. A configuração do CORS usa `FRONTEND_URL` do `.env` (por padrão 8443); como o frontend atual usa a porta 8443, altere para `http://localhost:8443` antes de fazer chamadas à API.

Nunca envie um `.env` contendo senhas ou tokens ao GitHub.
