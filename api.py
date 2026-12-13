import importlib
import os
import threading
from concurrent.futures import ThreadPoolExecutor

from fastapi import FastAPI, HTTPException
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

app = FastAPI()
jobs = {}
worker = ThreadPoolExecutor(max_workers=1)
collection_lock = threading.Lock()


class ProcessRequest(BaseModel):
    video_id: str
    url: str


class AskRequest(BaseModel):
    video_id: str
    question: str


def collection_name(video_id):
    return f"video_{video_id.replace('-', '')}"


def drop_collection(video_id):
    with collection_lock:
        try:
            database.client.delete_collection(collection_name(video_id))
        except Exception:
            pass


def update_job(video_id, **changes):
    jobs[video_id] = {**jobs.get(video_id, {}), **changes}


def run_pipeline(video_id, url):
    try:
        update_job(video_id, status="downloading")
        audio_path = audio_source.get_audio(url)
        if not audio_path:
            raise RuntimeError("The audio could not be downloaded. Check the link and try again.")

        title = os.path.splitext(os.path.basename(audio_path))[0]
        update_job(video_id, status="preparing", title=title)
        audio_chunks = audio_processing.processing_audio(audio_path)

        transcript = ""
        for index, audio_chunk in enumerate(audio_chunks):
            update_job(video_id, status="transcribing", done=index, total=len(audio_chunks))
            transcript += transcription.transcribe_audio(audio_chunk)

        update_job(video_id, status="indexing")
        chunks = splitting.text_spliter(transcript)
        if not chunks:
            raise RuntimeError("No speech was found in this video.")
        embedding = embedding_module.create_embedding(chunks)

        drop_collection(video_id)
        with collection_lock:
            database.collection = database.client.get_or_create_collection(name=collection_name(video_id))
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
        try:
            database.collection = database.client.get_collection(name=collection_name(request.video_id))
        except Exception:
            raise HTTPException(status_code=404, detail="This video is not indexed. Add it again.")
        try:
            answer = retrieval.ask_question(request.question)
        except Exception as error:
            raise HTTPException(status_code=502, detail=f"The answer could not be generated: {error}")
    return {"answer": answer}


@app.delete("/videos/{video_id}", status_code=204)
def remove(video_id: str):
    jobs.pop(video_id, None)
    drop_collection(video_id)
