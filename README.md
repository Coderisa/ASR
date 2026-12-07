# IndicASR — Annotation Platform for Indian Speech

An AI-assisted annotation workspace for Indian-language speech. Three tasks in one place: language identification, speech-to-text, and voice cloning. Every task pre-labels with an AI model, then asks the annotator to confirm — so corrections become ground truth, and model accuracy is measured for free.

Built at C-DAC. Powered by MMS-LID-1024, IndicConformer, and Whisper.

---

git clone https://github.com/YOUR_USERNAME/ASR.git
cd ASR
cd backend
# Install dependencies
pip install fastapi uvicorn python-multipart sqlmodel pyjwt "pwdlib[argon2]" email-validator torch transformers librosa soundfile

Set the JWT secret key. Open backend/auth.py and replace the placeholder:

python
SECRET_KEY = "REPLACE_THIS_WITH_A_REAL_64_CHAR_HEX_STRING"
Generate a real value with:

bash
python -c "import secrets; print(secrets.token_hex(32))"
Paste the output into auth.py. Do not commit the real key to Git — keep your local copy, and never push it.

Start the backend:

bash
python server.py
You should see:

text
INFO:     Uvicorn running on http://127.0.0.1:8000

#Frontend setup
Open a second terminal (leave the backend running):

bash
cd frontend
npm install
npm run dev
You should see:

text
VITE v… ready in … ms
➜ Local: http://localhost:5173/


1. Get the latest code
bash
git checkout main
git pull origin main
2. Create a branch for your work
Name it after what you are building:

bash
git checkout -b feature/language-id-confidence
git checkout -b fix/login-redirect
git checkout -b docs/api-reference
Prefixes: feature/, fix/, docs/, refactor/.

3. Make changes, commit, push
bash
git add .
git commit -m "Add confidence ring to language-id result card"
git push -u origin feature/language-id-confidence
4. Open a Pull Request
On GitHub, go to your branch. Click Compare & pull request. Write a short description of what changed and why. Request a review from another group member.

5. After your PR is merged
bash
git checkout main
git pull origin main
git branch -d feature/language-id-confidence   # delete local branch
Rules
Never push to main directly. Always use a branch and a PR.

Never commit auth.db — it contains user password hashes.

Never commit node_modules/ or venv/.

Never commit your real SECRET_KEY or Hugging Face token.

One PR = one feature or fix. Keep them small so review is easy.

If your PR touches the backend, test it locally with python server.py before pushing.

Environment variables
Create a .env file in backend/ for anything secret. This file is in .gitignore and will not be committed.

text
SECRET_KEY=your_64_char_hex_string_here
HF_TOKEN=hf_your_huggingface_token_if_needed
