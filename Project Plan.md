# Financial Concept Navigator MVP - Project Plan

## 1. Overview
Build a modular learning platform integrated into a client portal, featuring a Knowledge Graph and RAG system for personalized financial education.

## 2. MVP Scope
- **Frontend**: Single-page application with concept search, explanation display, and multi-modal assets.
- **Backend**: REST API serving concept explanations, user profile, and mock RAG.
- **Knowledge Base**: Static JSON of financial concepts with metadata (complexity, links).
- **Personalization**: Basic user profile with complexity level and portfolio relevance (mock).
- **AI Core**: Simulated RAG using keyword matching; later integrate OpenAI.

## 3. Tech Stack
### Frontend
- React 18 + TypeScript
- Vite for build tool
- Tailwind CSS for styling
- Axios for API calls

### Backend
- Node.js + Express
- TypeScript
- REST API
- Mock database (JSON files)

### AI/ML
- OpenAI API (optional for MVP)
- Vector DB simulation (in-memory)

### DevOps
- Git for version control
- Docker (optional)
- Deployment: Vercel (frontend), Railway/Render (backend)

## 4. Milestones
1. **Week 1**: Project setup, basic frontend and backend.
2. **Week 2**: Implement concept search and explanation display.
3. **Week 3**: Add user profile and personalization.
4. **Week 4**: Integrate mock RAG, improve UI, testing.
5. **Week 5**: Deploy and gather feedback.

## 5. File Structure
```
financial-concept-navigator/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── data/ (knowledge base JSON)
│   │   └── index.ts
│   ├── package.json
│   └── tsconfig.json
├── docs/
│   └── spec.md
└── README.md
```

## 6. Next Steps
- Initialize Git repository.
- Create frontend and backend projects.
- Implement basic UI with concept search.
- Build API endpoint for concept retrieval.
- Add mock data and personalization logic.
