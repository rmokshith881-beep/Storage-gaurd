from sqlalchemy import (
    Column, String, Integer, Numeric, Boolean, Date, DateTime, ForeignKey, Text, Float, JSON,
    ARRAY, Index, func, UniqueConstraint
)
from sqlalchemy.dialects.postgresql import UUID, JSONB

from app.connections.postgres_connection import engine, Base
from app.core.config import settings
from sqlalchemy.orm import relationship, sessionmaker
import enum
import uuid
import os
from dotenv import load_dotenv
from sqlalchemy.sql import expression
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from datetime import datetime
from sqlalchemy import MetaData

# Ensure all tables target the configured schema (default 'public')
Base.metadata.schema = getattr(settings, "db_schema", "public")

# ---------------- ENUM Types ---------------- #
class UserRole(enum.Enum):
    vendor = "vendor"
    farmer = "farmer"
    buyer = "buyer"
    admin = "admin"
    agri_copilot = "agri_copilot"
    officer = "officer"
    landowner = "landowner"

class ServiceType(enum.Enum):
    seed_supply = "seed_supply"
    drone_spraying = "drone_spraying"
    soil_testing = "soil_testing"
    tractor_rental = "tractor_rental"
    logistics = "logistics"
    storage = "storage"
    input_supply = "input_supply"
    other = "other"

class RfqStatus(enum.Enum):
    open = "open"
    under_review = "under_review"
    awarded = "awarded"
    cancelled = "cancelled"
    expired = "expired"
    closed = "closed"

class BidStatus(enum.Enum):
    submitted = "submitted"
    withdrawn = "withdrawn"
    won = "won"
    lost = "lost"
    expired = "expired"
    countered = "countered"

class JobStatus(enum.Enum):
    new = "new"
    in_progress = "in_progress"
    on_hold = "on_hold"
    completed = "completed"
    cancelled = "cancelled"
    sla_breached = "sla_breached"

class InvoiceStatus(enum.Enum):
    draft = "draft"
    issued = "issued"
    paid = "paid"
    void = "void"

class PaymentMethod(enum.Enum):
    upi = "upi"
    card = "card"
    netbanking = "netbanking"
    cash = "cash"
    wallet = "wallet"
    escrow = "escrow"
    bank_transfer = "bank_transfer"

class PaymentStatus(enum.Enum):
    pending = "pending"
    succeeded = "succeeded"
    failed = "failed"
    refunded = "refunded"
    disputed = "disputed"

class InventoryStatus(enum.Enum):
    active = "active"
    inactive = "inactive"
    out_of_stock = "out_of_stock"

