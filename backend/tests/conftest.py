import os
import tempfile

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/t.db"
os.environ["UPLOAD_DIR"] = tempfile.mkdtemp()
