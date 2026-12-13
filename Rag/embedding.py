

from langchain_google_genai import GoogleGenerativeAIEmbeddings
from dotenv import load_dotenv

load_dotenv()

model = GoogleGenerativeAIEmbeddings(
    model="gemini-embedding-001"

)

def create_embedding(chunks:list):
    embedding = model.embed_documents(
        chunks,
        batch_size = 6
        
        )
    return embedding

def question_embedding(question):
    embedding = model.embed_query(question)
    return embedding