class ApprovalStatus(enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    modified = "modified"

class LandUse(enum.Enum):
    cultivated = "cultivated"
    fallow = "fallow"
    leased = "leased"
    mixed = "mixed"

class SeedingMethod(enum.Enum):
    manual = "manual"
    tractor = "tractor"
    drone = "drone"

class IrrigationMethod(enum.Enum):
    drip = "drip"
    flood = "flood"
    sprinkler = "sprinkler"

class LandUseEnum(enum.Enum):
    cultivated = "cultivated"
    fallow = "fallow"
    leased = "leased"
    mixed = "mixed"

class BusinessTypeEnum(enum.Enum):
    equipment_supplier = "equipment_supplier"
    seed_supplier = "seed_supplier"
    fertilizer_supplier = "fertilizer_supplier"
    pesticide_supplier = "pesticide_supplier"
    service_provider = "service_provider"
    technology_provider = "technology_provider"

class BuyerBusinessTypeEnum(enum.Enum):
    retailer = "retailer"
    wholesaler = "wholesaler"
    processor = "processor"
    exporter = "exporter"

class LeaseType(enum.Enum):
    seasonal = "seasonal"
    annual = "annual"
    multi_year = "multi_year"
    sharecropping = "sharecropping"
    cash_rent = "cash_rent"

class WorkType(enum.Enum):
    land_onboarding = "land_onboarding"
    soil_test_portable = "soil_test_portable" 
    drone_lab_testing = "drone_lab_testing"

class WorkStatus(enum.Enum):
    assigned = "assigned"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"

class WorkPriority(enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    urgent = "urgent"

class LeaseStatus(enum.Enum):
    active = "active"
    pending = "pending"
    expired = "expired"
    terminated = "terminated"
    cancelled = "cancelled"

class StorageType(str, enum.Enum):
    cold_storage = "cold_storage"
    dry_storage  = "dry_storage"
    transport    = "transport"
    processing   = "processing"

class StorageJobStatus(str, enum.Enum):
    SCHEDULED  = "SCHEDULED"
    IN_STORAGE = "IN_STORAGE"
    RELEASED   = "RELEASED"
    CLOSED     = "CLOSED"
    DISPUTE    = "DISPUTE"

class StorageProofType(str, enum.Enum):
    INTAKE   = "INTAKE"
    DISPATCH = "DISPATCH"

# ---------------- User ---------------- #
class User(Base):
    __tablename__ = "users"
    
    # Primary fields
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    custom_id = Column(String(20), unique=True, index=True)
    role = Column(String(32), nullable=False)
    
    # Authentication fields
    email = Column(String, unique=True, nullable=False, index=True)
    phone = Column(String, unique=True, nullable=False, index=True)
    full_name = Column(String, nullable=False)
    password_hash = Column(String, nullable=False)
    
    # Address fields
    address_line1 = Column(String(255))
    address_line2 = Column(String(255), nullable=True)
    city = Column(String(100))
    state = Column(String(100))
    mandal = Column(String(100), nullable=True)  # Mandal field added
    country = Column(String(100), default="IN")
    postal_code = Column(String(20))
    
    # Additional fields from second schema
    locale = Column(String, default="en-IN")
    subscription_status = Column(String, default="free")
    
    # Status fields
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    verification_token = Column(String)
    verification_token_expires = Column(DateTime(timezone=True))
    last_login = Column(DateTime(timezone=True))
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())
    
    # Relationships
    farmer = relationship("Farmer", back_populates="user", uselist=False, cascade="all, delete-orphan", 
                         foreign_keys="Farmer.user_id")
    landowner = relationship("Landowner", back_populates="user", uselist=False, cascade="all, delete-orphan",
                           foreign_keys="Landowner.user_id")
    vendor = relationship("Vendor", back_populates="user", uselist=False, cascade="all, delete-orphan",
                        foreign_keys="Vendor.user_id")
    buyer = relationship("Buyer", back_populates="user", uselist=False, cascade="all, delete-orphan",
                        foreign_keys="Buyer.user_id")
    agri_copilot = relationship("AgriCopilot", 
                               back_populates="user", 
                               uselist=False, 
                               cascade="all, delete-orphan",
                               foreign_keys="AgriCopilot.user_id",  # Explicitly specify which foreign key to use
                               primaryjoin="User.id == AgriCopilot.user_id")
    admin = relationship("Admin", back_populates="user", uselist=False, cascade="all, delete-orphan",
                        foreign_keys="Admin.user_id")
    officer = relationship("Officer", back_populates="user", uselist=False, cascade="all, delete-orphan",
                          foreign_keys="Officer.user_id")
    
    # Additional relationships from second schema
    recommendations = relationship("RecommendationHistory", back_populates="user")
    soil_tests = relationship("SoilTest", back_populates="user")
    
    # Indices
    __table_args__ = (
        Index("idx_user_email", "email"),
        Index("idx_user_phone", "phone"),
        Index("idx_user_custom_id", "custom_id")
    )
    
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        
    def set_custom_id(self, db):
        """Set a custom ID based on user role and sequential number"""
        role_prefixes = {
            "vendor": "VD",
            "farmer": "FM",
            "buyer": "BY",
            "admin": "AD",
            "agri_copilot": "AC",
            "officer": "OF",
            "landowner": "LO"
        }
        
        # Convert role to string if it's an enum
        role_str = self.role.value if hasattr(self.role, 'value') else str(self.role)
        
        # Get prefix based on role
        prefix = role_prefixes.get(role_str, "US")
        
        # Count existing users with same role to get next number
        count = db.query(User).filter(User.role == role_str).count()
        
        # Generate custom ID (e.g., VD00001 for first vendor)
        self.custom_id = f"{prefix}{str(count + 1).zfill(5)}"
        if not self.custom_id:
            self.custom_id = generate_user_id(role_str, self.id, None)
    
    @property
    def is_authenticated(self):
        """Check if user is authenticated"""
        return True if self.is_active and self.is_verified else False
    
    @property
    def display_name(self):
        """Return the display name for the user"""
        if hasattr(self, 'full_name') and self.full_name:
            return self.full_name
        return self.email.split('@')[0]

# Counter dictionary to keep track of IDs for each user type
user_type_counters = {
    "farmer": 0,
    "landowner": 0,
    "vendor": 0,
    "buyer": 0,
    "agri_copilot": 0,
    "officer": 0,
    "admin": 0
}

def generate_user_id(user_type: UserRole, uuid_val: uuid.UUID, db_session=None):
    # Normalize incoming role to string (accepts enum or string)
    role_str = user_type.value if isinstance(user_type, enum.Enum) else str(user_type)
    prefix_map = {
        'farmer': 'F',
        'landowner': 'L',
        'vendor': 'V',
        'buyer': 'B',
        'agri_copilot': 'AC',
        'officer': 'OF',
        'admin': 'AD'
    }
    
    # Get the prefix for this user type
    prefix = prefix_map.get(role_str, 'U')
    
    if db_session is not None:
        try:
            # Get all custom_ids for this user type
            result = db_session.query(User.custom_id).filter(
                User.role == role_str,
                User.custom_id.like(f"{prefix}-%")
            ).all()
            
            # Extract the numeric part and find the max
            max_num = 0
            for row in result:
                if row[0]:
                    try:
                        # Extract number part after the prefix and hyphen
                        num_str = row[0].split('-', 1)[1]
                        num = int(num_str)
                        max_num = max(max_num, num)
                    except (ValueError, IndexError):
                        continue
            
            # If no existing IDs found, start from 1, else increment the max
            next_num = max_num + 1 if max_num > 0 else 1
            
            # Format the sequential number with leading zeros
            sequential_num = f"{next_num:03d}"
            return f"{prefix}-{sequential_num}"
            
        except Exception as e:
            # Log the error and fallback to counter method
            print(f"Error generating user ID: {str(e)}")
    
    # Fallback: Use the counter method if no db_session is provided or if there was an error
    user_type_counters[role_str] = user_type_counters.get(role_str, 0) + 1
    sequential_num = f"{user_type_counters[role_str]:03d}"
    return f"{prefix}-{sequential_num}"

class Admin(Base): 
    __tablename__ = "admins"
    
    # Primary and identification fields
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    
    # Admin specific fields
    is_super_admin = Column(Boolean, default=False)
    department = Column(String)
    permissions = Column(String)  # JSON string of admin permissions
    
    # Timestamps
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())
    
    # Relationships
    user = relationship("User", back_populates="admin")
    
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        # No need for custom_id as it will use the User model's custom_id

