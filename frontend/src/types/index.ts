export interface StudentProfile {
  education_level: string;
  institution?: string | null;
  target_exam?: string | null;
  daily_study_hours: number;
  knowledge_level: string;
  preferred_language: string;
  theme: "light" | "dark";
  bio?: string | null;
  current_streak: number;
  longest_streak: number;
  last_study_date?: string | null;
  weekly_test_enabled: boolean;
  weekly_test_day: number;
  weekly_test_hour: number;
  last_weekly_test_at?: string | null;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  auth_provider: string;
  created_at: string;
  profile?: StudentProfile | null;
}

export interface Subject {
  id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  color: string;
  exam_date?: string | null;
  target_hours: number;
  created_at: string;
  document_count: number;
  topic_count: number;
  completed_topic_count: number;
  progress_percent: number;
}

export interface StudyDocument {
  id: string;
  subject_id?: string | null;
  subject_name?: string | null;
  filename: string;
  original_filename: string;
  file_type: string;
  doc_category: string;
  file_size_bytes: number;
  storage_backend: string;
  page_count: number;
  extraction_status: string;
  extraction_error?: string | null;
  chunk_count: number;
  text_preview: string;
  extracted_text?: string;
  created_at: string;
}

export interface SyllabusTopic {
  id: string;
  subject_id: string;
  document_id?: string | null;
  unit_name: string;
  chapter_name: string;
  title: string;
  subtopics: string[];
  important_concepts: string[];
  dependencies: string[];
  difficulty: "easy" | "medium" | "hard";
  estimated_hours: number;
  order_index: number;
  is_completed: boolean;
  completed_at?: string | null;
  created_at: string;
}

export interface StudyTask {
  id: string;
  roadmap_id: string;
  subject_id?: string | null;
  topic_id?: string | null;
  day_number: number;
  scheduled_date: string;
  title: string;
  task_type: "learn" | "practice" | "revision";
  learning_objectives: string[];
  practice_activities: string[];
  estimated_minutes: number;
  difficulty: string;
  dependencies_note?: string | null;
  status: "pending" | "in_progress" | "completed" | "rescheduled";
  completed_at?: string | null;
  order_index: number;
}

export interface LearningRoadmap {
  id: string;
  subject_id?: string | null;
  title: string;
  daily_hours: number;
  exam_date?: string | null;
  knowledge_level: string;
  total_days: number;
  total_estimated_hours: number;
  generation_mode: string;
  summary: string;
  is_active: boolean;
  created_at: string;
  tasks: StudyTask[];
}

export interface Citation {
  document_id: string;
  filename: string;
  page_number?: number | null;
  excerpt: string;
  score: number;
}

export interface TutorMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations: Citation[];
  grounded: boolean;
  generation_mode: string;
  created_at: string;
}

export interface TutorConversation {
  id: string;
  subject_id?: string | null;
  title: string;
  language: string;
  created_at: string;
  updated_at: string;
  messages: TutorMessage[];
}

export interface QuizQuestion {
  id: string;
  topic_id?: string | null;
  question_type: "mcq" | "multi_select" | "true_false" | "short_answer";
  question_text: string;
  options?: string[] | null;
  difficulty: string;
  points: number;
  order_index: number;
}

export interface Quiz {
  id: string;
  subject_id?: string | null;
  topic_id?: string | null;
  title: string;
  quiz_type: string;
  duration_minutes: number;
  total_questions: number;
  generation_mode: string;
  is_scheduled: boolean;
  created_at: string;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  quiz_id: string;
  quiz_title: string;
  quiz_type: string;
  subject_id?: string | null;
  score: number;
  max_score: number;
  accuracy_percent: number;
  time_spent_seconds: number;
  status: string;
  started_at: string;
  completed_at?: string | null;
}

export interface QuizAnswerReview {
  question_id: string;
  topic_id?: string | null;
  question_type: string;
  question_text: string;
  options?: string[] | null;
  selected_answer: unknown;
  correct_answer: unknown;
  is_correct: boolean;
  score_awarded: number;
  max_points: number;
  explanation: string;
  ai_feedback?: string | null;
}

export interface QuizResultDetail extends QuizAttempt {
  answers: QuizAnswerReview[];
}

export interface WeakTopic {
  id: string;
  subject_id: string;
  subject_name: string;
  topic_id: string;
  topic_title: string;
  attempts_count: number;
  correct_count: number;
  incorrect_count: number;
  repeated_mistakes: number;
  accuracy_percent: number;
  total_time_seconds: number;
  is_weak: boolean;
  weakness_score: number;
  improvement_plan?: {
    revision_summary?: string;
    topics_to_revise?: string[];
    action_steps?: string[];
    recommended_notes?: { filename: string; page_number?: number; excerpt: string }[];
    retest_recommended?: boolean;
  } | null;
  last_practiced_at?: string | null;
}

export interface Flashcard {
  id: string;
  subject_id?: string | null;
  topic_id?: string | null;
  document_id?: string | null;
  front_question: string;
  back_answer: string;
  difficulty_rating: "new" | "easy" | "medium" | "difficult";
  ease_factor: number;
  interval_days: number;
  repetitions: number;
  review_count: number;
  last_reviewed_at?: string | null;
  next_review_at: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  notification_type: string;
  link?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface SystemStatus {
  ai_configured: boolean;
  provider: string;
  mode: string;
  model?: string | null;
  embedding_model?: string | null;
  google_oauth_configured: boolean;
  ocr_available: boolean;
  tesseract_installed: boolean;
  supabase_storage_configured: boolean;
  scheduler_enabled: boolean;
  missing_env_vars: string[];
  scheduler?: {
    enabled: boolean;
    running: boolean;
    check_interval_minutes: number;
    next_check_at?: string | null;
  };
}
