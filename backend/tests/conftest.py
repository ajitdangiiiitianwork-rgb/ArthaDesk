import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.database import Base, get_db
from app.main import app

# Reuse .env username/password, just swap the database name to arthadesk_test_db
TEST_DATABASE_URL=settings.DATABASE_URL.rsplit("/", 1)[0] + "/arthadesk_test_db"

test_engine=create_engine(TEST_DATABASE_URL)
TestingSessionLocal=sessionmaker(autocommit=False, autoflush=False, bind=test_engine)



@pytest.fixture()
def db_session():
  Base.metadata.drop_all(bind=test_engine)
  Base.metadata.create_all(bind=test_engine)
  db=TestingSessionLocal()

  try:
    yield db
  finally:
    db.close()
    Base.metadata.drop_all(bind=test_engine)

@pytest.fixture()
def client(db_session):
  def override_get_db():
    yield db_session

  app.dependency_overrides[get_db] = override_get_db
  yield TestClient(app)
  app.dependency_overrides.clear()
  