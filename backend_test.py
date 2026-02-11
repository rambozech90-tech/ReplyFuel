import requests
import sys
import json
from datetime import datetime

class CompetitiveDatingArenaAPITester:
    def __init__(self, base_url="https://dateleague.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                try:
                    error_data = response.json()
                    details += f", Error: {error_data.get('detail', 'Unknown error')}"
                except:
                    details += f", Response: {response.text[:100]}"
            
            self.log_test(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {}
            return None

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return None

    def test_user_registration(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        test_user = {
            "username": f"testuser_{timestamp}",
            "email": f"test_{timestamp}@example.com",
            "password": "TestPass123!"
        }
        
        response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user
        )
        
        if response and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['user_id']
            return True
        return False

    def test_user_login(self):
        """Test user login with existing credentials"""
        if not self.user_id:
            return False
            
        # Try to login with the registered user
        timestamp = datetime.now().strftime('%H%M%S')
        login_data = {
            "email": f"test_{timestamp}@example.com",
            "password": "TestPass123!"
        }
        
        response = self.run_test(
            "User Login",
            "POST", 
            "auth/login",
            200,
            data=login_data
        )
        
        return response is not None

    def test_get_me(self):
        """Test getting current user info"""
        response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return response is not None

    def test_ai_generation(self):
        """Test AI dating advice generation"""
        generation_data = {
            "prompt": "She hasn't texted back in 2 days, what should I do?",
            "tone": "standard",
            "post_type": "dating_advice",
            "is_public": True
        }
        
        response = self.run_test(
            "AI Dating Advice Generation",
            "POST",
            "ai/generate", 
            200,
            data=generation_data
        )
        
        if response and 'ai_response' in response:
            self.post_id = response.get('post_id')
            return True
        return False

    def test_posts_feed(self):
        """Test getting posts feed"""
        response = self.run_test(
            "Get Posts Feed - Trending",
            "GET",
            "posts/feed?feed_type=trending",
            200
        )
        
        if response and 'posts' in response:
            # Test different feed types
            self.run_test(
                "Get Posts Feed - Latest",
                "GET", 
                "posts/feed?feed_type=latest",
                200
            )
            
            self.run_test(
                "Get Posts Feed - Top",
                "GET",
                "posts/feed?feed_type=top", 
                200
            )
            return True
        return False

    def test_voting(self):
        """Test voting on posts"""
        if not hasattr(self, 'post_id') or not self.post_id:
            return False
            
        # Create a second user to vote (can't vote on own posts)
        timestamp = datetime.now().strftime('%H%M%S')
        voter_data = {
            "username": f"voter_{timestamp}",
            "email": f"voter_{timestamp}@example.com", 
            "password": "VoterPass123!"
        }
        
        voter_response = self.run_test(
            "Create Voter Account",
            "POST",
            "auth/register",
            200,
            data=voter_data
        )
        
        if not voter_response:
            return False
            
        # Switch to voter token
        original_token = self.token
        self.token = voter_response['token']
        
        # Test upvote
        vote_data = {
            "post_id": self.post_id,
            "vote_type": "upvote"
        }
        
        upvote_success = self.run_test(
            "Upvote Post",
            "POST",
            "vote",
            200,
            data=vote_data
        )
        
        # Test downvote (change vote)
        vote_data["vote_type"] = "downvote"
        downvote_success = self.run_test(
            "Change to Downvote",
            "POST", 
            "vote",
            200,
            data=vote_data
        )
        
        # Restore original token
        self.token = original_token
        
        return upvote_success or downvote_success

    def test_leaderboard(self):
        """Test leaderboard endpoints"""
        weekly_success = self.run_test(
            "Get Weekly Leaderboard",
            "GET",
            "leaderboard?timeframe=weekly",
            200
        )
        
        alltime_success = self.run_test(
            "Get All-time Leaderboard", 
            "GET",
            "leaderboard?timeframe=alltime",
            200
        )
        
        rank_success = self.run_test(
            "Get My Rank",
            "GET",
            "leaderboard/my-rank",
            200
        )
        
        return weekly_success and alltime_success and rank_success

    def test_store_packages(self):
        """Test store packages endpoint"""
        response = self.run_test(
            "Get Store Packages",
            "GET",
            "store/packages",
            200
        )
        return response is not None

    def test_user_inventory(self):
        """Test user inventory endpoint"""
        response = self.run_test(
            "Get User Inventory",
            "GET", 
            "user/inventory",
            200
        )
        return response is not None

    def test_fomo_triggers(self):
        """Test FOMO triggers endpoint"""
        response = self.run_test(
            "Get FOMO Triggers",
            "GET",
            "fomo/check", 
            200
        )
        return response is not None

    def test_logout(self):
        """Test user logout"""
        response = self.run_test(
            "User Logout",
            "POST",
            "auth/logout",
            200
        )
        return response is not None

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Competitive AI Dating Arena API Tests")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Core authentication flow
        if not self.test_user_registration():
            print("❌ Registration failed - stopping tests")
            return False
            
        self.test_user_login()
        self.test_get_me()
        
        # Core functionality
        self.test_ai_generation()
        self.test_posts_feed()
        self.test_voting()
        self.test_leaderboard()
        
        # Store and inventory
        self.test_store_packages()
        self.test_user_inventory()
        self.test_fomo_triggers()
        
        # Cleanup
        self.test_logout()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Tests completed: {self.tests_passed}/{self.tests_run} passed")
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"📈 Success rate: {success_rate:.1f}%")
        
        if success_rate >= 80:
            print("🎉 API tests mostly successful!")
            return True
        else:
            print("⚠️  Multiple API issues detected")
            return False

def main():
    tester = CompetitiveDatingArenaAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump({
            'timestamp': datetime.now().isoformat(),
            'total_tests': tester.tests_run,
            'passed_tests': tester.tests_passed,
            'success_rate': (tester.tests_passed / tester.tests_run) * 100 if tester.tests_run > 0 else 0,
            'results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())