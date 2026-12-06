from datetime import date, datetime, timedelta, timezone
from sqlalchemy.orm import Session
from app.auth import hash_password
from app.models import (
    DocumentChunk,
    Flashcard,
    LearningRoadmap,
    Notification,
    Quiz,
    QuizAnswer,
    QuizAttempt,
    QuizQuestion,
    StudentProfile,
    StudySession,
    StudyTask,
    Subject,
    SyllabusTopic,
    TopicPerformance,
    UploadedDocument,
    User,
)

DEV_EMAIL = "dev@learnmate.local"
DEV_PASSWORD = "DevPassword123!"
DEV_NAME = "Samarth Sharma"


def ensure_dev_user_and_seed(db: Session) -> User:
    user = db.query(User).filter(User.email == DEV_EMAIL).first()
    if not user:
        user = User(
            email=DEV_EMAIL,
            full_name=DEV_NAME,
            password_hash=hash_password(DEV_PASSWORD),
            auth_provider="local",
        )
        db.add(user)
        db.flush()

    if not user.profile:
        db.add(
            StudentProfile(
                user_id=user.id,
                education_level="college",
                institution="Institute of Science & Technology",
                target_exam="Semester Finals",
                daily_study_hours=3.0,
                knowledge_level="intermediate",
                preferred_language="en",
                current_streak=4,
                longest_streak=6,
                last_study_date=date.today(),
            )
        )
        db.flush()

    # Seed realistic initial DB records only if this dev user has no subjects yet
    existing_subj = db.query(Subject).filter(Subject.user_id == user.id).first()
    if existing_subj:
        db.commit()
        db.refresh(user)
        return user

    today = date.today()
    now = datetime.now(timezone.utc)

    s1 = Subject(
        user_id=user.id,
        name="Data Structures & Algorithms",
        code="CS201",
        description="Asymptotic analysis, trees, graphs, and dynamic programming.",
        color="#7C3AED",
        exam_date=today + timedelta(days=18),
        target_hours=30.0,
    )
    s2 = Subject(
        user_id=user.id,
        name="Operating Systems",
        code="CS301",
        description="Processes, CPU scheduling, deadlocks, memory & virtual paging.",
        color="#2563EB",
        exam_date=today + timedelta(days=25),
        target_hours=24.0,
    )
    s3 = Subject(
        user_id=user.id,
        name="Database Management Systems",
        code="CS304",
        description="Relational algebra, SQL, normalization, transactions & indexing.",
        color="#D97706",
        exam_date=today + timedelta(days=32),
        target_hours=20.0,
    )
    db.add_all([s1, s2, s3])
    db.flush()

    # Sample uploaded document + chunks so AI Tutor RAG works immediately
    sample_notes = (
        "[Page 1]\nBinary Search Trees (BST): In a BST, every node in the left subtree has keys smaller than the node's key, "
        "and every node in the right subtree has keys greater than the node's key. Average search, insert, and delete run in O(log n).\n\n"
        "[Page 2]\nDijkstra's Shortest Path Algorithm: Uses a greedy strategy with a min-priority queue to compute shortest paths "
        "from a single source in weighted graphs with non-negative edge weights. Time complexity is O((V + E) log V).\n\n"
        "[Page 3]\nCPU Scheduling & Deadlocks: Round Robin assigns a fixed time quantum to each process in a ready queue. "
        "Coffman conditions for deadlock: Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait."
    )
    doc = UploadedDocument(
        user_id=user.id,
        subject_id=s1.id,
        filename="cs_core_notes.txt",
        original_filename="cs_core_notes.txt",
        file_type="txt",
        doc_category="notes",
        file_size_bytes=len(sample_notes.encode("utf-8")),
        storage_path="seeded://cs_core_notes.txt",
        storage_backend="local",
        page_count=3,
        extracted_text=sample_notes,
        extraction_status="completed",
        chunk_count=3,
    )
    db.add(doc)
    db.flush()

    chunks_data = [
        (1, "Binary Search Trees (BST): Every node in the left subtree has keys smaller than the parent, and every node in the right subtree has keys greater than the parent. Average search/insert/delete is O(log n)."),
        (2, "Dijkstra's Shortest Path Algorithm: Greedy algorithm with a min-priority queue for weighted graphs with non-negative edge weights, running in O((V + E) log V)."),
        (3, "CPU Scheduling & Deadlocks: Round Robin uses a fixed time quantum. Four Coffman conditions for deadlock are Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait."),
    ]
    for idx, (pg, txt) in enumerate(chunks_data):
        db.add(
            DocumentChunk(
                user_id=user.id,
                document_id=doc.id,
                subject_id=s1.id if pg <= 2 else s2.id,
                chunk_index=idx,
                page_number=pg,
                content=txt,
                token_estimate=40,
            )
        )

    # Syllabus topics across the 3 subjects
    t1 = SyllabusTopic(
        user_id=user.id,
        subject_id=s1.id,
        document_id=doc.id,
        unit_name="Unit 1: Asymptotic & Linear Structures",
        chapter_name="Foundations",
        title="Asymptotic Analysis & Recurrences",
        subtopics=["Big-O", "Theta & Omega", "Master Theorem"],
        important_concepts=["Time Complexity", "Recurrence Tree"],
        dependencies=[],
        difficulty="easy",
        estimated_hours=2.0,
        order_index=0,
        is_completed=True,
        completed_at=now - timedelta(days=2),
    )
    t2 = SyllabusTopic(
        user_id=user.id,
        subject_id=s1.id,
        document_id=doc.id,
        unit_name="Unit 2: Trees",
        chapter_name="Search Trees",
        title="Binary Search Trees & AVL Rotations",
        subtopics=["Inorder Traversal", "LL/RR Rotations"],
        important_concepts=["BST Property", "Balance Factor"],
        dependencies=["Asymptotic Analysis & Recurrences"],
        difficulty="medium",
        estimated_hours=3.0,
        order_index=1,
        is_completed=True,
        completed_at=now - timedelta(days=1),
    )
    t3 = SyllabusTopic(
        user_id=user.id,
        subject_id=s1.id,
        document_id=doc.id,
        unit_name="Unit 3: Graphs",
        chapter_name="Shortest Paths",
        title="Dijkstra & Topological Sort",
        subtopics=["BFS/DFS", "Min-Heap Relaxation", "DAG Ordering"],
        important_concepts=["Greedy Relaxation", "Non-Negative Weights"],
        dependencies=["Binary Search Trees & AVL Rotations"],
        difficulty="hard",
        estimated_hours=3.5,
        order_index=2,
        is_completed=False,
    )
    t4 = SyllabusTopic(
        user_id=user.id,
        subject_id=s2.id,
        unit_name="Unit 1: Processes",
        chapter_name="Scheduling",
        title="CPU Scheduling & Deadlocks",
        subtopics=["FCFS", "SJF", "Round Robin", "Banker's Algorithm"],
        important_concepts=["Time Quantum", "Coffman Conditions"],
        dependencies=[],
        difficulty="medium",
        estimated_hours=2.5,
        order_index=0,
        is_completed=False,
    )
    t5 = SyllabusTopic(
        user_id=user.id,
        subject_id=s3.id,
        unit_name="Unit 1: Relational Design",
        chapter_name="Normalization",
        title="Functional Dependencies & BCNF",
        subtopics=["1NF/2NF/3NF", "BCNF Decomposition"],
        important_concepts=["Candidate Keys", "Lossless Join"],
        dependencies=[],
        difficulty="medium",
        estimated_hours=2.5,
        order_index=0,
        is_completed=True,
        completed_at=now - timedelta(days=1),
    )
    db.add_all([t1, t2, t3, t4, t5])
    db.flush()

    # Roadmap + study tasks
    rm = LearningRoadmap(
        user_id=user.id,
        subject_id=s1.id,
        title="CS201 Personalized Roadmap",
        daily_hours=2.5,
        exam_date=today + timedelta(days=18),
        knowledge_level="intermediate",
        total_days=3,
        total_estimated_hours=8.5,
        generation_mode="local_extractive",
        summary="3 topics sequenced across intermediate pacing at 2.5h/day.",
        is_active=True,
    )
    db.add(rm)
    db.flush()

    db.add_all([
        StudyTask(
            user_id=user.id,
            roadmap_id=rm.id,
            subject_id=s1.id,
            topic_id=t2.id,
            day_number=1,
            scheduled_date=today - timedelta(days=1),
            title="Study: Binary Search Trees & AVL Rotations",
            task_type="learn",
            learning_objectives=["Master BST ordering property", "Practice LL and RR rotations"],
            practice_activities=["Trace insertion on sample keys"],
            estimated_minutes=60,
            difficulty="medium",
            status="completed",
            completed_at=now - timedelta(days=1),
            order_index=0,
        ),
        StudyTask(
            user_id=user.id,
            roadmap_id=rm.id,
            subject_id=s1.id,
            topic_id=t3.id,
            day_number=2,
            scheduled_date=today,
            title="Study: Dijkstra & Topological Sort",
            task_type="learn",
            learning_objectives=["Understand greedy vertex relaxation with a min-heap"],
            practice_activities=["Dry run Dijkstra on a 5-node weighted graph"],
            estimated_minutes=75,
            difficulty="hard",
            status="pending",
            order_index=0,
        ),
        StudyTask(
            user_id=user.id,
            roadmap_id=rm.id,
            subject_id=s2.id,
            topic_id=t4.id,
            day_number=3,
            scheduled_date=today + timedelta(days=1),
            title="Practice: CPU Scheduling & Deadlocks",
            task_type="practice",
            learning_objectives=["Compare Round Robin vs SJF turnaround times"],
            practice_activities=["Verify the 4 Coffman conditions"],
            estimated_minutes=45,
            difficulty="medium",
            status="pending",
            order_index=0,
        ),
    ])

    # Quiz + historical attempts so Exam Grade Statistics chart & Weak Topics populate
    quiz = Quiz(
        user_id=user.id,
        subject_id=s1.id,
        topic_id=t3.id,
        title="CS201 Checkpoint Quiz",
        quiz_type="daily_practice",
        duration_minutes=15,
        total_questions=2,
        generation_mode="local_extractive",
        source_topic_ids=[t2.id, t3.id],
    )
    db.add(quiz)
    db.flush()

    q1 = QuizQuestion(
        user_id=user.id,
        quiz_id=quiz.id,
        topic_id=t2.id,
        question_type="mcq",
        question_text="What is the average time complexity of searching in a balanced Binary Search Tree?",
        options=["O(log n)", "O(n)", "O(n^2)", "O(1)"],
        correct_answer="O(log n)",
        explanation="Balanced BST halves the search space at each level, giving O(log n).",
        difficulty="medium",
        points=1.0,
        order_index=0,
    )
    q2 = QuizQuestion(
        user_id=user.id,
        quiz_id=quiz.id,
        topic_id=t3.id,
        question_type="true_false",
        question_text="True or False: Standard Dijkstra's algorithm works correctly with negative edge weights.",
        options=["True", "False"],
        correct_answer="False",
        explanation="Dijkstra assumes non-negative weights because once popped, a vertex distance is finalized.",
        difficulty="hard",
        points=1.0,
        order_index=1,
    )
    db.add_all([q1, q2])
    db.flush()

    for idx, acc in enumerate([60.0, 75.0, 85.0]):
        att = QuizAttempt(
            user_id=user.id,
            quiz_id=quiz.id,
            subject_id=s1.id,
            score=round((acc / 100.0) * 2.0, 2),
            max_score=2.0,
            accuracy_percent=acc,
            time_spent_seconds=320,
            status="completed",
            started_at=now - timedelta(days=3 - idx, minutes=6),
            completed_at=now - timedelta(days=3 - idx),
        )
        db.add(att)
        db.flush()
        db.add(
            QuizAnswer(
                user_id=user.id,
                attempt_id=att.id,
                question_id=q1.id,
                topic_id=t2.id,
                selected_answer="O(log n)",
                is_correct=True,
                score_awarded=1.0,
                time_spent_seconds=150,
            )
        )
        db.add(
            QuizAnswer(
                user_id=user.id,
                attempt_id=att.id,
                question_id=q2.id,
                topic_id=t3.id,
                selected_answer="True" if idx == 0 else "False",
                is_correct=(idx > 0),
                score_awarded=1.0 if idx > 0 else 0.0,
                time_spent_seconds=170,
            )
        )

    db.add(
        TopicPerformance(
            user_id=user.id,
            subject_id=s1.id,
            topic_id=t3.id,
            attempts_count=3,
            correct_count=1,
            incorrect_count=2,
            repeated_mistakes=1,
            accuracy_percent=33.3,
            total_time_seconds=510,
            is_weak=True,
            weakness_score=76.7,
        )
    )

    # Flashcards + Study Sessions + Notification
    db.add_all([
        Flashcard(
            user_id=user.id,
            subject_id=s1.id,
            topic_id=t2.id,
            document_id=doc.id,
            front_question="What is the Binary Search Tree invariant?",
            back_answer="Left subtree keys < node key < right subtree keys.",
            next_review_at=now,
        ),
        Flashcard(
            user_id=user.id,
            subject_id=s2.id,
            topic_id=t4.id,
            document_id=doc.id,
            front_question="Name the 4 Coffman conditions for deadlock.",
            back_answer="Mutual Exclusion, Hold and Wait, No Preemption, Circular Wait.",
            next_review_at=now,
        ),
    ])

    for d_off, mins in [(3, 45), (2, 70), (1, 90), (0, 55)]:
        db.add(
            StudySession(
                user_id=user.id,
                subject_id=s1.id,
                topic_id=t2.id,
                activity_type="reading",
                duration_minutes=mins,
                notes=f"Focused study session ({mins}m)",
                session_date=today - timedelta(days=d_off),
            )
        )

    db.add(
        Notification(
            user_id=user.id,
            title="Developer Workspace Ready",
            message="Sample courses, notes, roadmap, quiz history, and flashcards are loaded.",
            notification_type="system",
            link="/dashboard",
        )
    )

    db.commit()
    db.refresh(user)
    return user
