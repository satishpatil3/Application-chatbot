# Application Knowledge Chatbot

Full-stack RAG (Retrieval-Augmented Generation) knowledge-base chatbot built with **React + TypeScript + Vite + Tailwind CSS** on the client and **Node.js + Express + TypeScript + MongoDB + ChromaDB + Transformers.js + Gemini** on the server.

---

## 1. Server Folder Structure (`server/src/`)

Every folder in `server/src/` is actively used by the application:

| Folder | Purpose | Files & Responsibilities |
| --- | --- | --- |
| `config/` | Database & vector store connections | `db.ts` connects to MongoDB using `MONGODB_URI`. `chroma.ts` connects to ChromaDB (`localhost:8000`) and manages the `application_documents` collection. |
| `models/` | Mongoose schemas & MongoDB models | `User.ts` (accounts & `admin`/`user` roles), `Document.ts` (uploaded file metadata & extracted text), `Chunk.ts` (chunk text & 384-dim vectors), `Conversation.ts` (chat threads per user), `Message.ts` (chat messages & source references). |
| `validators/` | Zod request validation | `auth.validator.ts` validates signup (`name`, `email`, `password` min 8 chars) and login payloads. |
| `middleware/` | Auth & file upload guards | `auth.middleware.ts` verifies JWT Bearer tokens (`authenticateToken`) and enforces roles (`authorizeRoles`). `upload.middleware.ts` configures Multer memory storage with a 5 MB limit for `.txt`, `.md`, and `.docx`. |
| `services/` | Core RAG & NLP pipeline | `chunking.service.ts` splits text via LangChain `RecursiveCharacterTextSplitter` (1000 chars, 200 overlap). `embedding.service.ts` loads `Xenova/all-MiniLM-L6-v2` via Transformers.js to generate 384-dim embeddings locally. `vectorSearch.service.ts` queries ChromaDB for top-K similar chunks. `rag.service.ts` builds a grounded prompt and calls Gemini (`@google/genai`). |
| `controllers/` | Route handlers | `auth.controller.ts` (`signup`, `login`), `document.controller.ts` (`uploadDocument`, `getDocuments`, `processDocument`), `chat.controller.ts` (`sendMessage`, `getConversations`, `getConversationMessages`, `deleteConversation`). |
| `routes/` | Express routers | `auth.routes.ts` (`/api/auth`), `document.routes.ts` (`/api/documents`), `chat.routes.ts` (`/api/chat`), `conversation.routes.ts` (`/api/conversations`). |
| `scripts/` | CLI utility scripts | `createAdmin.ts` seeds an initial admin account using `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `.env` (`npm run create-admin`). |
| `app.ts` | Server entry point | Configures CORS, JSON parsing, mounts all API routes, connects MongoDB + ChromaDB, and starts Express on `PORT` (default `8080`). |

---

## 2. Client Folder Structure (`client/src/`)

Every folder in `client/src/` is actively used by the application:

| Folder | Purpose | Files & Responsibilities |
| --- | --- | --- |
| `types/` | TypeScript interfaces | `document.types.ts` (documents, upload/process responses) and `chat.types.ts` (messages, citations, conversations). |
| `services/` | Axios API clients | `api.ts` configures the Axios instance (`VITE_API_BASE_URL` or `http://localhost:8080/api`) and attaches the JWT `Authorization` header. `auth.service.ts`, `document.service.ts`, and `chat.service.ts` wrap all backend endpoints. |
| `context/` | Global auth state | `AuthContext.tsx` defines the context type; `AuthProvider.tsx` verifies the stored JWT via `GET /api/auth/me` on startup and exposes `login`/`logout`. |
| `hooks/` | Custom React hooks | `useAuth.ts` provides typed access to `AuthContext`. |
| `components/common/` | Shared UI & routing guards | `ProtectedRoute.tsx` blocks unauthenticated users and enforces `allowedRoles` (`admin` or `user`). `Loader.tsx` renders loading spinners. |
| `components/layout/` | Chat layout components | `Sidebar.tsx` displays conversation history, new chat, delete chat, user info, and logout. `ChatHeader.tsx` toggles the sidebar and shows the header bar. |
| `components/chat/` | Chat UI components | `ChatMessages.tsx` renders messages, loading indicator, suggested prompts, and expandable source citations. `ChatInput.tsx` handles message input and Enter-to-send. |
| `pages/auth/` | Authentication pages | `LoginPage.tsx` and `SignupPage.tsx` handle sign-in/sign-up, Zod error display, and role-based redirects. |
| `pages/admin/` | Admin dashboard | `AdminPage.tsx` provides drag-and-drop document upload (`.txt`, `.md`, `.docx`), progress bar, document search/filtering, and **Process Embeddings**. |
| `pages/user/` | User chat page | `ChatPage.tsx` manages active conversations, message history, and RAG question/answer flow. |
| `App.tsx` & `main.tsx` | App bootstrap & routing | Configures `BrowserRouter` routes (`/login`, `/signup`, `/chat`, `/admin`) and mounts `AuthProvider`. |

