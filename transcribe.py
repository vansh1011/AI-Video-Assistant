# # from  langchain.chat_models import init_chat_model
# # from dotenv import load_dotenv
# from faster_whisper import WhisperModel
# import os
# # load_dotenv()



# model_path = "models"

# if os.path.exists(model_path) and os.listdir(model_path):
#     print("Model already downloaded. Loading...")
# else:
#     print("Model not found. Downloading...")

# model = WhisperModel(
#     "small",
#     device="cpu",
#     compute_type="int8",
#     download_root=model_path
# )

# def transcribe_audio(audio_path:str):
    
#     segments , info = model.transcribe(
#         audio_path,
#         language='en',
#         task="translate",
#         beam_size=5,
        
#     )
    
#     print("detected language", info.language)

#     transcribe = ""

#     for segment in segments:
#         transcribe += segment.text
        
    
#     return transcribe
import os

from dotenv import load_dotenv
from groq import Groq
from langchain_core.runnables import RunnableLambda

load_dotenv()

client = Groq()


def translate_audio(audio_path: str):
    with open(audio_path, "rb") as file:
        result = client.audio.translations.create(
            file=(os.path.basename(audio_path), file.read()),
            model="whisper-large-v3",
            temperature=0,
        )
    return result.text


transcriber = RunnableLambda(translate_audio).with_retry(stop_after_attempt=3)


def transcribe_audio(audio_path: str):
    return transcriber.invoke(audio_path)