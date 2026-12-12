from langchain.chat_models import init_chat_model
from dotenv import load_dotenv

load_dotenv()


llm = init_chat_model(
    "openai/gpt-oss-20b",
    model_provider="groq",
    temperature=0
    )

def genrate_answer(question , context):
    
    prompt = f"""
    You are an AI video assistant.

    Answer the user's question using only the
    information provided in the video transcript.

    If the answer is not available in the transcript,
    clearly say that you could not find the answer.

    Video transcript:
    {context}

    User question:
    {question}
    """
    
    response = llm.invoke(prompt)
    return response.content

