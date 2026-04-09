from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends, UploadFile, File, Query, Response, BackgroundTasks
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
from bson import ObjectId
import requests
import io
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image as RLImage
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib import colors
import qrcode
from io import BytesIO

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Auth constants
JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ.get('JWT_SECRET')
APP_NAME = "jemima"

# Object Storage
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
storage_key = None

# Create the main app
app = FastAPI(title="JEMIMA - Training Center Management")
api_router = APIRouter(prefix="/api")

# Password hashing functions
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

# JWT token functions
def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=8),
        "type": "access"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

# Object Storage functions
def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    try:
        resp = requests.post(
            f"{STORAGE_URL}/init",
            json={"emergent_key": EMERGENT_KEY},
            timeout=30
        )
        resp.raise_for_status()
        storage_key = resp.json()["storage_key"]
        return storage_key
    except Exception as e:
        logging.error(f"Storage init failed: {e}")
        raise

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data,
        timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str) -> tuple:
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key},
        timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# Auth helper
async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Role checker
def require_roles(*allowed_roles):
    async def role_checker(user: dict = Depends(get_current_user)):
        if user["role"] not in allowed_roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return role_checker

# Models
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: str = "learner"

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class ProgramCreate(BaseModel):
    name: str
    description: str
    duration_months: int
    total_cost: float

class ModuleCreate(BaseModel):
    name: str
    code: str
    hours: int
    program_id: str
    description: Optional[str] = ""

class LearnerCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: str
    date_of_birth: str
    address: str
    program_id: str
    session_id: str

class AcademicYearCreate(BaseModel):
    name: str
    start_date: str
    end_date: str

class SessionCreate(BaseModel):
    name: str
    academic_year_id: str
    start_date: str
    end_date: str
    programs: List[str] = []

class GradeCreate(BaseModel):
    learner_id: str
    module_id: str
    session_id: str
    continuous_assessment: float
    final_exam: float

class AttendanceCreate(BaseModel):
    learner_id: str
    module_id: str
    session_id: str
    date: str
    status: str  # present, absent, late, justified
    justification: Optional[str] = ""

# Auth endpoints
@api_router.post("/auth/register")
async def register(data: RegisterRequest, response: Response):
    email = data.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed = hash_password(data.password)
    user_doc = {
        "_id": ObjectId(),
        "email": email,
        "password_hash": hashed,
        "name": data.name,
        "role": data.role if data.role in ["administrator", "director", "training_manager", "instructor", "accountant", "secretary", "learner", "partner_company"] else "learner",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "is_active": True
    }
    await db.users.insert_one(user_doc)
    
    user_id = str(user_doc["_id"])
    access_token = create_access_token(user_id, email, user_doc["role"])
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=28800, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    user_doc["_id"] = user_id
    user_doc.pop("password_hash")
    return user_doc

@api_router.post("/auth/login")
async def login(data: LoginRequest, response: Response):
    email = data.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user.get("is_active", True):
        raise HTTPException(status_code=403, detail="Account is inactive")
    
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email, user["role"])
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=28800, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    user["_id"] = user_id
    user.pop("password_hash")
    return user

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return user

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token")
    response.delete_cookie("refresh_token")
    return {"message": "Logged out"}

# Programs endpoints
@api_router.post("/programs")
async def create_program(data: ProgramCreate, user: dict = Depends(require_roles("administrator", "director", "training_manager"))):
    program_doc = {
        "_id": ObjectId(),
        "name": data.name,
        "description": data.description,
        "duration_months": data.duration_months,
        "total_cost": data.total_cost,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "is_active": True
    }
    await db.programs.insert_one(program_doc)
    program_doc["_id"] = str(program_doc["_id"])
    return program_doc