class Officer(Base):
    __tablename__ = "officers"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    jurisdiction = Column(String)
    designation = Column(String)
    department = Column(String)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())
    user = relationship("User", back_populates="officer")

# ---------------- Farmer ---------------- #
class Farmer(Base):
    __tablename__ = "farmers"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    # Common user fields
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True)
    phone = Column(String, unique=True)
    address_line1 = Column(String)
    address_line2 = Column(String)
    city = Column(String)
    state = Column(String)
    mandal = Column(String(100), nullable=True)
    postal_code = Column(String)
    country = Column(String, default="IN")
    # Farmer specific fields
    farm_size = Column(Numeric(10, 2), nullable=False)
    primary_crop_types = Column(String(500))
    years_of_experience = Column(Integer)
    farmer_location = Column(String(255))
    # Document fields
    photo_url = Column(String(500))
    aadhar_front_url = Column(String(500))
    aadhar_number = Column(String(12))
    # Verification fields
    verification_status = Column(String(32), default="pending")
    is_verified = Column(Boolean, default=False)
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    user = relationship("User", back_populates="farmer")

# ---------------- Landowner ---------------- #
class Landowner(Base):
    __tablename__ = "landowners"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    # Common user fields
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True)
    phone = Column(String, unique=True)
    address_line1 = Column(String)
    address_line2 = Column(String)
    city = Column(String)
    state = Column(String)
    mandal = Column(String(100), nullable=True)
    postal_code = Column(String)
    country = Column(String, default="IN")
    # Landowner specific fields
    total_land_area = Column(Numeric(10, 2), nullable=False)
    current_land_use = Column(String(32), nullable=False)
    managing_remotely = Column(Boolean, default=False)
    # Document fields
    photo_url = Column(String(500))
    aadhar_front_url = Column(String(500))
    aadhar_number = Column(String(12))
    # Verification fields
    verification_status = Column(String(32), default="pending")
    is_verified = Column(Boolean, default=False)
    # Timestamps
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    user = relationship("User", back_populates="landowner")

