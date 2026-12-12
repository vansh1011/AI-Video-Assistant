import yt_dlp
import os
from audio_processing import processing_audio

os.makedirs("downloads", exist_ok=True)


ydl_opts = {
    
    "format" : "bestaudio/best",
    "outtmpl" : "downloads/%(title)s.%(ext)s",
    "postprocessors" : [{
        
        "key" : "FFmpegExtractAudio",
        "preferredcodec" : "wav",
        
    }]
    
}

def get_audio(url : str):
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:

                info = ydl.extract_info(url , download=True)
                audio_path = ydl.prepare_filename(info)
                audio_path = os.path.splitext(audio_path)[0] + ".wav"

    
    except Exception as e:
        print(f"Error: {e}")


        
audio_path = get_audio("https://youtu.be/xlYJhtL0qbQ")


if audio_path:
    processing_audio(audio_path)