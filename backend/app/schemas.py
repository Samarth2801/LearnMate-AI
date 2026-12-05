from datetime import date, datetime
from typing import Any, List, Optional
from pydantic import BaseModel, EmailStr, Field


# --- Auth & Profile ---
class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)
    education_level: str = "college"
    target_exam: Optional[str] = None
    daily_study_hours: float = Field(default=2.5, ge=0.5, le=16.0)
    preferred_language: str = "en"


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class GoogleLoginRequest(BaseModel):
    id_token: str = Field(min_length=10)


class ProfileOut(BaseModel):
    education_level: str
    institution: Optional[str] = None
    target_exam: Optional[str] = None
    daily_study_hours: float
    knowledge_level: str
    preferred_language: str
    theme: str
    bio: Optional[str] = None
    current_streak: int
    longest_streak: int
    last_study_date: Optional[date] = None
    weekly_test_enabled: bool
    weekly_test_day: int
    weekly_test_hour: int
    last_weekly_test_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class UserOut(BaseModel):
    id: str
    email: str
    full_name: str
    auth_provider: str
    created_at: datetime
    profile: Optional[ProfileOut] = None

    model_config = {"from_attributes": True}


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    education_level: Optional[str] = None
    institution: Optional[str] = None
    target_exam: Optional[str] = None
    daily_study_hours: Optional[float] = Field(default=None, ge=0.5, le=16.0)
    knowledge_level: Optional[str] = None
    preferred_language: Optional[str] = None
    theme: Optional[str] = None
    bio: Optional[str] = None
    weekly_test_enabled: Optional[bool] = None
    weekly_test_day: Optional[int] = Field(default=None, ge=0, le=6)
    weekly_test_hour: Optional[int] = Field(default=None, ge=0, le=23)


# --- Subjects ---
class SubjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    code: Optional[str] = Field(default=None, max_length=40)
    description: Optional[str] = None
    color: str = "#6366f1"
    exam_date: Optional[date] = None
    target_hours: float = Field(default=20.0, ge=1.0, le=500.0)


class SubjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=150)
    code: Optional[str] = Field(default=None, max_length=40)
    description: Optional[str] = None
    color: Optional[str] = None
    exam_date: Optional[date] = None
    target_hours: Optional[float] = Field(default=None, ge=1.0, le=500.0)


class SubjectOut(BaseModel):
    id: str
    name: str
    code: Optional[str]
    description: Optional[str]
    color: str
    exam_date: Optional[date]
    target_hours: float
    created_at: datetime
    document_count: int = 0
    topic_count: int = 0
    completed_topic_count: int = 0
    progress_percent: float = 0.0

    model_config = {"from_attributes": True}


# --- Documents ---
class DocumentOut(BaseModel):
    id: str
    subject_id: Optional[str]
    subject_name: Optional[str] = None
    filename: str
    original_filename: str
    file_type: str
    doc_category: str
    file_size_bytes: int
    storage_backend: str
    page_count: int
    extraction_status: str
    extraction_error: Optional[str]
    chunk_count: int
    text_preview: str = ""
    created_at: datetime

    model_config = {"from_attributes": True}


class DocumentDetailOut(DocumentOut):
    extracted_text: str


class DocumentAssociateRequest(BaseModel):
    subject_id: Optional[str] = None
    doc_category: Optional[str] = None


# --- Syllabus Topics ---
class SyllabusAnalyzeRequest(BaseModel):
    document_id: str
    subject_id: str
    replace_existing: bool = True


class SyllabusTopicCreate(BaseModel):
    subject_id: str
    document_id: Optional[str] = None
    unit_name: str = "Unit 1"
    chapter_name: str = "Core Concepts"
    title: str = Field(min_length=1, max_length=255)
    subtopics: List[str] = Field(default_factory=list)
    important_concepts: List[str] = Field(default_factory=list)
    dependencies: List[str] = Field(default_factory=list)
    difficulty: str = "medium"
    estimated_hours: float = Field(default=2.0, ge=0.25, le=100.0)
    order_index: int = 0


class SyllabusTopicUpdate(BaseModel):
    unit_name: Optional[str] = None
    chapter_name: Optional[str] = None
    title: Optional[str] = None
    subtopics: Optional[List[str]] = None
    important_concepts: Optional[List[str]] = None
    dependencies: Optional[List[str]] = None
    difficulty: Optional[str] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0.25, le=100.0)
    order_index: Optional[int] = None
    is_completed: Optional[bool] = None


class SyllabusTopicOut(BaseModel):
    id: str
    subject_id: str
    document_id: Optional[str]
    unit_name: str
    chapter_name: str
    title: str
    subtopics: List[str]
    important_concepts: List[str]
    dependencies: List[str]
    difficulty: str
    estimated_hours: float
    order_index: int
    is_completed: bool
    completed_at: Optional[datetime]
    created_at: datetime

    model_config = {"from_attributes": True}


class SyllabusAnalysisResponse(BaseModel):
    subject_id: str
    document_id: str
    generation_mode: str
    ai_configured: bool
    topics: List[SyllabusTopicOut]
    message: str


# --- Roadmap ---
class RoadmapGenerateRequest(BaseModel):
    subject_id: Optional[str] = None
    title: Optional[str] = None
    daily_hours: float = Field(default=2.0, ge=0.5, le=14.0)
    exam_date: Optional[date] = None
    knowledge_level: str = "intermediate"
    start_date: Optional[date] = None


class StudyTaskOut(BaseModel):
    id: str
    roadmap_id: str
    subject_id: Optional[str]
    topic_id: Optional[str]
    day_number: int
    scheduled_date: date
    title: str
    task_type: str
    learning_objectives: List[str]
    practice_activities: List[str]
    estimated_minutes: int
    difficulty: str
    dependencies_note: Optional[str]
    status: str
    completed_at: Optional[datetime]
    order_index: int

    model_config = {"from_attributes": True}


