from sentence_transformers import SentenceTransformer

model = SentenceTransformer(
        "sentence-transformers/all-MiniLM-L6-v2"
)


def create_embedding(chunks:list):
    
    embedding = model.encode(
        chunks,
        batch_size=6,
        show_progress_bar=True
        )

    return embedding

def question_embedding(question):
    
    embedding = model.encode(
        question
    )
    
    return embedding