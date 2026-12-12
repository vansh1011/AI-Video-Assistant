# AI Video Assistant 

An AI-powered video understanding application that lets users interact with video content through natural-language questions. Instead of watching an entire video to find a specific piece of information, users can ask questions and retrieve relevant answers from the video's transcript using **Retrieval-Augmented Generation (RAG)**.

The project transforms video content into searchable knowledge by combining audio processing, speech recognition, text embeddings, and vector-based semantic search.

##  Key Features

- **YouTube Audio Extraction:** Extract audio from YouTube videos using `yt-dlp` and FFmpeg.
- **Audio Preprocessing:** Convert audio into mono, 16 kHz WAV format for efficient speech recognition.
- **Audio Chunking:** Divide long audio files into smaller 10-minute segments to make transcription manageable.
- **Speech-to-Text:** Generate transcripts locally using `faster-whisper`.
- **Intelligent Text Chunking:** Split transcripts into smaller, overlapping text chunks using LangChain's `RecursiveCharacterTextSplitter`.
- **Vector Embeddings:** Convert transcript chunks into 384-dimensional vector representations using Hugging Face's `all-MiniLM-L6-v2`.
- **Vector Database:** Store transcript chunks, embeddings, and associated metadata in ChromaDB.
- **Semantic Search:** Retrieve relevant transcript segments based on the meaning of a user's question rather than relying only on keyword matching.

##  Tech Stack

| Technology | Purpose |
|---|---|
| Python | Core application logic |
| yt-dlp | YouTube audio extraction |
| FFmpeg | Audio conversion and processing |
| Librosa | Audio preprocessing and resampling |
| SoundFile | Reading and writing audio files |
| faster-whisper | Local speech recognition |
| LangChain | Transcript text splitting |
| Hugging Face | Text embedding model |
| Sentence Transformers | Generating text embeddings |
| ChromaDB | Vector storage and semantic retrieval |

##  How It Works

The application follows a multi-stage processing pipeline:

1. **Audio Extraction:** Retrieves audio from a YouTube video.
2. **Audio Processing:** Converts the audio into a standardized format and splits it into manageable segments.
3. **Transcription:** Processes each audio segment using a locally running Whisper model and combines the resulting transcripts.
4. **Text Splitting:** Divides the complete transcript into smaller chunks with overlapping context.
5. **Embedding Generation:** Generates vector embeddings for each transcript chunk using `all-MiniLM-L6-v2`.
6. **Vector Storage:** Stores the original text, corresponding embeddings, and metadata in ChromaDB.
7. **Semantic Retrieval:** Converts a user's question into an embedding and searches ChromaDB for the most relevant transcript chunks.

##  RAG Architecture

The project uses a Retrieval-Augmented Generation (RAG) approach.

Rather than passing an entire video transcript to an LLM, the system retrieves only the transcript segments relevant to the user's question. These retrieved segments can then serve as context for generating grounded answers.

**Current implementation:** Audio extraction, preprocessing, transcription, text chunking, embedding generation, and ChromaDB storage, with semantic retrieval being developed.

##  Project Objective

The goal is to build a practical video-understanding system that makes long-form video content easier to search, explore, and understand through natural-language interaction.