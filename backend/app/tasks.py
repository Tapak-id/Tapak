import os

from celery import Celery

from .db import SessionLocal
from .models import Home
from .services import AnalysisError, run_analysis

celery_app = Celery("tapak", broker=os.getenv("REDIS_URL", "redis://localhost:6379/0"))
celery_app.conf.task_always_eager = os.getenv("CELERY_EAGER") == "1"


@celery_app.task(name="tapak.analisis")
def analisis(home_id: int):
    with SessionLocal() as db:
        home = db.get(Home, home_id)
        try:
            run_analysis(db, home)
        except AnalysisError as e:
            home.analysis_status, home.analysis_error = "gagal", e.message
            db.commit()
        except Exception:
            home.analysis_status, home.analysis_error = "gagal", "Analisis gagal, coba lagi"
            db.commit()
            raise