class StudyTaskUpdate(BaseModel):
    status: Optional[str] = None
    scheduled_date: Optional[date] = None


class RoadmapOut(BaseModel):
    id: str
    subject_id: Optional[str]
    title: str
    daily_hours: float
    exam_date: Optional[date]
    knowledge_level: str
    total_days: int
    total_estimated_hours: float
    generation_mode: str
    summary: str
    is_active: bool
    created_at: datetime
    tasks: List[StudyTaskOut] = Field(default_factory=list)

    model_config = {"from_attributes": True}


# --- Tutor ---
class TutorAskRequest(BaseModel):
    conversation_id: Optional[str] = None
    subject_id: Optional[str] = None
    question: str = Field(min_length=1, max_length=4000)
    language: str = "en"  # en | hi
    action_mode: str = "explain"  # explain | simple | step_by_step | examples | summarize | important_questions


class CitationOut(BaseModel):
    document_id: str
    filename: str
    page_number: Optional[int] = None
    excerpt: str
    score: float


class TutorMessageOut(BaseModel):
    id: str
    role: str
    content: str
    citations: List[CitationOut] = Field(default_factory=list)
    grounded: bool
    generation_mode: str
    created_at: datetime

    model_config = {"from_attributes": True}


class TutorConversationOut(BaseModel):
    id: str
    subject_id: Optional[str]
    title: str
    language: str
    created_at: datetime
    updated_at: datetime
    messages: List[TutorMessageOut] = Field(default_factory=list)

    model_config = {"from_attributes": True}


# --- Quizzes & Tests ---
class QuizGenerateRequest(BaseModel):
    subject_id: Optional[str] = None
    topic_id: Optional[str] = None
    quiz_type: str = "daily_practice"  # daily_practice | topic_test | weekly_test | retest
    question_count: int = Field(default=6, ge=2, le=30)
    duration_minutes: int = Field(default=15, ge=5, le=180)
    question_types: List[str] = Field(default_factory=lambda: ["mcq", "multi_select", "true_false", "short_answer"])


class QuizQuestionStudentOut(BaseModel):
    id: str
    topic_id: Optional[str]
    question_type: str
    question_text: str
    options: Optional[List[str]]
    difficulty: str
    points: float
    order_index: int

    model_config = {"from_attributes": True}


class QuizOut(BaseModel):
    id: str
    subject_id: Optional[str]
    topic_id: Optional[str]
    title: str
    quiz_type: str
    duration_minutes: int
    total_questions: int
    generation_mode: str
    is_scheduled: bool
    created_at: datetime
    questions: List[QuizQuestionStudentOut] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class QuizAnswerSubmit(BaseModel):
    question_id: str
    selected_answer: Any
    time_spent_seconds: int = 0


class QuizSubmitRequest(BaseModel):
    answers: List[QuizAnswerSubmit]
    time_spent_seconds: int = 0


class QuizAnswerReviewOut(BaseModel):
    question_id: str
    topic_id: Optional[str]
    question_type: str
    question_text: str
    options: Optional[List[str]]
    selected_answer: Any
    correct_answer: Any
    is_correct: bool
    score_awarded: float
    max_points: float
    explanation: str
    ai_feedback: Optional[str] = None


class QuizAttemptOut(BaseModel):
    id: str
    quiz_id: str
    quiz_title: str = ""
    quiz_type: str = ""
    subject_id: Optional[str]
    score: float
    max_score: float
    accuracy_percent: float
    time_spent_seconds: int
    status: str
    started_at: datetime
    completed_at: Optional[datetime]

    model_config = {"from_attributes": True}


class QuizResultDetailOut(QuizAttemptOut):
    answers: List[QuizAnswerReviewOut] = Field(default_factory=list)


# --- Flashcards ---
class FlashcardGenerateRequest(BaseModel):
    subject_id: Optional[str] = None
    topic_id: Optional[str] = None
    document_id: Optional[str] = None
    count: int = Field(default=8, ge=1, le=30)


class FlashcardCreate(BaseModel):
    subject_id: Optional[str] = None
    topic_id: Optional[str] = None
    front_question: str = Field(min_length=2)
    back_answer: str = Field(min_length=1)


class FlashcardReviewRequest(BaseModel):
    rating: str  # easy | medium | difficult


class FlashcardOut(BaseModel):
    id: str
    subject_id: Optional[str]
    topic_id: Optional[str]
    document_id: Optional[str]
    front_question: str
    back_answer: str
    difficulty_rating: str
    ease_factor: float
    interval_days: int
    repetitions: int
    review_count: int
    last_reviewed_at: Optional[datetime]
    next_review_at: datetime
    created_at: datetime

    model_config = {"from_attributes": True}


# --- Weak Topics ---
class WeakTopicOut(BaseModel):
    id: str
    subject_id: str
    subject_name: str
    topic_id: str
    topic_title: str
    attempts_count: int
    correct_count: int
    incorrect_count: int
    repeated_mistakes: int
    accuracy_percent: float
    total_time_seconds: int
    is_weak: bool
    weakness_score: float
    improvement_plan: Optional[dict]
    last_practiced_at: Optional[datetime]


# --- Notifications & Study Sessions ---
class NotificationOut(BaseModel):
    id: str
    title: str
    message: str
    notification_type: str
    link: Optional[str]
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class StudySessionCreate(BaseModel):
    subject_id: Optional[str] = None
    topic_id: Optional[str] = None
    activity_type: str = "reading"
    duration_minutes: int = Field(ge=1, le=600)
    notes: Optional[str] = None