# ---------------- AgriCopilot ---------------- #
class AgriCopilot(Base):
    __tablename__ = "agri_copilots"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    custom_id = Column(String(20), unique=True, index=True)

    # Basic details
    full_name = Column(String, nullable=False)
    phone = Column(String, unique=True, nullable=False)
    email = Column(String, unique=True, nullable=False)

    # Identity
    aadhar_number = Column(String(20), nullable=False, unique=True)
    password_hash = Column(String, nullable=False)

    # Address fields (required for token-based registration)
    address_line1 = Column(String)
    address_line2 = Column(String)
    city = Column(String)
    state = Column(String)
    mandal = Column(String(100), nullable=True)  # Mandal field added
    postal_code = Column(String)
    country = Column(String, default="IN")

    # Uploaded documents
    photo_url = Column(String)
    aadhar_front_url = Column(String)

    # Verification & admin control
    is_verified = Column(Boolean, default=False)
    verified_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    verified_at = Column(DateTime(timezone=True))
    verification_status = Column(String(32), default="pending")
    verification_notes = Column(Text)

    # User Reference
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)

# Timestamps
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())

    # Relationships
    user = relationship("User", foreign_keys=[user_id], back_populates="agri_copilot")
    verifier = relationship("User", foreign_keys=[verified_by], backref="verified_copilots")
    
    def set_custom_id(self, db_session=None):
        prefix = "AC"
        if db_session is None:
            # Fallback for tests or scenarios without a db session
            import time
            self.custom_id = f"{prefix}-{int(time.time() * 1000) % 100000:05d}"
            return

        # This logic is better but can still have race conditions.
        # For a highly concurrent system, a database sequence is best.
        result = db_session.query(AgriCopilot.custom_id).filter(AgriCopilot.custom_id.like(f"{prefix}-%")).all()
        max_num = 0
        for row in result:
            if row[0]:
                try:
                    num = int(row[0].split('-', 1)[1])
                    max_num = max(max_num, num)
                except (ValueError, IndexError):
                    continue
        next_num = max_num + 1
        self.custom_id = f"{prefix}-{next_num:04d}"

# ---------------- Vendor ---------------- #
class Vendor(Base):
    __tablename__ = "vendors"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    # Common user fields
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True)
    phone = Column(String, unique=True)
    address_line1 = Column(String)
    address_line2 = Column(String)
    city = Column(String)
    state = Column(String)
    mandal = Column(String(100), nullable=True)  # Mandal field added
    postal_code = Column(String)
    country = Column(String, default="IN")
    # Vendor specific fields
    legal_name = Column(String)
    business_name = Column(String)
    gstin = Column(String)
    pan = Column(String)
    business_type = Column(String(64))
    product_services = Column(String)
    years_in_business = Column(Integer)
    service_area = Column(String)
    rating_avg = Column(Numeric(3, 2), default=0.0)
    rating_count = Column(Integer, default=0)
    verified = Column(Boolean, default=False)
    certification_status = Column(String, default="PENDING")
    # Document fields
    photo_url = Column(String(500))
    aadhar_front_url = Column(String(500))
    aadhar_number = Column(String(12))
    # Verification fields
    verification_status = Column(String(32), default="pending")
    is_verified = Column(Boolean, default=False)
    # Timestamps
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())
    user = relationship("User", back_populates="vendor")
    
    def __init__(self, **kwargs):
        for key, value in kwargs.items():
            setattr(self, key, value)

# ---------------- Buyer ---------------- #
class Buyer(Base):
    __tablename__ = "buyers"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    # Common user fields
    full_name = Column(String, nullable=False)
    email = Column(String, unique=True)
    phone = Column(String, unique=True)
    address_line1 = Column(String)
    address_line2 = Column(String)
    city = Column(String)
    state = Column(String)
    mandal = Column(String(100), nullable=True)
    postal_code = Column(String)
    country = Column(String, default="IN")
    # Buyer specific fields
    organization_name = Column(String)
    buyer_type = Column(String)
    interested_crop_types = Column(Text)
    preferred_products = Column(String)
    monthly_purchase_volume = Column(Numeric(10, 2))
    business_license_number = Column(String)
    gst_number = Column(String)
    reliability_score = Column(Numeric(3, 2), default=0.0)
    # Business location (geocoded from business address)
    business_latitude = Column(Numeric(10, 8), nullable=True)
    business_longitude = Column(Numeric(11, 8), nullable=True)
    location_last_updated = Column(DateTime(timezone=True), nullable=True)
    # Document fields
    photo_url = Column(String(500))
    aadhar_front_url = Column(String(500))
    aadhar_number = Column(String(12))
    # Verification fields
    verification_status = Column(String(32), default="pending")
    is_verified = Column(Boolean, default=False)
    # Timestamps
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now())
    user = relationship("User", back_populates="buyer")