---

## 3. API Endpoints

- **Auth (`/api/auth`)**
  - `POST /api/auth/signup` — Public user registration (always creates `user` role)
  - `POST /api/auth/login` — User/Admin login, returns JWT + user profile
  - `GET /api/auth/me` — Verify JWT and return `{ userId, role }`
- **Admin Documents (`/api/documents`)** *(Admin role required)*
  - `POST /api/documents/upload` — Upload `.txt`, `.md`, or `.docx` (max 5 MB) and extract text
  - `GET /api/documents` — List all uploaded documents
  - `POST /api/documents/:id/process` — Split into chunks, generate embeddings, save to MongoDB & ChromaDB
- **User Chat & History (`/api/chat`, `/api/conversations`)** *(Authenticated user)*
  - `POST /api/chat` — Ask a question, run RAG retrieval + Gemini generation, save messages & return citations
  - `GET /api/conversations` — List the authenticated user's conversations
  - `GET /api/conversations/:id/messages` — Fetch messages for a user-owned conversation
  - `DELETE /api/conversations/:id` — Delete a user-owned conversation and its messages

---

## 4. End-to-End Project Flow

```text
1. Authentication Flow
   User/Admin submits Login or Signup
     -> Server validates with Zod, verifies bcrypt hash, signs JWT (1d)
     -> Client stores token & user in localStorage
     -> ProtectedRoute routes "admin" -> /admin and "user" -> /chat

2. Admin Document Ingestion Flow
   Admin uploads .txt / .md / .docx on /admin
     -> Multer validates extension & size (<= 5 MB)
     -> Server extracts text (UTF-8 or Mammoth for DOCX) and saves Document (status: "pending")
   Admin clicks "Process Embeddings"
     -> Server splits text via LangChain (1000 chars, 200 overlap)
     -> Transformers.js (all-MiniLM-L6-v2) generates 384-dim embeddings
     -> Chunks saved in MongoDB & upserted into ChromaDB ("application_documents")
     -> Document status updated to "processed"

3. User RAG Chat Flow
   Normal user asks a question on /chat
     -> POST /api/chat creates or loads Conversation and saves user Message
     -> vectorSearch.service embeds the question and queries ChromaDB for top 5 chunks
     -> rag.service builds a strict grounded prompt with the retrieved chunks
     -> Gemini generates an answer citing [Source N] only from the provided context
     -> Assistant Message + source document metadata saved in MongoDB
     -> Client renders the answer and expandable source citations
```

---

## 5. Running Locally

1. **ChromaDB** running on `localhost:8000`
2. **Backend (`server/`)**:
   - Configure `.env` (`MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, optional `GEMINI_MODEL`, `PORT`)
   - Create an admin user: `npm run create-admin`
   - Start dev server: `npm run dev`
3. **Frontend (`client/`)**:
   - Start Vite dev server: `npm run dev` (runs on `http://localhost:5173`)
