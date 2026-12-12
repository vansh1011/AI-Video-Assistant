import soundfile as sf
import librosa
import os

def processing_audio(input_file) -> list : 
    print("%"*50)
    audio , sr = librosa.load(
        input_file,
        sr=16000,
        mono=True
        
    )
    
    chunk_time= 10*60 # 600 seconds
    chunk_size = chunk_time * sr
    output_dir = "downloads/chunks"
    os.makedirs(output_dir , exist_ok=True)
    
    audio_list = []
    
    for i in range(0 , len(audio) , chunk_size):
        
        chunk = audio[i:i+chunk_size]
        chunk_num = i// chunk_size
        
        output_path = os.path.join(output_dir , f"chunk_{chunk_num}.wav")
        print("%"*50)
        sf.write(
            output_path , chunk , sr
        )
        audio_list.append(output_path)
        
    return audio_list

        
        
        
        