# ---------------- PasswordResetToken ---------------- #
class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"))
    token = Column(String(255), nullable=False, unique=True)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    is_used = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    user = relationship("User")

class LandParcel(Base):
    __tablename__ = "land_parcels"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    landowner_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    parcel_name = Column(String)
    total_area = Column(Numeric(10, 2))
    latitude = Column(Float)
    longitude = Column(Float)
    survey_number = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class Plot(Base):
    __tablename__ = "plots"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    land_parcel_id = Column(UUID(as_uuid=True), ForeignKey("land_parcels.id", ondelete="CASCADE"))
    plot_name = Column(String)
    plot_area = Column(Numeric(10, 2))
    soil_type = Column(String)
    current_crop = Column(String)
    irrigation_type = Column(String)
    boundary_data = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    plot_health = relationship("SoilHealth", back_populates="plot")
    irrigation_schedules = relationship("Irrigation", back_populates="plot")
    __table_args__ = (
        Index("idx_plot_land_parcel_id", "land_parcel_id"),
    )

class SoilThreshold(Base):
    __tablename__ = "soil_thresholds"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    crop_type = Column(String(100), unique=True, nullable=False)
    optimal_ph_min = Column(Float, nullable=False)
    optimal_ph_max = Column(Float, nullable=False)

class SoilHealth(Base):
    __tablename__ = "soil_health"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    plot_id = Column(UUID(as_uuid=True), ForeignKey("plots.id", ondelete="CASCADE"))
    ph = Column(Numeric(4, 2))
    moisture = Column(Numeric(5, 2))
    npk_values = Column(JSONB)
    plot = relationship("Plot", back_populates="plot_health")

