
from Rag.database import search_data
from Rag.embedding import create_embedding , question_embedding
from Rag.llm import genrate_answer

def ask_question(question):


    question_embedding = question_embedding(question)

 
    results = search_data(question_embedding)


    documents = results["documents"][0]

 
    context = "\n\n".join(documents)


    answer = genrate_answer(question, context)

    return answer