from sqlalchemy import Column, Integer, String, DateTime, Enum, Text
from sqlalchemy.sql import func
import enum
from .database import Base

class ProcessingStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"

class Book(Base):
    __tablename__ = "books"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, unique=True, index=True)
    title = Column(String, nullable=True)
    author = Column(String, nullable=True)
    upload_date = Column(DateTime(timezone=True), server_default=func.now())
    status = Column(Enum(ProcessingStatus), default=ProcessingStatus.PENDING)
    chunk_count = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)

class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(String, index=True) # ID of the assistant message
    score = Column(Integer) # 1 for up, -1 for down
    comment = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Evaluation(Base):
    __tablename__ = "evaluations"

    id = Column(Integer, primary_key=True, index=True)
    message_id = Column(String, index=True)
    metric_name = Column(String) # e.g., "faithfulness", "relevance"
    score = Column(Integer) # 0-100 or 0-1
    details = Column(Text, nullable=True) # JSON string or text explanation
    created_at = Column(DateTime(timezone=True), server_default=func.now())
