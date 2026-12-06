---
name: verify-harness
description: Run the deterministic LearnMate AI verification harness (backend pytest, frontend TypeScript + Vite build, and Karpathy wiki linter).
---

# Verify Harness Skill

Run the unified verification script from the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\harness_verify.ps1
```

All three gates must exit `0`:
1. `backend/.venv/Scripts/pytest.exe -v`
2. `frontend`: `npm run build` (`tsc -b && vite build`)
3. `scripts/wiki_lint.py`
