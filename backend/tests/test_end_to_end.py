import io
import os
import tempfile
from datetime import date, timedelta
import pytest
from docx import Document as DocxDocument
from fastapi.testclient import TestClient

# Isolate test database before importing app
_tmp_dir = tempfile.mkdtemp(prefix="learnmate_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_tmp_dir, 'test.db').replace(chr(92), '/')}"
os.environ["UPLOAD_DIR"] = os.path.join(_tmp_dir, "uploads")
os.environ["WEEKLY_TEST_SCHEDULER_ENABLED"] = "false"
os.environ["AI_PROVIDER"] = "none"

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def api_client():
    with TestClient(app) as c:
        yield c


def _register_and_login(client: TestClient, email: str, name: str = "Aarav Sharma"):
    res = client.post(
        "/api/auth/register",
        json={
            "full_name": name,
            "email": email,
            "password": "StrongPassword123",
            "education_level": "college",
            "daily_study_hours": 3.0,
        },
    )
    assert res.status_code == 201, res.text
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, res.json()["user"]


def test_full_learning_lifecycle(api_client: TestClient):
    client = api_client
    headers_a, user_a = _register_and_login(client, "aarav@example.com", "Aarav Sharma")
    headers_b, _ = _register_and_login(client, "priya@example.com", "Priya Verma")

    # 1. Create subject
    s_res = client.post(
        "/api/subjects",
        headers=headers_a,
        json={
            "name": "Data Structures & Algorithms",
            "code": "CS201",
            "color": "#6366f1",
            "exam_date": (date.today() + timedelta(days=20)).isoformat(),
            "target_hours": 30,
        },
    )
    assert s_res.status_code == 201, s_res.text
    subject_id = s_res.json()["id"]

    # Ensure user B cannot see user A's subject
    b_subjects = client.get("/api/subjects", headers=headers_b).json()
    assert len(b_subjects) == 0

    # 2. Upload Syllabus TXT + Notes DOCX
    syllabus_txt = (
        "Unit 1: Foundations\n"
        "1. Asymptotic Analysis: Big-O Notation, Omega, Theta, Recurrence Relations\n"
        "2. Arrays and Linked Lists: Singly Linked List, Doubly Linked List, Circular Buffer\n"
        "Unit 2: Trees and Graphs\n"
        "3. Binary Search Trees: Tree Traversal, Insertion, Deletion, AVL Rotations\n"
        "4. Graph Algorithms: BFS, DFS, Dijkstra Shortest Path, Topological Sort\n"
    ).encode("utf-8")

    up_syl = client.post(
        "/api/documents/upload",
        headers=headers_a,
        data={"subject_id": subject_id, "doc_category": "syllabus"},
        files=[("files", ("dsa_syllabus.txt", syllabus_txt, "text/plain"))],
    )
    assert up_syl.status_code == 201, up_syl.text
    syl_doc_id = up_syl.json()[0]["id"]
    assert up_syl.json()[0]["chunk_count"] >= 1

    docx_buf = io.BytesIO()
    d = DocxDocument()
    d.add_paragraph("Binary Search Trees: Every left child is smaller than parent and right child is larger.")
    d.add_paragraph("Dijkstra Shortest Path: Greedy algorithm using a priority queue to find shortest paths in weighted graphs with non-negative weights.")
    d.save(docx_buf)
    docx_buf.seek(0)

    up_notes = client.post(
        "/api/documents/upload",
        headers=headers_a,
        data={"subject_id": subject_id, "doc_category": "notes"},
        files=[("files", ("trees_notes.docx", docx_buf.read(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document"))],
    )
    assert up_notes.status_code == 201, up_notes.text
    assert up_notes.json()[0]["extraction_status"] == "completed"

    # 3. Syllabus Analysis + Edit topic
    ana = client.post(
        "/api/syllabus/analyze",
        headers=headers_a,
        json={"document_id": syl_doc_id, "subject_id": subject_id, "replace_existing": True},
    )
    assert ana.status_code == 200, ana.text
    topics = ana.json()["topics"]
    assert len(topics) >= 4
    first_topic_id = topics[0]["id"]

    edit_t = client.put(
        f"/api/syllabus/topics/{first_topic_id}",
        headers=headers_a,
        json={"estimated_hours": 3.5},
    )
    assert edit_t.status_code == 200
    assert edit_t.json()["estimated_hours"] == 3.5

    # 4. Generate Roadmap, complete task, reschedule another
    rm_res = client.post(
        "/api/roadmaps/generate",
        headers=headers_a,
        json={"subject_id": subject_id, "daily_hours": 2.0, "knowledge_level": "intermediate"},
    )
    assert rm_res.status_code == 201, rm_res.text
    tasks = rm_res.json()["tasks"]
    assert len(tasks) >= 4

    done_task = client.patch(
        f"/api/roadmaps/tasks/{tasks[0]['id']}",
        headers=headers_a,
        json={"status": "completed"},
    )
    assert done_task.status_code == 200
    assert done_task.json()["status"] == "completed"

    resched_date = (date.today() + timedelta(days=5)).isoformat()
    move_task = client.patch(
        f"/api/roadmaps/tasks/{tasks[1]['id']}",
        headers=headers_a,
        json={"scheduled_date": resched_date},
    )
    assert move_task.status_code == 200
    assert move_task.json()["scheduled_date"] == resched_date

    # 5. AI Tutor RAG (grounded + ungrounded guardrail)
    rag_ok = client.post(
        "/api/tutor/ask",
        headers=headers_a,
        json={"subject_id": subject_id, "question": "Explain Dijkstra Shortest Path", "language": "en"},
    )
    assert rag_ok.status_code == 200, rag_ok.text
    msgs = rag_ok.json()["messages"]
    assert msgs[-1]["grounded"] is True
    assert len(msgs[-1]["citations"]) >= 1

    rag_missing = client.post(
        "/api/tutor/ask",
        headers=headers_a,
        json={"subject_id": subject_id, "question": "What is the recipe for chocolate lava cake?", "language": "en"},
    )
    assert rag_missing.status_code == 200
    assert rag_missing.json()["messages"][-1]["grounded"] is False

    # 6. Quiz generation & submission -> Weak topic detection
    q_res = client.post(
        "/api/quizzes/generate",
        headers=headers_a,
        json={"subject_id": subject_id, "quiz_type": "daily_practice", "question_count": 4, "duration_minutes": 10},
    )
    assert q_res.status_code == 201, q_res.text
    quiz = q_res.json()
    assert len(quiz["questions"]) == 4

    # Submit wrong answers deliberately to trigger weak topic detection
    answers_payload = [
        {"question_id": q["id"], "selected_answer": "__wrong__", "time_spent_seconds": 30}
        for q in quiz["questions"]
    ]
    sub_res = client.post(
        f"/api/quizzes/{quiz['id']}/submit",
        headers=headers_a,
        json={"answers": answers_payload, "time_spent_seconds": 120},
    )
    assert sub_res.status_code == 200, sub_res.text
    assert sub_res.json()["accuracy_percent"] == 0.0

    weak_res = client.get("/api/weak-topics", headers=headers_a)
    assert weak_res.status_code == 200
    assert any(w["is_weak"] for w in weak_res.json())

    # 7. Flashcards generation & spaced repetition review
    fc_res = client.post(
        "/api/flashcards/generate",
        headers=headers_a,
        json={"subject_id": subject_id, "count": 4},
    )
    assert fc_res.status_code == 201, fc_res.text
    card_id = fc_res.json()[0]["id"]
    rev_res = client.post(
        f"/api/flashcards/{card_id}/review",
        headers=headers_a,
        json={"rating": "easy"},
    )
    assert rev_res.status_code == 200
    assert rev_res.json()["interval_days"] == 2
    assert rev_res.json()["review_count"] == 1

    # 8. Dashboard & Analytics reflect real persisted DB data
    dash = client.get("/api/dashboard", headers=headers_a).json()
    assert dash["student_name"] == "Aarav Sharma"
    assert dash["total_subjects"] == 1
    assert dash["uploaded_materials"] == 2
    assert dash["current_streak"] >= 1

    ana_stats = client.get("/api/analytics", headers=headers_a).json()
    assert ana_stats["summary"]["total_quizzes_taken"] == 1
    assert len(ana_stats["subject_progress"]) == 1


def test_dev_login_seeds_demo_workspace(api_client: TestClient):
    providers = api_client.get("/api/auth/providers").json()
    assert providers["dev_login_enabled"] is True

    res = api_client.post("/api/auth/dev-login")
    assert res.status_code == 200, res.text
    token = res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    dash = api_client.get("/api/dashboard", headers=headers).json()
    assert dash["total_subjects"] == 3
    assert dash["uploaded_materials"] >= 1

