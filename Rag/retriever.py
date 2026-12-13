
from Rag.database import search_data
from Rag.embedding import  question_embedding
from Rag.llm import genrate_answer

def ask_question(question):


    question_embedding1 = question_embedding(question)

 
    results = search_data(question_embedding1)


    documents = results["documents"][0]

 
    context = "\n\n".join(documents)


    answer = genrate_answer(question, context)

    return answer