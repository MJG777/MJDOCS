import requests
import sys
import os
import tempfile
from datetime import datetime

class MJDOCSAPITester:
    def __init__(self, base_url="https://a9520be7-4963-42bd-b6fe-dfdd60e8bb94.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.uploaded_doc_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}" if endpoint else self.base_url
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
            
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                if files:
                    # Remove Content-Type for multipart/form-data
                    if 'Content-Type' in test_headers:
                        del test_headers['Content-Type']
                    response = requests.post(url, files=files, data=data, headers=test_headers)
                else:
                    response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                if files:
                    if 'Content-Type' in test_headers:
                        del test_headers['Content-Type']
                    response = requests.put(url, files=files, data=data, headers=test_headers)
                else:
                    response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {response_data}")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_login_success(self):
        """Test successful admin login"""
        success, response = self.run_test(
            "Admin Login (Success)",
            "POST",
            "login",
            200,
            data={"username": "manoj", "password": "mj200710"}
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_login_failure(self):
        """Test login with wrong credentials"""
        return self.run_test(
            "Admin Login (Wrong Credentials)",
            "POST", 
            "login",
            401,
            data={"username": "wrong", "password": "wrong"}
        )[0]

    def test_upload_document(self):
        """Test document upload"""
        # Create a test file
        test_content = b"This is a test document for MJDOCS testing."
        
        with tempfile.NamedTemporaryFile(suffix='.txt', delete=False) as temp_file:
            temp_file.write(test_content)
            temp_file_path = temp_file.name
        
        try:
            with open(temp_file_path, 'rb') as f:
                files = {'file': ('test_document.txt', f, 'text/plain')}
                success, response = self.run_test(
                    "Document Upload",
                    "POST",
                    "documents/upload",
                    200,
                    files=files
                )
                
                if success and 'id' in response:
                    self.uploaded_doc_id = response['id']
                    print(f"   Document uploaded with ID: {self.uploaded_doc_id}")
                    return True
                return False
        finally:
            os.unlink(temp_file_path)

    def test_upload_without_auth(self):
        """Test document upload without authentication"""
        # Temporarily remove token
        temp_token = self.token
        self.token = None
        
        test_content = b"This should fail without auth."
        with tempfile.NamedTemporaryFile(suffix='.txt', delete=False) as temp_file:
            temp_file.write(test_content)
            temp_file_path = temp_file.name
        
        try:
            with open(temp_file_path, 'rb') as f:
                files = {'file': ('unauthorized_test.txt', f, 'text/plain')}
                success = self.run_test(
                    "Document Upload (No Auth)",
                    "POST",
                    "documents/upload", 
                    401,
                    files=files
                )[0]
        finally:
            os.unlink(temp_file_path)
            self.token = temp_token  # Restore token
            
        return success

    def test_list_documents(self):
        """Test listing documents (public endpoint)"""
        # Test without auth (should work)
        temp_token = self.token
        self.token = None
        
        success, response = self.run_test(
            "List Documents (Public)",
            "GET",
            "documents",
            200
        )
        
        self.token = temp_token  # Restore token
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} documents")
            return True
        return False

    def test_download_document(self):
        """Test document download"""
        if not self.uploaded_doc_id:
            print("❌ No uploaded document ID available for download test")
            return False
            
        # Test without auth (should work - public endpoint)
        temp_token = self.token
        self.token = None
        
        url = f"{self.base_url}/documents/{self.uploaded_doc_id}"
        print(f"\n🔍 Testing Document Download (Public)...")
        print(f"   URL: {url}")
        
        try:
            response = requests.get(url)
            success = response.status_code == 200
            
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                print(f"   Content-Type: {response.headers.get('content-type', 'N/A')}")
                print(f"   Content-Length: {len(response.content)} bytes")
            else:
                print(f"❌ Failed - Expected 200, got {response.status_code}")
                
        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            success = False
        finally:
            self.tests_run += 1
            self.token = temp_token  # Restore token
            
        return success

    def test_update_document(self):
        """Test document update"""
        if not self.uploaded_doc_id:
            print("❌ No uploaded document ID available for update test")
            return False
            
        # Create updated test file
        updated_content = b"This is the UPDATED test document content."
        
        with tempfile.NamedTemporaryFile(suffix='.txt', delete=False) as temp_file:
            temp_file.write(updated_content)
            temp_file_path = temp_file.name
        
        try:
            with open(temp_file_path, 'rb') as f:
                files = {'file': ('updated_test_document.txt', f, 'text/plain')}
                success, response = self.run_test(
                    "Document Update",
                    "PUT",
                    f"documents/{self.uploaded_doc_id}",
                    200,
                    files=files
                )
                return success
        finally:
            os.unlink(temp_file_path)

    def test_update_without_auth(self):
        """Test document update without authentication"""
        if not self.uploaded_doc_id:
            print("❌ No uploaded document ID available for unauthorized update test")
            return False
            
        # Temporarily remove token
        temp_token = self.token
        self.token = None
        
        test_content = b"This update should fail without auth."
        with tempfile.NamedTemporaryFile(suffix='.txt', delete=False) as temp_file:
            temp_file.write(test_content)
            temp_file_path = temp_file.name
        
        try:
            with open(temp_file_path, 'rb') as f:
                files = {'file': ('unauthorized_update.txt', f, 'text/plain')}
                success = self.run_test(
                    "Document Update (No Auth)",
                    "PUT",
                    f"documents/{self.uploaded_doc_id}",
                    401,
                    files=files
                )[0]
        finally:
            os.unlink(temp_file_path)
            self.token = temp_token  # Restore token
            
        return success

    def test_delete_without_auth(self):
        """Test document deletion without authentication"""
        if not self.uploaded_doc_id:
            print("❌ No uploaded document ID available for unauthorized delete test")
            return False
            
        # Temporarily remove token
        temp_token = self.token
        self.token = None
        
        success = self.run_test(
            "Document Delete (No Auth)",
            "DELETE",
            f"documents/{self.uploaded_doc_id}",
            401
        )[0]
        
        self.token = temp_token  # Restore token
        return success

    def test_delete_document(self):
        """Test document deletion"""
        if not self.uploaded_doc_id:
            print("❌ No uploaded document ID available for delete test")
            return False
            
        success, response = self.run_test(
            "Document Delete",
            "DELETE",
            f"documents/{self.uploaded_doc_id}",
            200
        )
        
        if success:
            print("   Document deleted successfully")
            self.uploaded_doc_id = None  # Clear the ID since document is deleted
            
        return success

    def test_download_nonexistent_document(self):
        """Test downloading a non-existent document"""
        fake_id = "nonexistent-document-id-12345"
        
        # Test without auth (public endpoint)
        temp_token = self.token
        self.token = None
        
        success = self.run_test(
            "Download Non-existent Document",
            "GET",
            f"documents/{fake_id}",
            404
        )[0]
        
        self.token = temp_token  # Restore token
        return success

def main():
    print("🚀 Starting MJDOCS API Testing...")
    print("=" * 50)
    
    # Initialize tester
    tester = MJDOCSAPITester()
    
    # Run all tests in sequence
    tests = [
        ("Root Endpoint", tester.test_root_endpoint),
        ("Login Success", tester.test_login_success),
        ("Login Failure", tester.test_login_failure),
        ("Upload Document", tester.test_upload_document),
        ("Upload Without Auth", tester.test_upload_without_auth),
        ("List Documents", tester.test_list_documents),
        ("Download Document", tester.test_download_document),
        ("Update Document", tester.test_update_document),
        ("Update Without Auth", tester.test_update_without_auth),
        ("Delete Without Auth", tester.test_delete_without_auth),
        ("Delete Document", tester.test_delete_document),
        ("Download Non-existent", tester.test_download_nonexistent_document),
    ]
    
    failed_tests = []
    
    for test_name, test_func in tests:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ Test '{test_name}' crashed: {str(e)}")
            failed_tests.append(test_name)
    
    # Print final results
    print("\n" + "=" * 50)
    print("📊 FINAL TEST RESULTS")
    print("=" * 50)
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Tests Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed Tests:")
        for test in failed_tests:
            print(f"   - {test}")
    else:
        print(f"\n✅ All tests passed!")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())