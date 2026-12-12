from AudioSeprator import get_audio
from transcribe import transcribe_audio
from audio_processing import processing_audio
from Rag.database import store_data
from Rag.text_spliting import text_spliter
from Rag.embedding import create_embedding

audio_path = get_audio("https://youtu.be/q90cWKfItQU")

audio_chunks = processing_audio(audio_path)

transcript = ""

for ac in audio_chunks:
    transcript += transcribe_audio(ac)

chunks = text_spliter(transcript)

embedding = create_embedding(chunks)
    
           
store_data(chunks , embedding)

