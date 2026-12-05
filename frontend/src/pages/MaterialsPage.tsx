import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  FileText,
  FolderUp,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { apiRequest, getToken } from "../api/client";
import PageHeader from "../components/PageHeader";
import type { StudyDocument, Subject } from "../types";

export default function MaterialsPage() {
  const [docs, setDocs] = useState<StudyDocument[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [category, setCategory] = useState("notes");
  const [filterSubject, setFilterSubject] = useState("");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<StudyDocument | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dList, sList] = await Promise.all([
        apiRequest<StudyDocument[]>(`/api/documents${filterSubject ? `?subject_id=${filterSubject}` : ""}`),
        apiRequest<Subject[]>("/api/subjects"),
      ]);
      setDocs(dList);
      setSubjects(sList);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load documents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filterSubject]);

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      Array.from(fileList).forEach((f) => formData.append("files", f));
      if (selectedSubject) formData.append("subject_id", selectedSubject);
      formData.append("doc_category", category);

      await apiRequest<StudyDocument[]>("/api/documents/upload", {
        method: "POST",
        body: formData,
      });
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const openPreview = async (doc: StudyDocument) => {
    const full = await apiRequest<StudyDocument>(`/api/documents/${doc.id}`);
    setPreviewDoc(full);
    if (previewImageUrl) {
      URL.revokeObjectURL(previewImageUrl);
      setPreviewImageUrl(null);
    }
    if (full.file_type === "jpg" || full.file_type === "png") {
      const apiBase = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
      const resp = await fetch(`${apiBase}/api/documents/${full.id}/file`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (resp.ok) {
        const blob = await resp.blob();
        setPreviewImageUrl(URL.createObjectURL(blob));
      }
    }
  };

  const handleReplace = async (fileList: FileList | null) => {
    if (!replacingId || !fileList || !fileList[0]) return;
    const formData = new FormData();
    formData.append("file", fileList[0]);
    setUploading(true);
    try {
      await apiRequest(`/api/documents/${replacingId}/replace`, { method: "PUT", body: formData });
      await loadData();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Replace failed.");
    } finally {
      setUploading(false);
      setReplacingId(null);
      if (replaceInputRef.current) replaceInputRef.current.value = "";
    }
  };

  const handleAssociateSubject = async (docId: string, subjectId: string) => {
    await apiRequest(`/api/documents/${docId}`, {
      method: "PATCH",
      body: JSON.stringify({ subject_id: subjectId || "" }),
    });
    await loadData();
  };

  const handleDelete = async (docId: string) => {
    if (!confirm("Delete this document and its indexed chunks?")) return;
    await apiRequest(`/api/documents/${docId}`, { method: "DELETE" });
    setDocs((prev) => prev.filter((d) => d.id !== docId));
  };

  return (
    <div>
      <PageHeader
        title="Upload Study Materials"
        subtitle="Upload PDF, DOCX, PPT/PPTX, TXT, or JPG/PNG notes. Text is automatically extracted and indexed for RAG."
      />

      {error && (
        <div className="mb-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 p-3 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Upload Box */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 mb-6">
        <div className="grid sm:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Associate with Subject</label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="">Unassigned (General)</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Material Type</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="syllabus">Academic Syllabus</option>
              <option value="notes">Class Notes / Slides / Book</option>
              <option value="reference">Reference Material</option>
            </select>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleUploadFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
            dragging
              ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30"
              : "border-slate-300 dark:border-slate-700 hover:border-indigo-400"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.ppt,.pptx,.txt,.jpg,.jpeg,.png"
            onChange={(e) => handleUploadFiles(e.target.files)}
            className="hidden"
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept=".pdf,.docx,.ppt,.pptx,.txt,.jpg,.jpeg,.png"
            onChange={(e) => handleReplace(e.target.files)}
            className="hidden"
          />

          {uploading ? (
            <div className="flex flex-col items-center gap-2 text-indigo-600">
              <Loader2 className="w-8 h-8 animate-spin" />
              <span className="text-sm font-semibold">Uploading, extracting text, and indexing chunks...</span>
            </div>
          ) : (
            <>
              <UploadCloud className="w-10 h-10 text-indigo-500 mx-auto mb-2.5" />
              <div className="font-semibold text-sm">Drag &amp; drop files here, or click to browse</div>
              <div className="text-xs text-slate-500 mt-1">
                Supports multiple files: PDF, DOCX, PPT/PPTX, TXT, JPG, PNG (up to 25MB each)
              </div>
            </>
          )}
        </div>
      </div>

      {/* Document List */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="font-bold text-base flex items-center gap-2">
            <FolderUp className="w-4 h-4 text-indigo-500" />
            Uploaded Files ({docs.length})
          </h2>
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="py-10 flex justify-center text-indigo-600">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : docs.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">No study materials uploaded yet.</p>
        ) : (
          <div className="space-y-3">
            {docs.map((doc) => (
              <div
                key={doc.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="font-semibold text-sm truncate">{doc.original_filename}</span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold uppercase">
                      {doc.file_type}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-[10px] font-semibold capitalize">
                      {doc.doc_category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 ${
                        doc.extraction_status === "completed"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" /> {doc.extraction_status} ({doc.chunk_count} chunks)
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {doc.page_count} page(s) · {(doc.file_size_bytes / 1024).toFixed(1)} KB
                    {doc.extraction_error && <span className="text-amber-600 ml-2">· {doc.extraction_error}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={doc.subject_id || ""}
                    onChange={(e) => handleAssociateSubject(doc.id, e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    aria-label="Associate subject"
                  >
                    <option value="">Unassigned</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => openPreview(doc)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-semibold flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                  <button
                    onClick={() => {
                      setReplacingId(doc.id);
                      replaceInputRef.current?.click();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-semibold flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Replace
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    title="Delete file"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* File Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">{previewDoc.original_filename}</h3>
                <p className="text-xs text-slate-500">
                  {previewDoc.page_count} page(s) · {previewDoc.chunk_count} indexed chunks
                </p>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4">
              {previewImageUrl && (
                <img
                  src={previewImageUrl}
                  alt={previewDoc.original_filename}
                  className="max-h-72 rounded-xl border border-slate-200 mx-auto"
                />
              )}
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Extracted Text Content
                </div>
                <pre className="whitespace-pre-wrap text-xs bg-slate-50 dark:bg-slate-800/70 p-4 rounded-xl border border-slate-200 dark:border-slate-700 font-sans leading-relaxed">
                  {previewDoc.extracted_text || previewDoc.extraction_error || "No extracted text."}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
