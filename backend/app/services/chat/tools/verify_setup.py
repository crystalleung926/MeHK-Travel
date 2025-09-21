#!/usr/bin/env python3
"""
Setup verification script for Google Custom Search API
"""

import os
import sys
import json

# Add the backend directory to the path
sys.path.append(os.path.join(os.path.dirname(__file__), '..', '..', '..'))

def verify_environment():
    """Verify environment variables are set"""
    print("🔍 Checking environment variables...")
    
    api_key = os.getenv("CUSTOM_SEARCH_KEY")
    search_engine_id = os.getenv("GOOGLE_SEARCH_ENGINE_ID")
    
    if api_key:
        print(f"✅ CUSTOM_SEARCH_KEY: {api_key[:8]}...")
    else:
        print("❌ CUSTOM_SEARCH_KEY not found")
    
    if search_engine_id:
        print(f"✅ GOOGLE_SEARCH_ENGINE_ID: {search_engine_id}")
    else:
        print("❌ GOOGLE_SEARCH_ENGINE_ID not found")
    
    return bool(api_key and search_engine_id)

def test_google_search():
    """Test Google Custom Search API"""
    try:
        from google_search_config import GoogleSearchConfig, validate_google_search_setup
        
        print("\n🧪 Testing Google Custom Search API configuration...")
        
        if not validate_google_search_setup():
            print("❌ Google Custom Search API not properly configured")
            return False
        
        # Test search parameters
        params = GoogleSearchConfig.get_search_params("香港餐廳", max_results=3, search_type="places")
        print(f"✅ Search parameters generated: {len(params)} parameters")
        
        # Show quota info
        quota_info = GoogleSearchConfig.get_quota_info()
        print(f"📊 Daily quota limit: {quota_info['daily_limit']} searches")
        
        return True
        
    except Exception as e:
        print(f"❌ Error testing Google Custom Search API: {e}")
        return False

def test_web_search_tool():
    """Test the web search tool"""
    try:
        from langchain_web_tools import web_search_tool
        
        print("\n🔍 Testing web search tool...")
        
        # Test with a simple query
        result = web_search_tool("香港", max_results=2, search_type="general")
        data = json.loads(result)
        
        if data.get("success"):
            print("✅ Web search tool working correctly")
            print(f"   Search type: {data.get('search_type')}")
            print(f"   Results count: {data.get('count')}")
            return True
        else:
            print("❌ Web search tool returned error")
            print(f"   Error: {data.get('error', 'Unknown error')}")
            return False
            
    except Exception as e:
        print(f"❌ Error testing web search tool: {e}")
        return False

def main():
    """Main verification function"""
    print("🚀 Google Custom Search API Setup Verification")
    print("=" * 50)
    
    # Check environment
    env_ok = verify_environment()
    
    if not env_ok:
        print("\n❌ Environment variables not properly set")
        print("\nTo fix this, add to your .env.dev file:")
        print("CUSTOM_SEARCH_KEY=your_api_key_here")
        print("GOOGLE_SEARCH_ENGINE_ID=your_search_engine_id_here")
        return False
    
    # Test configuration
    config_ok = test_google_search()
    
    if not config_ok:
        print("\n❌ Google Custom Search API configuration failed")
        return False
    
    # Test web search tool
    tool_ok = test_web_search_tool()
    
    if not tool_ok:
        print("\n❌ Web search tool test failed")
        return False
    
    print("\n🎉 All tests passed! Google Custom Search API is ready to use.")
    return True

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
