from langchain_text_splitters import RecursiveCharacterTextSplitter

def text_spliter(transcript:str)->list:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size = 1800,
        chunk_overlap = 200,
        separators=["\n\n" , "\n" , " " , ""]

    )
    
    chunk = splitter.split_text(transcript)
    
    return chunk



    