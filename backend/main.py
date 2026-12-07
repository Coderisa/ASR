from fastapi import FastAPI
from pydantic import BaseModel
from ragmill import RAGEngine
from ragmill.embeddings import EmbeddingModel
from ragmill.vector_store import VectorStore
from ragmill.chat import generate_answer
import os

app = FastAPI()

# --- Setup (Sirf ek baar chalega) ---
# Yeh ensure karta hai ki model aur store baar-baar load na hon
model = EmbeddingModel()
store = VectorStore("my_store.db") # Yeh file backend folder mein banegi

# --- 1. Ek Baar Documents Ingest Karne Ke Liye Function ---
def ingest_documents(folder_path: str):
    # Sync use karein taaki baar-baar chalane par duplicate na ho
    from ragmill.sync import sync_directory
    engine = RAGEngine()
    result = sync_directory(folder_path, engine, model, store)
    print(f"Sync result: {result}")
    return result

# --- 2. User Ke Sawal Ka Jawab Dene Ke Liye API Endpoint ---
class ChatRequest(BaseModel):
    query: str

@app.post("/api/chat")
async def chat_with_docs(request: ChatRequest):
    # 1. Sawal ka embedding banayein
    query_vec = model.embed([request.query])[0]
    
    # 2. Store mein search karein
    results = store.search(query_vec, top_k=3)
    
    # 3. RAGMill ke local chat model se grounded answer generate karein
    answer = generate_answer(request.query, results)
    
    return {"answer": answer, "sources": results}

# --- 3. (Optional) Admin endpoint jo sirf aap documents upload karne ke liye use karenge ---
@app.post("/api/admin/ingest")
async def admin_ingest():
    # Yahan apne documents ka path dein (jaise "./cdac_docs")
    result = ingest_documents("./cdac_docs")
    return {"status": "success", "details": result}

@app.get("/")
def read_root():
    return {"message": "RAG Backend is running. Use /api/chat to ask questions."}