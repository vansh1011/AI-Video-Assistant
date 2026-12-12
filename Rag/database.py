import chromadb

client = chromadb.PersistentClient()
collection = client.get_or_create_collection(
    name="video_transcript"

)

def store_data(chunks,embedding):
    collection.add(
        ids=[f"chunk_{i}" for i in range(len(chunks))],
        documents = chunks,
        embeddings=embedding.tolist(),
        metadatas=[{f"chunk_number : {i}"} for i in range(len(chunks))],

    )
    