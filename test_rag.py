from Rag.retriever import ask_question

question = "What are the seven AI skills discussed in the video?"

answer = ask_question(question)

print("\nAI Assistant:")
print(answer)