@api_router.get("/programs")
async def get_programs(user: dict = Depends(get_current_user)):
    programs = await db.programs.find({}, {"_id": 0, "id": {"$toString": "$_id"}}).to_list(1000)
    for p in programs:
        if "_id" in p:
            p["id"] = str(p["_id"])
            del p["_id"]
    cursor = db.programs.find({})
    programs = []
    async for p in cursor:
        p["_id"] = str(p["_id"])
        programs.append(p)
    return programs

@api_router.get("/programs/{program_id}")
async def get_program(program_id: str, user: dict = Depends(get_current_user)):
    program = await db.programs.find_one({"_id": ObjectId(program_id)})
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")
    program["_id"] = str(program["_id"])
    return program

@api_router.put("/programs/{program_id}")
async def update_program(program_id: str, data: ProgramCreate, user: dict = Depends(require_roles("administrator", "director", "training_manager"))):
    await db.programs.update_one(
        {"_id": ObjectId(program_id)},
        {"$set": data.model_dump()}
    )
    return {"message": "Program updated"}

@api_router.delete("/programs/{program_id}")
async def delete_program(program_id: str, user: dict = Depends(require_roles("administrator", "director"))):
    await db.programs.update_one(
        {"_id": ObjectId(program_id)},
        {"$set": {"is_active": False}}
    )
    return {"message": "Program deleted"}

# Modules endpoints
@api_router.post("/modules")
async def create_module(data: ModuleCreate, user: dict = Depends(require_roles("administrator", "director", "training_manager"))):
    module_doc = {
        "_id": ObjectId(),
        "name": data.name,
        "code": data.code,
        "hours": data.hours,
        "program_id": data.program_id,
        "description": data.description,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "is_active": True
    }
    await db.modules.insert_one(module_doc)
    module_doc["_id"] = str(module_doc["_id"])
    return module_doc

