# backend/server.py
from fastapi import FastAPI, Depends, HTTPException, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlmodel import Session, SQLModel, select

import io
import torch
import librosa
from transformers import WhisperForConditionalGeneration, WhisperProcessor

from auth import (
    User,
    UserCreate,
    UserPublic,
    Token,
    engine,
    get_session,
    get_password_hash,
    verify_password,
    create_access_token,
    get_current_user,
    Annotation,
    AnnotationCreate,
    AnnotationPublic,
)

import ragmill.server  # your existing RAGMill app

app = ragmill.server.app

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Startup: create auth + annotation tables
# ---------------------------------------------------------------------------
@app.on_event("startup")
def on_startup():
    SQLModel.metadata.create_all(engine)


# ---------------------------------------------------------------------------
# Auth routes
# ---------------------------------------------------------------------------
@app.post("/auth/signup", response_model=UserPublic)
def signup(user: UserCreate, session: Session = Depends(get_session)):
    existing = session.exec(select(User).where(User.email == user.email)).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    db_user = User(
        email=user.email,
        name=user.name,
        hashed_password=get_password_hash(user.password),
    )
    session.add(db_user)
    session.commit()
    session.refresh(db_user)
    return db_user


@app.post("/auth/login", response_model=Token)
def login(
    form: OAuth2PasswordRequestForm = Depends(),
    session: Session = Depends(get_session),
):
    user = session.exec(select(User).where(User.email == form.username)).first()
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer"}


@app.get("/auth/me", response_model=UserPublic)
def me(current_user: User = Depends(get_current_user)):
    return current_user


# ---------------------------------------------------------------------------
# Annotation routes
# ---------------------------------------------------------------------------
@app.post("/annotations", response_model=AnnotationPublic)
def create_annotation(
    body: AnnotationCreate,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    row = Annotation(
        user_id=current_user.id,
        kind=body.kind,
        file_name=body.file_name,
        language=body.language,
        detail=body.detail,
        payload=body.payload,
    )
    session.add(row)
    session.commit()
    session.refresh(row)
    return row


@app.get("/annotations", response_model=list[AnnotationPublic])
def list_annotations(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session),
):
    rows = session.exec(
        select(Annotation)
        .where(Annotation.user_id == current_user.id)
        .order_by(Annotation.created_at.desc())
    ).all()
    return rows


# ---------------------------------------------------------------------------
# Whisper model: lazy-loaded on first /transcribe call
# ---------------------------------------------------------------------------
MODEL_ID = "openai/whisper-large-v3-turbo"
device = "cuda" if torch.cuda.is_available() else "cpu"
dtype = torch.float16 if device == "cuda" else torch.float32

_processor = None
_whisper_model = None


def get_whisper():
    global _processor, _whisper_model
    if _whisper_model is None:
        print(f"Loading {MODEL_ID} on {device} (first call only)...")
        _processor = WhisperProcessor.from_pretrained(MODEL_ID)
        _whisper_model = WhisperForConditionalGeneration.from_pretrained(
            MODEL_ID, torch_dtype=dtype
        ).to(device).eval()
        print("Whisper model loaded.")
    return _processor, _whisper_model


# ---------------------------------------------------------------------------
# Speech-to-text route
# ---------------------------------------------------------------------------
@app.post("/transcribe")
async def transcribe(
    file: UploadFile = File(...),
    language: str = Form("hi"),
):
    processor, whisper_model = get_whisper()

    audio_bytes = await file.read()
    audio, sr = librosa.load(io.BytesIO(audio_bytes), sr=16000, mono=True)

    inputs = processor(audio, sampling_rate=16000, return_tensors="pt").to(
        device, dtype=dtype
    )
    with torch.no_grad():
        predicted_ids = whisper_model.generate(
            inputs.input_features,
            language=language,
            task="transcribe",
        )

    text = processor.batch_decode(predicted_ids, skip_special_tokens=True)[0]
    return {"text": text}


# ---------------------------------------------------------------------------
# Other routes you already have — keep them here
# ---------------------------------------------------------------------------
# @app.post("/identify-language")   ...
# @app.post("/clone-voice")         ...
# @app.post("/transcribe-url")      ...


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)