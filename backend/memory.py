import chromadb
from sentence_transformers import SentenceTransformer
from pathlib import Path
from uuid import uuid4

model = SentenceTransformer(
    "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
)

DB_PATH = Path(__file__).parent / "vector_db"

client = chromadb.PersistentClient(
    path=str(DB_PATH)
)

collection = client.get_or_create_collection(
    name="airee_memory",
    metadata={"hnsw:space": "cosine"}
)


def save_memory(text: str):

    embedding = model.encode(text).tolist()

    collection.add(
        ids=[str(uuid4())],
        documents=[text],
        embeddings=[embedding]
    )


def search_memory(query: str, limit: int = 3):

    if collection.count() == 0:
        return []

    embedding = model.encode(query).tolist()

    results = collection.query(
        query_embeddings=[embedding],
        n_results=min(limit, collection.count()),
        include=["documents", "distances"]
    )

    memories = []

    for document, distance in zip(
        results["documents"][0],
        results["distances"][0]
    ):
        if distance <= 0.5:
            memories.append(document)

    return memories



if __name__ == "__main__":

    save_memory("My dream car is Porsche 911.")
    save_memory("I am learning Data Science.")
    save_memory("I study at Chandigarh University.")

    results = search_memory(
        "Which car do I want to buy?",
        limit=1
    )

    print(results)