@api_router.get("/modules")
async def get_modules(program_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if program_id:
        query["program_id"] = program_id
    
    cursor = db.modules.find(query)
    modules = []
    async for m in cursor:
        m["_id"] = str(m["_id"])
        modules.append(m)
    return modules

@api_router.get("/modules/{module_id}")
async def get_module(module_id: str, user: dict = Depends(get_current_user)):
    module = await db.modules.find_one({"_id": ObjectId(module_id)})
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    module["_id"] = str(module["_id"])
    return module

# Learners endpoints
@api_router.post("/learners")
async def create_learner(data: LearnerCreate, user: dict = Depends(require_roles("administrator", "director", "training_manager", "secretary"))):
    # Generate student ID
    count = await db.learners.count_documents({})
    student_id = f"JEM{datetime.now().year}{str(count + 1).zfill(4)}"
    
    learner_doc = {
        "_id": ObjectId(),
        "student_id": student_id,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email.lower(),
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "address": data.address,
        "program_id": data.program_id,
        "session_id": data.session_id,
        "status": "active",
        "photo_url": "",
        "documents": [],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.learners.insert_one(learner_doc)
    learner_doc["_id"] = str(learner_doc["_id"])
    return learner_doc

@api_router.get("/learners")
async def get_learners(program_id: Optional[str] = None, session_id: Optional[str] = None, status: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if program_id:
        query["program_id"] = program_id
    if session_id:
        query["session_id"] = session_id
    if status:
        query["status"] = status
    
    cursor = db.learners.find(query)
    learners = []
    async for l in cursor:
        l["_id"] = str(l["_id"])
        learners.append(l)
    return learners

@api_router.get("/learners/{learner_id}")
async def get_learner(learner_id: str, user: dict = Depends(get_current_user)):
    learner = await db.learners.find_one({"_id": ObjectId(learner_id)})
    if not learner:
        raise HTTPException(status_code=404, detail="Learner not found")
    learner["_id"] = str(learner["_id"])
    return learner

@api_router.put("/learners/{learner_id}/status")
async def update_learner_status(learner_id: str, status: str, user: dict = Depends(require_roles("administrator", "director", "training_manager"))):
    await db.learners.update_one(
        {"_id": ObjectId(learner_id)},
        {"$set": {"status": status}}
    )
    return {"message": "Status updated"}

# Academic years endpoints
@api_router.post("/academic-years")
async def create_academic_year(data: AcademicYearCreate, user: dict = Depends(require_roles("administrator", "director"))):
    year_doc = {
        "_id": ObjectId(),
        "name": data.name,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.academic_years.insert_one(year_doc)
    year_doc["_id"] = str(year_doc["_id"])
    return year_doc

@api_router.get("/academic-years")
async def get_academic_years(user: dict = Depends(get_current_user)):
    cursor = db.academic_years.find({})
    years = []
    async for y in cursor:
        y["_id"] = str(y["_id"])
        years.append(y)
    return years

# Sessions endpoints
@api_router.post("/sessions")
async def create_session(data: SessionCreate, user: dict = Depends(require_roles("administrator", "director", "training_manager"))):
    session_doc = {
        "_id": ObjectId(),
        "name": data.name,
        "academic_year_id": data.academic_year_id,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "programs": data.programs,
        "is_active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.sessions.insert_one(session_doc)
    session_doc["_id"] = str(session_doc["_id"])
    return session_doc

@api_router.get("/sessions")
async def get_sessions(academic_year_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if academic_year_id:
        query["academic_year_id"] = academic_year_id
    
    cursor = db.sessions.find(query)
    sessions = []
    async for s in cursor:
        s["_id"] = str(s["_id"])
        sessions.append(s)
    return sessions

# Grades endpoints
@api_router.post("/grades")
async def create_grade(data: GradeCreate, user: dict = Depends(require_roles("administrator", "director", "training_manager", "instructor"))):
    average = (data.continuous_assessment * 0.4) + (data.final_exam * 0.6)
    passed = average >= 10
    
    grade_doc = {
        "_id": ObjectId(),
        "learner_id": data.learner_id,
        "module_id": data.module_id,
        "session_id": data.session_id,
        "continuous_assessment": data.continuous_assessment,
        "final_exam": data.final_exam,
        "average": round(average, 2),
        "passed": passed,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    # Upsert to avoid duplicates
    await db.grades.update_one(
        {"learner_id": data.learner_id, "module_id": data.module_id, "session_id": data.session_id},
        {"$set": grade_doc},
        upsert=True
    )
    grade_doc["_id"] = str(grade_doc["_id"])
    return grade_doc

@api_router.get("/grades")
async def get_grades(learner_id: Optional[str] = None, session_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if learner_id:
        query["learner_id"] = learner_id
    if session_id:
        query["session_id"] = session_id
    
    cursor = db.grades.find(query)
    grades = []
    async for g in cursor:
        if "_id" in g:
            g["_id"] = str(g["_id"])
        grades.append(g)
    return grades

# Attendance endpoints
@api_router.post("/attendance")
async def create_attendance(data: AttendanceCreate, user: dict = Depends(require_roles("administrator", "director", "training_manager", "instructor", "secretary"))):
    attendance_doc = {
        "_id": ObjectId(),
        "learner_id": data.learner_id,
        "module_id": data.module_id,
        "session_id": data.session_id,
        "date": data.date,
        "status": data.status,
        "justification": data.justification,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.attendance.insert_one(attendance_doc)
    attendance_doc["_id"] = str(attendance_doc["_id"])
    return attendance_doc

@api_router.get("/attendance")
async def get_attendance(learner_id: Optional[str] = None, session_id: Optional[str] = None, date: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {}
    if learner_id:
        query["learner_id"] = learner_id
    if session_id:
        query["session_id"] = session_id
    if date:
        query["date"] = date
    
    cursor = db.attendance.find(query)
    attendance = []
    async for a in cursor:
        a["_id"] = str(a["_id"])
        attendance.append(a)
    return attendance

@api_router.get("/attendance/statistics/{learner_id}")
async def get_attendance_statistics(learner_id: str, session_id: Optional[str] = None, user: dict = Depends(get_current_user)):
    query = {"learner_id": learner_id}
    if session_id:
        query["session_id"] = session_id
    
    cursor = db.attendance.find(query)
    total = 0
    present = 0
    absent = 0
    late = 0
    justified = 0
    
    async for a in cursor:
        total += 1
        if a["status"] == "present":
            present += 1
        elif a["status"] == "absent":
            absent += 1
        elif a["status"] == "late":
            late += 1
        elif a["status"] == "justified":
            justified += 1
    
    attendance_rate = (present + late + justified) / total * 100 if total > 0 else 0
    
    return {
        "total": total,
        "present": present,
        "absent": absent,
        "late": late,
        "justified": justified,
        "attendance_rate": round(attendance_rate, 2)
    }

# File upload endpoint
@api_router.post("/upload")
async def upload_file(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
    file_id = str(uuid.uuid4())
    path = f"{APP_NAME}/uploads/{user['_id']}/{file_id}.{ext}"
    
    data = await file.read()
    result = put_object(path, data, file.content_type or "application/octet-stream")
    
    file_doc = {
        "_id": ObjectId(),
        "id": file_id,
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": file.content_type,
        "size": result["size"],
        "user_id": user["_id"],
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.files.insert_one(file_doc)
    
    return {
        "id": file_id,
        "filename": file.filename,
        "url": f"/api/files/{result['path']}",
        "size": result["size"]
    }

@api_router.get("/files/{path:path}")
async def download_file(path: str):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    
    data, content_type = get_object(path)
    return Response(content=data, media_type=record.get("content_type", content_type))

# PDF Transcript Helper Functions
def create_title_style(styles):
    """Create custom title style for transcript"""
    return ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#002FA7'),
        spaceAfter=30,
        alignment=TA_CENTER
    )

def create_student_info_table(learner, program, session):
    """Create student information table"""
    info_data = [
        ["Student ID:", learner["student_id"]],
        ["Name:", f"{learner['first_name']} {learner['last_name']}"],
        ["Program:", program["name"] if program else "N/A"],
        ["Session:", session["name"]],
        ["Date:", datetime.now().strftime("%Y-%m-%d")]
    ]
    info_table = Table(info_data, colWidths=[2*inch, 4*inch])
    info_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 12),
        ('TEXTCOLOR', (0, 0), (0, -1), colors.HexColor('#71717A')),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 12)
    ]))
    return info_table

def create_grades_table(grades):
    """Create grades table with styling"""
    grades_data = [['Module Code', 'Module Name', 'CA', 'Final', 'Average', 'Status']]
    for g in grades:
        grades_data.append([
            g['module_code'],
            g['module_name'],
            str(g['continuous_assessment']),
            str(g['final_exam']),
            str(g['average']),
            'PASS' if g['passed'] else 'FAIL'
        ])
    
    grades_table = Table(grades_data, colWidths=[1*inch, 2.5*inch, 0.8*inch, 0.8*inch, 1*inch, 1*inch])
    grades_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#002FA7')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.white),
        ('GRID', (0, 0), (-1, -1), 1, colors.HexColor('#E4E4E7')),
        ('FONTSIZE', (0, 1), (-1, -1), 9)
    ]))
    return grades_table

def generate_qr_code(learner_student_id, session_id):
    """Generate QR code for transcript verification"""
    verification_url = f"https://jemima.com/verify/{learner_student_id}/{session_id}"
    qr = qrcode.QRCode(version=1, box_size=10, border=2)
    qr.add_data(verification_url)
    qr.make(fit=True)
    qr_img = qr.make_image(fill_color="black", back_color="white")
    qr_buffer = BytesIO()
    qr_img.save(qr_buffer, format='PNG')
    qr_buffer.seek(0)
    return RLImage(qr_buffer, width=1.5*inch, height=1.5*inch)

async def fetch_transcript_data(learner_id: str, session_id: str):
    """Fetch all data needed for transcript generation"""
    learner = await db.learners.find_one({"_id": ObjectId(learner_id)})
    if not learner:
        raise HTTPException(status_code=404, detail="Learner not found")
    
    session = await db.sessions.find_one({"_id": ObjectId(session_id)})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    program = await db.programs.find_one({"_id": ObjectId(learner["program_id"])})
    
    cursor = db.grades.find({"learner_id": learner_id, "session_id": session_id})
    grades = []
    total_average = 0
    async for g in cursor:
        module = await db.modules.find_one({"_id": ObjectId(g["module_id"])})
        grades.append({
            "module_name": module["name"] if module else "Unknown",
            "module_code": module["code"] if module else "N/A",
            "continuous_assessment": g["continuous_assessment"],
            "final_exam": g["final_exam"],
            "average": g["average"],
            "passed": g["passed"]
        })
        total_average += g["average"]
    
    overall_gpa = total_average / len(grades) if grades else 0
    return learner, session, program, grades, overall_gpa

# Transcript generation
@api_router.get("/transcripts/{learner_id}/generate")
async def generate_transcript(learner_id: str, session_id: str, user: dict = Depends(get_current_user)):
    # Fetch all required data
    learner, session, program, grades, overall_gpa = await fetch_transcript_data(learner_id, session_id)
    
    # Generate PDF
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4)
    story = []
    styles = getSampleStyleSheet()
    
    # Add title
    title_style = create_title_style(styles)
    story.append(Paragraph("JEMIMA Training Center", title_style))
    story.append(Paragraph("Academic Transcript", styles['Heading2']))
    story.append(Spacer(1, 0.3*inch))
    
    # Add student info
    story.append(create_student_info_table(learner, program, session))
    story.append(Spacer(1, 0.5*inch))
    
    # Add grades table
    story.append(create_grades_table(grades))
    story.append(Spacer(1, 0.3*inch))
    
    # Add overall GPA
    gpa_text = f"<b>Overall GPA: {round(overall_gpa, 2)}/20</b>"
    story.append(Paragraph(gpa_text, styles['Heading3']))
    story.append(Spacer(1, 0.3*inch))
    
    # Add QR code
    story.append(Paragraph("<b>Verification QR Code:</b>", styles['Normal']))
    story.append(generate_qr_code(learner['student_id'], session_id))
    
    doc.build(story)
    buffer.seek(0)
    
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=transcript_{learner['student_id']}.pdf"}
    )

# Dashboard statistics
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(user: dict = Depends(get_current_user)):
    total_learners = await db.learners.count_documents({})
    active_learners = await db.learners.count_documents({"status": "active"})
    total_programs = await db.programs.count_documents({"is_active": True})
    total_modules = await db.modules.count_documents({"is_active": True})
    
    return {
        "total_learners": total_learners,
        "active_learners": active_learners,
        "total_programs": total_programs,
        "total_modules": total_modules
    }

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["http://localhost:3000", "https://jemima-training.preview.emergentagent.com", "https://test-jemima-kz8.preview.emergentagent.com"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Startup events
@app.on_event("startup")
async def startup():
    # Initialize storage
    try:
        init_storage()
        logger.info("Storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
    
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@jemima.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "_id": ObjectId(),
            "email": admin_email,
            "password_hash": hashed,
            "name": "Administrator",
            "role": "administrator",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "is_active": True
        })
        logger.info(f"Admin user created: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )
        logger.info("Admin password updated")
    
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.learners.create_index("student_id", unique=True)
    await db.learners.create_index("email")
    
    # Write test credentials
    Path("/app/memory").mkdir(exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write(f"""# JEMIMA Test Credentials

## Admin Account
- Email: {admin_email}
- Password: {admin_password}
- Role: administrator

## Auth Endpoints
- POST /api/auth/register
- POST /api/auth/login
- GET /api/auth/me
- POST /api/auth/logout
""")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
