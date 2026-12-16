import hmac
import importlib
import json
import os
import re
import threading
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from google import genai
from pydantic import BaseModel


def load_module(*names):
    for name in names:
        try:
            return importlib.import_module(name)
        except ModuleNotFoundError as error:
            if error.name != name:
                raise
    raise ModuleNotFoundError(f"Could not find any of these modules: {', '.join(names)}")


audio_source = load_module("AudioSeperator", "AudioSeprator")
splitting = load_module("Rag.text_splitting", "Rag.text_spliting")
retrieval = load_module("Rag.retriever", "Rag.retervier")
database = load_module("Rag.database")
embedding_module = load_module("Rag.embedding")
audio_processing = load_module("audio_processing")
transcription = load_module("transcribe")

BLOCKED_MESSAGE = (
    "YouTube blocked our request because this demo runs on free hosting. "
    "You can still ask questions about the videos that are already added."
)
BLOCKED_SIGNS = ("sign in to confirm", "not a bot", "http error 429", "http error 403")


class DownloadLog:
    def __init__(self):
        self.errors = []

    def debug(self, message):
        pass

    def info(self, message):
        pass

    def warning(self, message):
        print(message)

    def error(self, message):
        self.errors.append(message)
        print(message)


download_log = DownloadLog()
audio_source.ydl_opts["logger"] = download_log

if os.getenv("RENDER") and not os.getenv("AI_KEY"):
    raise RuntimeError("Set AI_KEY before running online.")

app = FastAPI()
jobs = {}
worker = ThreadPoolExecutor(max_workers=1)
collection_lock = threading.Lock()


@app.middleware("http")
async def require_key(request: Request, call_next):
    expected = os.getenv("AI_KEY", "")
    received = request.headers.get("x-ai-key", "")
    if request.url.path != "/health" and expected and not hmac.compare_digest(received.encode(), expected.encode()):
        return JSONResponse({"detail": "The AI key is missing or wrong."}, status_code=401)
    return await call_next(request)


class ProcessRequest(BaseModel):
    video_id: str
    url: str


class AskRequest(BaseModel):
    video_id: str
    question: str


def collection_name(video_id):
    return f"video_{video_id.replace('-', '')}"


def update_job(video_id, **changes):
    jobs[video_id] = {**jobs.get(video_id, {}), **changes}


def watch_url(url):
    match = re.search(r"(?:youtu\.be/|[?&]v=|/shorts/|/live/|/embed/)([\w-]{11})", url)
    if not match:
        raise ValueError("That is not a YouTube video link.")
    return f"https://www.youtube.com/watch?v={match.group(1)}"


def video_title(url):
    query = urllib.parse.urlencode({"url": url, "format": "json"})
    try:
        with urllib.request.urlopen(f"https://www.youtube.com/oembed?{query}", timeout=10) as response:
            return json.load(response)["title"]
    except Exception:
        return None


def transcribe_from_link(url):
    client = genai.Client(api_key=os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"))
    interaction = client.interactions.create(
        model=os.getenv("GEMINI_VIDEO_MODEL", "gemini-3.8-flash"),
        input=[
            {
                "type": "text",
                "text": "Write down everything that is said in this video, from start to end, "
                "translated into English. Return only the spoken words as plain paragraphs. "
                "Do not summarize, and do not add headings, speaker names or timestamps.",
            },
            {"type": "video", "uri": url},
        ],
    )
    if interaction.status != "completed":
        raise RuntimeError("The video is too long to read from its link. Try a shorter one.")
    return (interaction.output_text or "").strip()


def transcribe_from_audio(video_id, audio_path):
    title = os.path.splitext(os.path.basename(audio_path))[0]
    update_job(video_id, status="preparing", title=title)
    audio_chunks = audio_processing.processing_audio(audio_path)

    transcript = ""
    for index, audio_chunk in enumerate(audio_chunks):
        update_job(video_id, status="transcribing", done=index, total=len(audio_chunks))
        transcript += transcription.transcribe_audio(audio_chunk)
    return transcript


def run_pipeline(video_id, url):
    try:
        update_job(video_id, status="downloading")
        download_log.errors.clear()
        audio_path = audio_source.get_audio(url)
        if audio_path:
            transcript = transcribe_from_audio(video_id, audio_path)
        else:
            details = " ".join(download_log.errors).lower()
            blocked = any(sign in details for sign in BLOCKED_SIGNS)
            link = watch_url(url)
            update_job(video_id, status="transcribing", title=video_title(link), done=0, total=0)
            try:
                transcript = transcribe_from_link(link)
            except Exception as error:
                print(f"Link transcription failed: {error}")
                if blocked:
                    raise RuntimeError(BLOCKED_MESSAGE)
                raise RuntimeError("The video could not be read. Check that it is public and try again.")

        update_job(video_id, status="indexing")
        chunks = splitting.text_spliter(transcript)
        if not chunks:
            raise RuntimeError("No speech was found in this video.")
        embedding = embedding_module.create_embedding(chunks)

        with collection_lock:
            database.collection_name = collection_name(video_id)
            database.store_data(chunks, embedding)

        update_job(video_id, status="ready", transcript=transcript)
    except Exception as error:
        update_job(video_id, status="failed", error=str(error))


@app.post("/process", status_code=202)
def process(request: ProcessRequest):
    jobs[request.video_id] = {"status": "queued"}
    worker.submit(run_pipeline, request.video_id, request.url)
    return jobs[request.video_id]


@app.get("/jobs/{video_id}")
def job(video_id: str):
    if video_id not in jobs:
        raise HTTPException(status_code=404, detail="Unknown job")
    return jobs[video_id]


@app.post("/ask")
def ask(request: AskRequest):
    with collection_lock:
        name = collection_name(request.video_id)
        if not database.has_data(name):
            raise HTTPException(status_code=404, detail="This video is not indexed. Add it again.")
        database.collection_name = name
        try:
            answer = retrieval.ask_question(request.question)
        except Exception as error:
            raise HTTPException(status_code=502, detail=f"The answer could not be generated: {error}")
    return {"answer": answer}


@app.delete("/videos/{video_id}", status_code=204)
def remove(video_id: str):
    jobs.pop(video_id, None)
    database.delete_data(collection_name(video_id))


@app.get("/health")
def health():
    return {"ok": True}