from Rag.database import search_data
from Rag.embedding import question_embedding

question = "What is the topic of this video ?"

question_embedding = question_embedding(question)


print("Model loaded!")

print("Testing semantic search...")

results = search_data(question_embedding)

print("Search results:")
print(results["documents"])