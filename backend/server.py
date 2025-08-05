from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse, StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime
import aiofiles
import shutil
from io import BytesIO

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create upload directory
UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

# Create the main app without a prefix
app = FastAPI(title="MJDOCS API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    role: str  # "admin" or "user"

class LoginRequest(BaseModel):
    username: str
    password: str

class Document(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    original_filename: str
    file_size: int
    content_type: str
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)
    uploaded_by: str

class DocumentResponse(BaseModel):
    id: str
    filename: str
    original_filename: str
    file_size: int
    content_type: str
    uploaded_at: datetime
    uploaded_by: str

# Admin credentials (hardcoded as requested)
ADMIN_USERNAME = "manoj"
ADMIN_PASSWORD = "mj200710"

# Authentication functions
async def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    # Simple token validation - in real app use JWT
    if token == f"admin_{ADMIN_USERNAME}":
        return {"username": ADMIN_USERNAME, "role": "admin"}
    raise HTTPException(status_code=401, detail="Invalid token")

async def verify_admin(user=Depends(verify_token)):
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# Routes
@api_router.post("/login")
async def login(login_data: LoginRequest):
    if login_data.username == ADMIN_USERNAME and login_data.password == ADMIN_PASSWORD:
        # Simple token - in real app use JWT
        token = f"admin_{ADMIN_USERNAME}"
        return {
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "username": ADMIN_USERNAME,
                "role": "admin"
            }
        }
    raise HTTPException(status_code=401, detail="Invalid credentials")

@api_router.post("/documents/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    admin_user=Depends(verify_admin)
):
    try:
        # Generate unique filename
        file_id = str(uuid.uuid4())
        file_extension = Path(file.filename).suffix
        filename = f"{file_id}{file_extension}"
        file_path = UPLOAD_DIR / filename
        
        # Save file
        async with aiofiles.open(file_path, 'wb') as f:
            content = await file.read()
            await f.write(content)
        
        # Create document record
        document = Document(
            filename=filename,
            original_filename=file.filename,
            file_size=len(content),
            content_type=file.content_type or "application/octet-stream",
            uploaded_by=admin_user["username"]
        )
        
        # Save to database
        await db.documents.insert_one(document.dict())
        
        return DocumentResponse(**document.dict())
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")

@api_router.get("/documents", response_model=List[DocumentResponse])
async def list_documents():
    """Public endpoint to list all documents"""
    try:
        documents = await db.documents.find().sort("uploaded_at", -1).to_list(1000)
        return [DocumentResponse(**doc) for doc in documents]
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch documents: {str(e)}")

@api_router.get("/documents/{document_id}")
async def download_document(document_id: str):
    """Public endpoint to download documents"""
    try:
        # Find document in database
        document = await db.documents.find_one({"id": document_id})
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Check if file exists
        file_path = UPLOAD_DIR / document["filename"]
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="File not found on disk")
        
        return FileResponse(
            path=file_path,
            filename=document["original_filename"],
            media_type=document["content_type"]
        )
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Download failed: {str(e)}")

@api_router.delete("/documents/{document_id}")
async def delete_document(document_id: str, admin_user=Depends(verify_admin)):
    """Admin endpoint to delete documents"""
    try:
        # Find document in database
        document = await db.documents.find_one({"id": document_id})
        if not document:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Delete file from disk
        file_path = UPLOAD_DIR / document["filename"]
        if file_path.exists():
            file_path.unlink()
        
        # Delete from database
        await db.documents.delete_one({"id": document_id})
        
        return {"message": "Document deleted successfully"}
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Delete failed: {str(e)}")

@api_router.put("/documents/{document_id}", response_model=DocumentResponse)
async def update_document(
    document_id: str,
    file: UploadFile = File(...),
    admin_user=Depends(verify_admin)
):
    """Admin endpoint to update/replace documents"""
    try:
        # Find existing document
        existing_doc = await db.documents.find_one({"id": document_id})
        if not existing_doc:
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Delete old file
        old_file_path = UPLOAD_DIR / existing_doc["filename"]
        if old_file_path.exists():
            old_file_path.unlink()
        
        # Save new file
        file_extension = Path(file.filename).suffix
        filename = f"{document_id}{file_extension}"
        file_path = UPLOAD_DIR / filename
        
        async with aiofiles.open(file_path, 'wb') as f:
            content = await file.read()
            await f.write(content)
        
        # Update document record
        updated_doc = {
            "filename": filename,
            "original_filename": file.filename,
            "file_size": len(content),
            "content_type": file.content_type or "application/octet-stream",
            "uploaded_at": datetime.utcnow(),
            "uploaded_by": admin_user["username"]
        }
        
        await db.documents.update_one(
            {"id": document_id},
            {"$set": updated_doc}
        )
        
        # Get updated document
        document = await db.documents.find_one({"id": document_id})
        return DocumentResponse(**document)
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Update failed: {str(e)}")

@api_router.get("/")
async def root():
    return {"message": "MJDOCS API is running", "app": "MJDOCS"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()