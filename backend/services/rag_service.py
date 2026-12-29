from typing import List, Optional
from config import get_settings

settings = get_settings()


class RAGService:
    def __init__(self):
        self.client = None
        self.collection = None
        self.embedder = None
        if settings.RAG_ENABLED:
            self._initialize()

    def _initialize(self):
        try:
            import chromadb
            from sentence_transformers import SentenceTransformer

            self.client = chromadb.PersistentClient(path=settings.CHROMA_PERSIST_DIR)
            self.collection = self.client.get_or_create_collection("codeforge_projects")
            self.embedder = SentenceTransformer("all-MiniLM-L6-v2")
            print("RAG initialized successfully.")
        except Exception as e:
            print(f"RAG init warning: {e}")
            self.client = None
            self.collection = None
            self.embedder = None

    def is_available(self) -> bool:
        return self.embedder is not None and self.collection is not None

    def index_files(self, project_id: int, files: List[dict]) -> bool:
        """Index multiple files for a project."""
        if not self.is_available():
            return False

        try:
            for file in files:
                content = file.get("content", "")[:2000]
                file_path = file.get("path", "unknown")
                language = file.get("language", "unknown")

                embedding = self.embedder.encode(content).tolist()

                # Use unique ID: project_id + file_path
                file_id = f"{project_id}_{file_path}"

                # Upsert: updates if exists, adds if new
                self.collection.upsert(
                    embeddings=[embedding],
                    documents=[content],
                    metadatas=[{
                        "project_id": project_id,
                        "file_path": file_path,
                        "language": language,
                    }],
                    ids=[file_id],
                )

            return True
        except Exception as e:
            print(f"RAG indexing error: {e}")
            return False

    def retrieve_context(self, code: str, project_id: Optional[int] = None, top_k: int = 5) -> tuple:
        """Retrieve related files for the given code."""
        if not self.is_available():
            return "", []

        try:
            query_embedding = self.embedder.encode(code[:2000]).tolist()

            where_filter = {"project_id": project_id} if project_id else None

            results = self.collection.query(
                query_embeddings=[query_embedding],
                n_results=top_k,
                where=where_filter,
            )

            documents = results.get("documents", [[]])[0]
            metadatas = results.get("metadatas", [[]])[0]

            if not documents:
                return "", []

            context_parts = []
            context_files = []

            for doc, meta in zip(documents, metadatas):
                file_path = meta.get("file_path", "unknown")
                context_parts.append(f"--- File: {file_path} ---\n{doc}")
                context_files.append(file_path)

            context = "\n\n".join(context_parts)
            return context, context_files

        except Exception as e:
            print(f"RAG retrieval error: {e}")
            return "", []

    def delete_project(self, project_id: int) -> bool:
        """Delete all files for a project."""
        if not self.is_available():
            return False
        try:
            results = self.collection.get(where={"project_id": project_id})
            ids = results.get("ids", [])
            if ids:
                self.collection.delete(ids=ids)
            return True
        except Exception as e:
            print(f"RAG delete error: {e}")
            return False

    def get_project_files(self, project_id: int) -> List[str]:
        """Get list of indexed files for a project."""
        if not self.is_available():
            return []
        try:
            results = self.collection.get(where={"project_id": project_id})
            metadatas = results.get("metadatas", [])
            return [m.get("file_path", "") for m in metadatas]
        except Exception:
            return []


rag_service = RAGService()