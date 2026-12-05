from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.auth import get_current_user
from app.database import get_db
from app.models import TutorConversation, User
from app.schemas import TutorAskRequest, TutorConversationOut
from app.services.tutor_service import ask_tutor

router = APIRouter(prefix="/api/tutor", tags=["AI Tutor"])


@router.get("/conversations", response_model=List[TutorConversationOut])
def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    convs = (
        db.query(TutorConversation)
        .filter(TutorConversation.user_id == current_user.id)
        .order_by(TutorConversation.updated_at.desc())
        .all()
    )
    return [TutorConversationOut.model_validate(c) for c in convs]


@router.get("/conversations/{conversation_id}", response_model=TutorConversationOut)
def get_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = (
        db.query(TutorConversation)
        .filter(TutorConversation.id == conversation_id, TutorConversation.user_id == current_user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    return TutorConversationOut.model_validate(conv)


@router.post("/ask", response_model=TutorConversationOut)
async def ask_question(
    payload: TutorAskRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv, _, _ = await ask_tutor(
        db=db,
        user_id=current_user.id,
        question=payload.question.strip(),
        subject_id=payload.subject_id,
        conversation_id=payload.conversation_id,
        language=payload.language,
        action_mode=payload.action_mode,
    )
    return TutorConversationOut.model_validate(conv)


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    conv = (
        db.query(TutorConversation)
        .filter(TutorConversation.id == conversation_id, TutorConversation.user_id == current_user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    db.delete(conv)
    db.commit()
