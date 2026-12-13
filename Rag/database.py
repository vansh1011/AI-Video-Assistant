import os

import psycopg
from dotenv import load_dotenv

load_dotenv()

collection_name = "video_transcript"
ready = False


def connect():
    global ready
    connection = psycopg.connect(os.environ["DATABASE_URL"])
    if not ready:
        with connection.transaction():
            connection.execute("CREATE EXTENSION IF NOT EXISTS vector")
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS transcript_chunks (
                    collection TEXT NOT NULL,
                    chunk_number INTEGER NOT NULL,
                    content TEXT NOT NULL,
                    embedding VECTOR NOT NULL,
                    PRIMARY KEY (collection, chunk_number)
                )
                """
            )
        ready = True
    return connection


def to_vector(values):
    return "[" + ",".join(str(float(value)) for value in values) + "]"


def store_data(chunks, embedding):
    with connect() as connection:
        connection.execute("DELETE FROM transcript_chunks WHERE collection = %s", (collection_name,))
        with connection.cursor() as cursor:
            cursor.executemany(
                "INSERT INTO transcript_chunks VALUES (%s, %s, %s, %s::vector)",
                [
                    (collection_name, number, chunk, to_vector(vector))
                    for number, (chunk, vector) in enumerate(zip(chunks, embedding))
                ],
            )


def search_data(question_embedding):
    with connect() as connection:
        rows = connection.execute(
            "SELECT content FROM transcript_chunks WHERE collection = %s ORDER BY embedding <-> %s::vector LIMIT 4",
            (collection_name, to_vector(question_embedding)),
        ).fetchall()
    return {"documents": [[row[0] for row in rows]]}


def has_data(name):
    with connect() as connection:
        query = "SELECT 1 FROM transcript_chunks WHERE collection = %s LIMIT 1"
        return connection.execute(query, (name,)).fetchone() is not None


def delete_data(name):
    with connect() as connection:
        connection.execute("DELETE FROM transcript_chunks WHERE collection = %s", (name,))
