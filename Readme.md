# AI Video Assistant 

An AI-powered video understanding application that lets users interact with video content through natural-language questions. Instead of watching an entire video to find a specific piece of information, users can ask questions and retrieve relevant answers from the video's transcript using **Retrieval-Augmented Generation (RAG)**.

The project transforms video content into searchable knowledge by combining audio processing, speech recognition, text embeddings, and vector-based semantic search.

##  Key Features

- 🎙️ Speech-to-text transcription of video audio
- 🔍 Semantic search over the transcript
- 💬 Natural-language questions and answers about the video

## 🧠 How It Works

```mermaid
flowchart LR
    A[Video] --> B[Transcription<br/>Groq Whisper]
    B --> C[Text Chunks]
    C --> D[Gemini Embeddings]
    D --> E[(Vector Store)]
    F[Your Question] --> G[Retrieval]
    E --> G
    G --> H[LLM Answer]
```

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Language | Python |
| Orchestration | LangChain |
| Transcription | Groq Whisper |
| Embeddings | Google Gemini |
| Vector store | ChromaDB |

## 🚀 Getting Started

### Prerequisites

- Python 3.10 or newer
- A Groq API key
- A Google Gemini API key

### Installation

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

On Windows, activate with `venv\Scripts\activate`.

### Environment Variables

Create a `.env` file in the project root:

```env
GROQ_API_KEY=your_groq_key
GOOGLE_API_KEY=your_gemini_key
```

### Run

```bash
python <your-entry-file>.py
```

## 🗺️ Roadmap

- [ ] Web interface
- [ ] Online deployment with vectors stored in Neon
- [ ] Improved features and security

## 👤 Author

**Vansh Parmar**
