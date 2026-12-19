# CRM Nyck

CRM pessoal para organizar empresas e oportunidades comerciais.

## Requisitos
- Node.js
- PostgreSQL

## Banco de dados
1. Crie um banco chamado `crm_nyck` no PostgreSQL.
2. Abra `backend/src/database/schema.sql`.
3. Conecte-se ao banco `crm_nyck` e execute o SQL de criação da tabela.

## Backend
No terminal:
```bash
cd backend
npm install
```
Copie `.env.example` para `.env` e preencha a senha do PostgreSQL.
Depois:
```bash
npm run dev
```

## Frontend
Em outro terminal:
```bash
cd frontend
npm install
npm run dev
```
Abra o endereço mostrado pelo Vite, normalmente http://localhost:5173.

O projeto é um ponto de partida. Integrações com IA, pesquisa de empresas, WhatsApp, autenticação e hospedagem ainda precisam ser desenvolvidas.