class LabReport(Base):
    __tablename__ = "lab_reports"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farmer_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    report_url = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class LandLease(Base):
    __tablename__ = "land_leases"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    landowner_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    farmer_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    land_parcel_id = Column(UUID(as_uuid=True), ForeignKey("land_parcels.id", ondelete="CASCADE"), nullable=False, index=True)
    
    lease_type = Column(String(50), nullable=False)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    rent_amount = Column(Numeric(12, 2))
    payment_frequency = Column(String(50))
    
    terms_conditions = Column(Text)
    contract_document_url = Column(String(500))
    
    status = Column(String(50), default="active", nullable=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    __table_args__ = (
        Index("idx_lease_landowner", "landowner_id"),
        Index("idx_lease_farmer", "farmer_id"),
        Index("idx_lease_status", "status"),
        Index("idx_lease_dates", "start_date", "end_date"),
    )

class WorkAssignment(Base):
    __tablename__ = "work_assignments"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    assigned_to = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    assigned_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    
    work_type = Column(String(100), nullable=False)
    description = Column(Text)
    location = Column(String(255))
    priority = Column(String(50), default="medium")
    
    status = Column(String(50), default="assigned", nullable=False)
    
    due_date = Column(DateTime(timezone=True))
    completed_at = Column(DateTime(timezone=True))
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    __table_args__ = (
        Index("idx_work_assigned_to", "assigned_to"),
        Index("idx_work_status", "status"),
        Index("idx_work_priority", "priority"),
    )

class Seed(Base):
    __tablename__ = "seeds"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farmer_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    variety = Column(String)
    quantity_kg = Column(Numeric(10, 2))
    purchase_date = Column(Date)
    vendor = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Sowing(Base):
    __tablename__ = "sowing"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    plot_id = Column(UUID(as_uuid=True), ForeignKey("plots.id"))
    seed_id = Column(UUID(as_uuid=True), ForeignKey("seeds.id"))
    sowing_date = Column(Date)
    method = Column(String)
    seed_rate_kg_per_ha = Column(Numeric(6, 2))
    expected_harvest_date = Column(Date)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class SoilTest(Base):
    __tablename__ = "soil_tests"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    requested_by = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    test_type = Column(String(50))
    status = Column(String(50), default="pending")
    scheduled_date = Column(DateTime(timezone=True))
    latitude = Column(Float)
    longitude = Column(Float)
    lab_report_url = Column(String)
    ph_value = Column(Numeric(4, 2))
    nitrogen = Column(Numeric(6, 2))
    phosphorus = Column(Numeric(6, 2))
    potassium = Column(Numeric(6, 2))
    organic_carbon = Column(Numeric(6, 2))
    recommendations = Column(Text)
    user = relationship("User", foreign_keys=[requested_by], back_populates="soil_tests")
    requester = relationship("User", foreign_keys=[requested_by])
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    __table_args__ = (
        Index("idx_soil_test_requested_by", "requested_by"),
        Index("idx_soil_test_status", "status"),
    )

class CropPlan(Base):
    __tablename__ = "crop_plans"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    plot_id = Column(UUID(as_uuid=True), ForeignKey("plots.id"))
    crop_name = Column(String)
    variety = Column(String)
    sowing_window_start = Column(Date)
    sowing_window_end = Column(Date)
    expected_harvest_date = Column(Date)
    expected_yield_kg_per_ha = Column(Numeric(10, 2))
    season = Column(String)
    plan_created_by = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    __table_args__ = (
        Index("idx_crop_plan_plot_id", "plot_id"),
        Index("idx_crop_plan_is_active", "is_active"),
    )

class Irrigation(Base):
    __tablename__ = "irrigation"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    plot_id = Column(UUID(as_uuid=True), ForeignKey("plots.id"))
    method = Column(String)
    scheduled_time = Column(DateTime(timezone=True))
    duration_minutes = Column(Integer)
    plot = relationship("Plot", back_populates="irrigation_schedules")

class VendorSchedule(Base):
    __tablename__ = "vendor_schedules"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    vendor_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    service_date = Column(Date)
    service_type = Column(String)
    location = Column(String)
    status = Column(String, default="scheduled")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Rfq(Base):
    __tablename__ = "rfqs"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    buyer_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    title = Column(String)
    description = Column(Text)
    service_type = Column(String)
    deadline = Column(DateTime(timezone=True))
    status = Column(String, default="open")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Bid(Base):
    __tablename__ = "bids"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rfq_id = Column(UUID(as_uuid=True), ForeignKey("rfqs.id"))
    vendor_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    amount = Column(Numeric(12, 2))
    delivery_time_days = Column(Integer)
    notes = Column(Text)
    status = Column(String, default="submitted")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class JobAward(Base):
    __tablename__ = "job_awards"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rfq_id = Column(UUID(as_uuid=True), ForeignKey("rfqs.id"))
    bid_id = Column(UUID(as_uuid=True), ForeignKey("bids.id"))
    awarded_at = Column(DateTime(timezone=True), server_default=func.now())

class Job(Base):
    __tablename__ = "jobs"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_award_id = Column(UUID(as_uuid=True), ForeignKey("job_awards.id"))
    vendor_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    buyer_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    title = Column(String)
    description = Column(Text)
    service_type = Column(String)
    status = Column(String, default="new")
    start_date = Column(DateTime(timezone=True))
    completion_date = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class Invoice(Base):
    __tablename__ = "invoices"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id = Column(UUID(as_uuid=True), ForeignKey("jobs.id"))
    vendor_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    buyer_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    invoice_number = Column(String, unique=True)
    invoice_date = Column(Date)
    due_date = Column(Date)
    subtotal = Column(Numeric(12, 2))
    tax_amount = Column(Numeric(12, 2))
    total_amount = Column(Numeric(12, 2))
    status = Column(String, default="draft")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class InvoiceItem(Base):
    __tablename__ = "invoice_items"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    invoice_id = Column(UUID(as_uuid=True), ForeignKey("invoices.id"))
    description = Column(String)
    quantity = Column(Numeric(10, 2))
    unit_price = Column(Numeric(10, 2))
    amount = Column(Numeric(12, 2))

class Payment(Base):
    __tablename__ = "payments"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    invoice_id = Column(UUID(as_uuid=True), ForeignKey("invoices.id"))
    payer_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    amount = Column(Numeric(12, 2))
    payment_method = Column(String)
    transaction_id = Column(String)
    status = Column(String, default="pending")
    payment_date = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class InputRequest(Base):
    __tablename__ = "input_requests"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farmer_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    input_type = Column(String)
    quantity = Column(Numeric(10, 2))
    unit = Column(String)
    requested_date = Column(Date)
    delivery_address = Column(String)
    status = Column(String, default="pending")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Subsidy(Base):
    __tablename__ = "subsidies"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farmer_id = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    subsidy_type = Column(String)
    amount = Column(Numeric(12, 2))
    eligibility_criteria = Column(Text)
    application_status = Column(String, default="pending")
    applied_date = Column(Date)
    approved_date = Column(Date)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class WeatherData(Base):
    __tablename__ = "weather_data"
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    latitude = Column(Float)
    longitude = Column(Float)
    temperature = Column(Numeric(5, 2))
    humidity = Column(Numeric(5, 2))
    rainfall = Column(Numeric(6, 2))
    wind_speed = Column(Numeric(5, 2))
    weather_condition = Column(String)
    forecast_date = Column(Date)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    __table_args__ = (
        Index("idx_weather_forecast_date", "forecast_date"),
    )

class CropRecommendation(Base):
    __tablename__ = "crop_recommendations"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farmer_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    plot_id = Column(UUID(as_uuid=True), ForeignKey("plots.id", ondelete="CASCADE"), nullable=True, index=True)
    
    soil_type = Column(String(100))
    ph_level = Column(Numeric(4, 2))
    npk_values = Column(JSONB)
    climate_zone = Column(String(100))
    rainfall_mm = Column(Numeric(7, 2))
    temperature_avg = Column(Numeric(5, 2))
    
    recommended_crops = Column(ARRAY(String))
    crop_scores = Column(JSONB)
    season = Column(String(50))
    
    reasoning = Column(Text)
    confidence_score = Column(Numeric(4, 2))
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
    
    __table_args__ = (
        Index("idx_recommendation_farmer", "farmer_id"),
        Index("idx_recommendation_plot", "plot_id"),
        Index("idx_recommendation_created", "created_at"),
    )

class RecommendationHistory(Base):
    __tablename__ = "recommendation_history"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    
    # Input parameters
    soil_ph = Column(Numeric(4, 2))
    soil_type = Column(String(50))
    nitrogen = Column(Numeric(8, 2))
    phosphorus = Column(Numeric(8, 2))
    potassium = Column(Numeric(8, 2))
    temperature = Column(Numeric(5, 2))
    humidity = Column(Numeric(5, 2))
    rainfall = Column(Numeric(7, 2))
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    
    # Recommendation output
    recommended_crops = Column(ARRAY(String))
    crop_scores = Column(JSONB)
    reasoning = Column(Text)
    model_confidence = Column(Numeric(5, 4))
    
    # Metadata
    recommendation_type = Column(String(50))
    model_version = Column(String(50))
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    
    # Relationship
    user = relationship("User", back_populates="recommendations")
    
    __table_args__ = (
        Index("idx_recommendation_history_user_id", "user_id"),
        Index("idx_recommendation_history_created_at", "created_at"),
    )

class CropProfile(Base):
    __tablename__ = "crop_profiles"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    crop_name = Column(String(100), unique=True, nullable=False, index=True)
    
    optimal_soil_ph_min = Column(Numeric(4, 2))
    optimal_soil_ph_max = Column(Numeric(4, 2))
    optimal_temperature_min = Column(Numeric(5, 2))
    optimal_temperature_max = Column(Numeric(5, 2))
    optimal_rainfall_min = Column(Numeric(7, 2))
    optimal_rainfall_max = Column(Numeric(7, 2))
    
    nitrogen_requirement = Column(String(50))
    phosphorus_requirement = Column(String(50))
    potassium_requirement = Column(String(50))
    
    growth_duration_days = Column(Integer)
    suitable_seasons = Column(ARRAY(String))
    suitable_soil_types = Column(ARRAY(String))
    
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

class StorageLocation(Base):
    __tablename__ = "storage_locations"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    vendor_id = Column(PGUUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"))
    name = Column(String(200), nullable=False)
    address = Column(Text)
    latitude = Column(Float)
    longitude = Column(Float)
    storage_type = Column(String(50))
    capacity_kg = Column(Numeric(12, 2))
    available_capacity_kg = Column(Numeric(12, 2))
    rate_per_kg_per_day = Column(Numeric(10, 2))
    features = Column(JSON, default=dict)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), onupdate=datetime.utcnow)
    bids = relationship("StorageBid", back_populates="location")

