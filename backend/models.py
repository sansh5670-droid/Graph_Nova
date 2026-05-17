from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, Date
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, date
from database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    trades = relationship("Trade", back_populates="user", cascade="all, delete-orphan")
    morning_briefs = relationship("MorningBrief", back_populates="user", cascade="all, delete-orphan")
    strategies = relationship("Strategy", back_populates="user", cascade="all, delete-orphan")
    journals = relationship("Journal", back_populates="user", cascade="all, delete-orphan")

class Trade(Base):
    __tablename__ = "trades"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    journal_id = Column(Integer, ForeignKey("journals.id", ondelete="SET NULL"), nullable=True)
    date = Column(Date, nullable=False)
    instrument = Column(String, nullable=False)
    trade_type = Column(String, nullable=False)
    direction = Column(String, nullable=False)
    entry_price = Column(Float, nullable=False)
    exit_price = Column(Float, nullable=False)
    quantity = Column(Float, nullable=False)
    pnl = Column(Float, nullable=False)
    strategy = Column(String, nullable=True)
    outcome = Column(String, nullable=False)
    emotion = Column(String, nullable=True)
    rule_violation = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    user = relationship("User", back_populates="trades")

class MorningBrief(Base):
    __tablename__ = "morning_briefs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    date = Column(Date, nullable=False)
    plan = Column(Text, nullable=False)
    ai_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    user = relationship("User", back_populates="morning_briefs")

class Strategy(Base):
    __tablename__ = "strategies"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    timeframe = Column(String, nullable=True)
    market_type = Column(String, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    user = relationship("User", back_populates="strategies")

class Journal(Base):
    __tablename__ = "journals"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    market_type = Column(String, nullable=False, default="stocks")
    description = Column(Text, nullable=True)
    color = Column(String, default="#1D9E75")
    is_default = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())
    user = relationship("User", back_populates="journals")

# Pydantic Schemas
class UserCreate(BaseModel):
    email: str
    username: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: int
    email: str
    username: str
    created_at: datetime
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class TradeCreate(BaseModel):
    date: date
    instrument: str
    trade_type: str
    direction: str
    entry_price: float
    exit_price: float
    quantity: float
    strategy: Optional[str] = None
    emotion: Optional[str] = None
    rule_violation: Optional[str] = None
    notes: Optional[str] = None
    journal_id: Optional[int] = None

class TradeResponse(BaseModel):
    id: int
    user_id: int
    journal_id: Optional[int] = None
    date: date
    instrument: str
    trade_type: str
    direction: str
    entry_price: float
    exit_price: float
    quantity: float
    pnl: float
    strategy: Optional[str] = None
    outcome: str
    emotion: Optional[str] = None
    rule_violation: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

class MorningBriefCreate(BaseModel):
    plan: str
    date: Optional[date] = None

class MorningBriefResponse(BaseModel):
    id: int
    user_id: int
    date: date
    plan: str
    ai_summary: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

class StrategyCreate(BaseModel):
    name: str
    description: Optional[str] = None
    timeframe: Optional[str] = None
    market_type: Optional[str] = None

class StrategyResponse(BaseModel):
    id: int
    user_id: int
    name: str
    description: Optional[str] = None
    timeframe: Optional[str] = None
    market_type: Optional[str] = None
    created_at: datetime
    class Config:
        from_attributes = True

class JournalCreate(BaseModel):
    name: str
    market_type: str = "stocks"
    description: Optional[str] = None
    color: Optional[str] = "#1D9E75"
    is_default: bool = False

class JournalResponse(BaseModel):
    id: int
    user_id: int
    name: str
    market_type: str
    description: Optional[str] = None
    color: str
    is_default: bool
    created_at: datetime
    class Config:
        from_attributes = True
