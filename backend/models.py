from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text, Date, JSON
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
    initial_capital = Column(Float, nullable=True, default=0.0)
    referral_code              = Column(String, unique=True, nullable=True)
    referred_by_id             = Column(Integer, ForeignKey("users.id"), nullable=True)
    plan                       = Column(String, nullable=False, default="free")  # free | pro
    razorpay_subscription_id   = Column(String, nullable=True, index=True)
    subscription_status        = Column(String, nullable=True)  # created | authenticated | active | halted | cancelled | completed | expired
    plan_expires_at            = Column(DateTime, nullable=True)
    created_at                 = Column(DateTime, server_default=func.now())
    trades = relationship("Trade", back_populates="user", cascade="all, delete-orphan")
    morning_briefs = relationship("MorningBrief", back_populates="user", cascade="all, delete-orphan")
    strategies = relationship("Strategy", back_populates="user", cascade="all, delete-orphan")
    journals = relationship("Journal", back_populates="user", cascade="all, delete-orphan")
    broker_connections = relationship("BrokerConnection", back_populates="user", cascade="all, delete-orphan")
    checklist_items    = relationship("ChecklistItem",    back_populates="user", cascade="all, delete-orphan")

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
    stop_loss = Column(Float, nullable=True)
    quantity = Column(Float, nullable=False)
    pnl = Column(Float, nullable=False)
    fees = Column(Float, nullable=True, default=0.0)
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
    status = Column(String, nullable=False, default="Active")   # Active | Testing | Retired
    playbook = Column(JSON, nullable=True)                       # { thesis, entry[], exit[], risk{}, conditions[], avoid, market }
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

class ChecklistItem(Base):
    __tablename__ = "checklist_items"
    id         = Column(Integer, primary_key=True, index=True)
    user_id    = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    text       = Column(String, nullable=False)
    category   = Column(String, nullable=False, default="pre")  # pre | during | post
    position   = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, server_default=func.now())
    user       = relationship("User", back_populates="checklist_items")

class BrokerConnection(Base):
    __tablename__ = "broker_connections"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    broker = Column(String, nullable=False)   # "dhan" | "upstox" | "angelone" | "delta"
    credentials = Column(Text, nullable=False)  # JSON string
    last_synced_at = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())
    user = relationship("User", back_populates="broker_connections")


# Pydantic Schemas
class UserCreate(BaseModel):
    email: str
    username: str
    password: str
    referral_code: Optional[str] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: int
    email: str
    username: str
    plan: str = "free"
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
    stop_loss: Optional[float] = None
    quantity: float
    fees: Optional[float] = 0.0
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
    stop_loss: Optional[float] = None
    quantity: float
    pnl: float
    fees: Optional[float] = 0.0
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
    status: Optional[str] = "Active"
    playbook: Optional[dict] = None

class StrategyResponse(BaseModel):
    id: int
    user_id: int
    name: str
    description: Optional[str] = None
    timeframe: Optional[str] = None
    market_type: Optional[str] = None
    status: str = "Active"
    playbook: Optional[dict] = None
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


class BrokerConnectRequest(BaseModel):
    broker: str
    credentials: dict   # varies by broker


class BrokerConnectionResponse(BaseModel):
    id: int
    broker: str
    is_active: bool
    last_synced_at: Optional[datetime] = None
    created_at: datetime
    class Config:
        from_attributes = True