class StorageRFQ(Base):
    __tablename__ = "storage_rfq"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farmer_id = Column(PGUUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"))
    crop_type = Column(String(120), nullable=False)
    quantity_kg = Column(Numeric(12, 2), nullable=False)
    duration_days = Column(Integer, nullable=False)
    preferred_latitude = Column(Float)
    preferred_longitude = Column(Float)
    max_distance_km = Column(Numeric(6, 2), default=50.0)
    storage_type_required = Column(String(50))
    deadline = Column(DateTime(timezone=True), nullable=False)
    status = Column(String(20), default="open")
    awarded_bid_id = Column(PGUUID(as_uuid=True), ForeignKey("storage_bids.id", ondelete="SET NULL"))
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    bids = relationship("StorageBid", back_populates="rfq", foreign_keys="StorageBid.rfq_id")
    inspection = relationship("CropInspection", back_populates="rfq", uselist=False)

class StorageBid(Base):
    __tablename__ = "storage_bids"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rfq_id = Column(PGUUID(as_uuid=True), ForeignKey("storage_rfq.id", ondelete="CASCADE"))
    location_id = Column(PGUUID(as_uuid=True), ForeignKey("storage_locations.id", ondelete="SET NULL"))
    vendor_id = Column(PGUUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"))
    rate_per_kg_per_day = Column(Numeric(10, 2), nullable=False)
    estimated_cost = Column(Numeric(12, 2), nullable=False)
    notes = Column(Text)
    status = Column(String(20), default="submitted")
    submitted_at = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    rfq = relationship("StorageRFQ", back_populates="bids", foreign_keys=[rfq_id])
    location = relationship("StorageLocation", back_populates="bids")

class StorageJob(Base):
    __tablename__ = "storage_jobs"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    rfq_id = Column(PGUUID(as_uuid=True), ForeignKey("storage_rfq.id", ondelete="SET NULL"))
    bid_id = Column(PGUUID(as_uuid=True), ForeignKey("storage_bids.id", ondelete="SET NULL"))
    farmer_id = Column(PGUUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"))
    vendor_id = Column(PGUUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"))
    location_id = Column(PGUUID(as_uuid=True), ForeignKey("storage_locations.id", ondelete="SET NULL"))
    status = Column(String(20), default="SCHEDULED")
    intake_date = Column(Date)
    release_date = Column(Date)
    quantity_kg = Column(Numeric(12, 2))
    daily_rate = Column(Numeric(10, 2))
    total_cost = Column(Numeric(12, 2))
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    proofs = relationship("StorageProof", back_populates="job")

class StorageProof(Base):
    __tablename__ = "storage_proofs"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id = Column(PGUUID(as_uuid=True), ForeignKey("storage_jobs.id", ondelete="CASCADE"))
    proof_type = Column(String(20), nullable=False)
    image_url = Column(String(500))
    weight_kg = Column(Numeric(12, 2))
    notes = Column(Text)
    uploaded_at = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    job = relationship("StorageJob", back_populates="proofs")

class SLABreach(Base):
    __tablename__ = "sla_breaches"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id = Column(PGUUID(as_uuid=True), ForeignKey("storage_jobs.id", ondelete="SET NULL"))
    breach_type = Column(String(100), nullable=False)
    threshold = Column(Float)
    occurred_at = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)
    resolved_at = Column(DateTime(timezone=True))
    resolution_notes = Column(Text)


class CropInspection(Base):
    __tablename__ = "crop_inspections"

    id = Column(PGUUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    farmer_id = Column(PGUUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"))
    crop_detected = Column(String(120))
    grade = Column(String(16))
    defects = Column(JSON, default=dict)
    recommendation = Column(Text)
    image_urls = Column(JSON, default=list)
    rfq_id = Column(PGUUID(as_uuid=True), ForeignKey("storage_rfq.id", ondelete="SET NULL"))
    rfq = relationship("StorageRFQ", back_populates="inspection", uselist=False)
    created_at = Column(DateTime(timezone=True), default=datetime.utcnow, nullable=False)

# Database initialization function - called explicitly, not during import
def create_tables():
    """Create all database tables. Call this during application startup."""
    try:
        Base.metadata.create_all(bind=engine)
        print("Database tables created successfully.")
    except Exception as e:
        print(f"Error creating database tables: {e}")
        raise
